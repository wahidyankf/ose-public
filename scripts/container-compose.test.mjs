// Fake-command contract for scripts/container-compose, the wrapper that the package.json Compose stacks run inside the
// HIPPO-supervised command. The wrapper is copied beside a fake preflight, as the repository lays them out, and PATH holds
// only a private directory of fakes, so the test resolves no real podman or preflight. Each fake appends its argv and the
// variables it saw to one log. Not covered here: the real preflight (container-runtime-check.test.mjs), a real Compose
// stack, and the package.json wiring (caller-runtime-contract.test.mjs).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  accessSync,
  chmodSync,
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const wrapper = path.resolve(import.meta.dirname, "container-compose");
const EXECUTABLE_MODE = 0o755;
const NON_EXECUTABLE_MODE = 0o644;
const TEST_TIMEOUT_MS = 30_000;
const EXPECTED_CALL_COUNT = 2;
const COMPOSE_FAILURE = 7;
const COMMAND_NOT_FOUND = 127;
const CANNOT_EXECUTE = 126;

/** Records the fake's name, each argument in brackets (so spaces stay visible), and the variables the wrapper sets.
 * @param {string} name
 * @returns {string}
 */
const record = (name) =>
  `{ printf '%s' ${name}; for argument in "$@"; do printf ' [%s]' "$argument"; done; printf ' PCP=%s BF=%s\\n' "\${PODMAN_COMPOSE_PROVIDER-unset}" "\${BUILDAH_FORMAT-unset}"; } >>"$LOG"`;

const PREFLIGHT = `${record("preflight")}
exit "\${PREFLIGHT_STATUS:-0}"`;

const PODMAN = `${record("podman")}
exit "\${PODMAN_STATUS:-0}"`;

/**
 * @param {string} filename
 * @param {string} body
 */
function executable(filename, body) {
  writeFileSync(filename, `#!/bin/sh\n${body}\n`);
  chmodSync(filename, EXECUTABLE_MODE);
}

/** @typedef {{dir: string, scripts: string, bin: string, log: string}} Fixture */

