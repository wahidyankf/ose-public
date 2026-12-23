import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { env as inheritedEnvironment } from "node:process";
import test from "node:test";

const check = path.resolve(import.meta.dirname, "container-runtime-check");
function findJq() {
  const candidate = (inheritedEnvironment.PATH ?? "")
    .split(path.delimiter)
    .map((directory) => path.join(directory, "jq"))
    .find((filename) => existsSync(filename));
  assert.ok(candidate, "the runtime-check fixture requires jq");
  return candidate;
}
const jq = findJq();

const EXECUTABLE_MODE = 0o755;
const NON_EXECUTABLE_MODE = 0o644;
const PROBE_REJECTED = 90;
const RUNTIME_REFUSED = 125;
const CANNOT_EXECUTE = 126;
const COMMAND_NOT_FOUND = 127;
const SIGNAL_INTERRUPTED = 130;
const SIGNAL_TERMINATED = 143;
const INVALID_ARGUMENTS = 2;

/** @typedef {{dir: string, log: string, podman: string, provider: string, executable: (name: string, source: string, mode?: number) => string}} Fixture */

/** @param {(f: Fixture) => void} body */
function fixture(body) {
  const dir = mkdtempSync(path.join(tmpdir(), "runtime-check-"));
  const log = path.join(dir, "calls");
  symlinkSync(jq, path.join(dir, "jq"));
  symlinkSync("/bin/bash", path.join(dir, "bash"));
  /**
   * @param {string} name
   * @param {string} source
   * @param {number} [mode]
   * @returns {string}
   */
  function executable(name, source, mode = EXECUTABLE_MODE) {
    const filename = path.join(dir, name);
    writeFileSync(filename, `#!/bin/sh\n${source}\n`);
    chmodSync(filename, mode);
    return filename;
  }
  const podman = executable(
    "podman",
    `echo "podman $*" >> "$LOG"; [ "$#" -eq 3 ] && [ "$1" = info ] && [ "$2" = --format ] && [ "$3" = json ] || exit 90; printf '%s\\n' "\${INFO}"; exit "\${ENGINE_STATUS:-0}"`,
  );
  const provider = executable(
    "podman-compose",
    `echo "provider $*" >> "$LOG"; [ "$#" -eq 1 ] && [ "$1" = --version ] || exit 90; printf '%s\\n' "\${VERSION}"; exit "\${PROVIDER_STATUS:-0}"`,
  );
  executable("docker-compose", 'echo competitor >> "$LOG"; exit 90');
  try {
    body({ dir, log, podman, provider, executable });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * @param {Fixture} f
 * @param {readonly string[]} [args]
 * @param {Record<string, string | undefined>} [env]
 * @returns {import("node:child_process").SpawnSyncReturns<string>}
 */
function run(f, args = [], env = {}) {
  return spawnSync(check, args, {
    encoding: "utf8",
    env: {
      PATH: f.dir,
      LOG: f.log,
      INFO: '{"host":{"security":{"rootless":true}}}',
      VERSION: "podman-compose version 1.6.0",
      PODMAN_COMPOSE_PROVIDER: f.provider,
      ...env,
    },
  });
}

/**
 * @param {Fixture} f
 * @returns {string}
 */
function calls(f) {
  try {
    return readFileSync(f.log, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return "";
    }
    throw error;
  }
}

test("rootless engine succeeds silently and explicitly selected provider defeats competitor", () =>
  fixture((f) => {
    const result = run(f, ["--compose"], { VERSION: "podman version 6.1.4\npodman-compose version 1.6.0" });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr, "");
    assert.equal(calls(f), "podman info --format json\nprovider --version\n");
  }));

test("rootful, unreachable and malformed engines stop before provider", () => {
  for (const env of [
    { INFO: '{"host":{"security":{"rootless":false}}}' },
    { ENGINE_STATUS: "1" },
    { INFO: "invalid" },
  ]) {
    fixture((f) => {
      const result = run(f, ["--compose"], env);
      assert.equal(result.status, RUNTIME_REFUSED);
      assert.equal(result.stdout, "");
      assert.equal(calls(f), "podman info --format json\n");
    });
  }
});

test("missing and non-executable engine return shell statuses", () =>
  fixture((f) => {
    rmSync(f.podman);
    assert.equal(run(f).status, COMMAND_NOT_FOUND);
    f.executable("podman", "exit 0", NON_EXECUTABLE_MODE);
    assert.equal(run(f).status, CANNOT_EXECUTE);
  }));

test("lookup skips blocked PATH candidates for engine, jq and provider", () =>
  fixture((f) => {
    const blocked = path.join(f.dir, "blocked");
    mkdirSync(blocked);
    for (const name of ["podman", "jq", "podman-compose"]) {
      writeFileSync(path.join(blocked, name), "blocked", { mode: NON_EXECUTABLE_MODE });
    }
    const result = run(f, ["--compose"], {
      PATH: `${blocked}:${f.dir}`,
      PODMAN_COMPOSE_PROVIDER: "podman-compose",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(calls(f), "podman info --format json\nprovider --version\n");
  }));

test("interrupted jq preserves its signal status", () =>
  fixture((f) => {
    rmSync(path.join(f.dir, "jq"));
    f.executable("jq", 'kill -TERM "$$"');
    assert.equal(run(f).status, SIGNAL_TERMINATED);
    f.executable("jq", "exit 130");
    assert.equal(run(f).status, SIGNAL_INTERRUPTED);
  }));

test("fake probes reject workload and incorrect provider arguments", () =>
  fixture((f) => {
    assert.equal(spawnSync(f.podman, ["run", "workload"], { env: { LOG: f.log } }).status, PROBE_REJECTED);
    assert.equal(spawnSync(f.provider, ["up"], { env: { LOG: f.log } }).status, PROBE_REJECTED);
    assert.equal(calls(f), "podman run workload\nprovider up\n");
  }));

test("compose requires selected executable and exact provider identity and version", () =>
  fixture((f) => {
    assert.equal(run(f, ["--compose"], { PODMAN_COMPOSE_PROVIDER: "" }).status, COMMAND_NOT_FOUND);
    assert.equal(
      run(f, ["--compose"], { PODMAN_COMPOSE_PROVIDER: path.join(f.dir, "missing") }).status,
      COMMAND_NOT_FOUND,
    );
    chmodSync(f.provider, NON_EXECUTABLE_MODE);
    assert.equal(run(f, ["--compose"]).status, CANNOT_EXECUTE);
    chmodSync(f.provider, EXECUTABLE_MODE);
    assert.equal(run(f, ["--compose"], { VERSION: "docker-compose version 1.6.0" }).status, INVALID_ARGUMENTS);
    assert.equal(run(f, ["--compose"], { VERSION: "podman-compose version 1.5.0" }).status, INVALID_ARGUMENTS);
    assert.equal(
      run(f, ["--compose"], { PODMAN_COMPOSE_PROVIDER: path.join(f.dir, "docker-compose") }).status,
      INVALID_ARGUMENTS,
    );
  }));

test("invalid arguments are rejected before probes", () =>
  fixture((f) => {
    assert.equal(run(f, ["--compose", "up"]).status, INVALID_ARGUMENTS);
    assert.equal(run(f, ["unexpected"]).status, INVALID_ARGUMENTS);
    assert.equal(calls(f), "");
  }));

test("missing jq returns 127 and interrupted probes retain signal status", () =>
  fixture((f) => {
    rmSync(path.join(f.dir, "jq"));
    assert.equal(run(f).status, COMMAND_NOT_FOUND);
    symlinkSync(jq, path.join(f.dir, "jq"));
    f.executable("podman", 'kill -TERM "$$"');
    assert.equal(run(f).status, SIGNAL_TERMINATED);
    f.executable("podman", `printf '%s\\n' "$INFO"`);
    f.executable("podman-compose", 'kill -TERM "$$"');
    assert.equal(run(f, ["--compose"]).status, SIGNAL_TERMINATED);
  }));