/** @param {(f: Fixture) => void} body */
function fixture(body) {
  const dir = mkdtempSync(path.join(tmpdir(), "container-compose-"));
  try {
    const scripts = path.join(dir, "scripts");
    const bin = path.join(dir, "bin");
    mkdirSync(scripts);
    mkdirSync(bin);
    copyFileSync(wrapper, path.join(scripts, "container-compose"));
    chmodSync(path.join(scripts, "container-compose"), EXECUTABLE_MODE);
    executable(path.join(scripts, "container-runtime-check"), PREFLIGHT);
    executable(path.join(bin, "podman"), PODMAN);
    body({ dir, scripts, bin, log: path.join(dir, "calls") });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * @param {Fixture} f
 * @param {readonly string[]} args
 * @param {Record<string, string>} [env]
 * @returns {import("node:child_process").SpawnSyncReturns<string>}
 */
function run(f, args, env = {}) {
  return spawnSync(path.join(f.scripts, "container-compose"), args, {
    encoding: "utf8",
    cwd: f.dir,
    env: { PATH: f.bin, HOME: f.dir, LOG: f.log, ...env },
    timeout: TEST_TIMEOUT_MS,
  });
}

/**
 * @param {Fixture} f
 * @returns {string[]}
 */
function calls(f) {
  return existsSync(f.log) ? readFileSync(f.log, "utf8").split("\n").filter(Boolean) : [];
}

const UP_ARGS = ["-f", "infra/dev/organiclever-www/docker-compose.yml", "up", "--build"];
const DOWN_ARGS = ["-f", "infra/dev/organiclever-www/docker-compose.yml", "down", "-v"];

test("the wrapper is a committed executable POSIX shell script", () => {
  assert.doesNotThrow(() => accessSync(wrapper, constants.X_OK), "the wrapper must be executable");
  assert.equal(readFileSync(wrapper, "utf8").split("\n")[0], "#!/bin/sh");
});

test("up --build exports the provider and BUILDAH_FORMAT=docker, preflights, then execs podman compose", () =>
  fixture((f) => {
    const result = run(f, UP_ARGS, { PODMAN_COMPOSE_PROVIDER: "docker-compose", BUILDAH_FORMAT: "buildah" });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "");
    assert.deepEqual(calls(f), [
      "preflight [--compose] PCP=podman-compose BF=docker",
      "podman [compose] [-f] [infra/dev/organiclever-www/docker-compose.yml] [up] [--build] PCP=podman-compose BF=docker",
    ]);
  }));

test("down -v exports the provider and leaves the ambient build format untouched", () =>
  fixture((f) => {
    const result = run(f, DOWN_ARGS, { PODMAN_COMPOSE_PROVIDER: "docker-compose", BUILDAH_FORMAT: "buildah" });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(calls(f), [
      "preflight [--compose] PCP=podman-compose BF=buildah",
      "podman [compose] [-f] [infra/dev/organiclever-www/docker-compose.yml] [down] [-v] PCP=podman-compose BF=buildah",
    ]);
  }));

test("down -v without an ambient build format passes none to podman compose", () =>
  fixture((f) => {
    const result = run(f, DOWN_ARGS);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(calls(f), [
      "preflight [--compose] PCP=podman-compose BF=unset",
      "podman [compose] [-f] [infra/dev/organiclever-www/docker-compose.yml] [down] [-v] PCP=podman-compose BF=unset",
    ]);
  }));

test("up --build overrides an ambient build format with docker", () =>
  fixture((f) => {
    const result = run(f, UP_ARGS, { BUILDAH_FORMAT: "buildah" });
    assert.equal(result.status, 0, result.stderr);
    for (const line of calls(f)) {
      assert.match(line, / BF=docker$/u, line);
    }
    assert.equal(calls(f).length, EXPECTED_CALL_COUNT);
  }));

test("arguments reach podman compose one for one, including one containing spaces", () =>
  fixture((f) => {
    const args = ["-f", "infra/dev/my stack/docker-compose.yml", "down", "-v"];
    const result = run(f, args);
    assert.equal(result.status, 0, result.stderr);
    assert.match(
      calls(f)[1] ?? "",
      /^podman \[compose\] \[-f\] \[infra\/dev\/my stack\/docker-compose\.yml\] \[down\] \[-v\] /u,
    );
  }));

for (const status of ["2", "125", "126", "127"]) {
  test(`a preflight refusal with status ${status} ends the wrapper with that status before any compose call`, () =>
    fixture((f) => {
      const result = run(f, UP_ARGS, { PREFLIGHT_STATUS: status });
      assert.equal(result.status, Number(status), result.stderr);
      assert.deepEqual(
        calls(f).filter((line) => line.startsWith("podman ")),
        [],
        "a refused preflight must not reach podman compose",
      );
      assert.equal(calls(f).length, 1, "only the preflight may run");
    }));
}

test("a compose failure keeps its own exit status after the preflight passes", () =>
  fixture((f) => {
    const result = run(f, DOWN_ARGS, { PODMAN_STATUS: String(COMPOSE_FAILURE) });
    assert.equal(result.status, COMPOSE_FAILURE, result.stderr);
    assert.equal(calls(f).length, EXPECTED_CALL_COUNT);
    assert.match(calls(f)[1] ?? "", /^podman \[compose\]/u);
  }));

test("a missing preflight fails closed with 127 and runs no compose call", () =>
  fixture((f) => {
    rmSync(path.join(f.scripts, "container-runtime-check"));
    const result = run(f, UP_ARGS);
    assert.equal(result.status, COMMAND_NOT_FOUND, result.stderr);
    assert.deepEqual(calls(f), []);
  }));

test("a non-executable preflight fails closed with 126 and runs no compose call", () =>
  fixture((f) => {
    chmodSync(path.join(f.scripts, "container-runtime-check"), NON_EXECUTABLE_MODE);
    const result = run(f, UP_ARGS);
    assert.equal(result.status, CANNOT_EXECUTE, result.stderr);
    assert.deepEqual(calls(f), []);
  }));
