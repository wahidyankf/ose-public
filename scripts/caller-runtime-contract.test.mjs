// Fake-command contract for the package.json container entry points that start a Podman Compose stack.
// scripts/container-compose is copied into a temporary root, so its ROOT-relative preflight resolves
// to a fake that logs its arguments and the provider it saw. podman, podman-compose and
// docker are fakes on a PATH that shadows the host binaries. docker is a tripwire: any invocation fails
// the run and the test. Not covered by fakes: a real Compose stack and the real preflight (covered by
// container-runtime-check.test.mjs).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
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

const REPO = path.resolve(import.meta.dirname, "..");
/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
/** @type {unknown} */
const manifest = JSON.parse(readFileSync(path.join(REPO, "package.json"), "utf8"));
assert.ok(isRecord(manifest) && isRecord(manifest.scripts), "package.json scripts must be a map");
const PACKAGE_SCRIPTS = manifest.scripts;
const EXECUTABLE_MODE = 0o755;
const TEST_TIMEOUT_MS = 30_000;

// The package.json stacks that start a Compose project in the foreground, each mapped to the HIPPO class it runs under. Each
// runs its Compose call through scripts/container-compose inside that supervised command, so the preflight and the
// provider are admitted with the workload. None is declared today; a new stack is added here with its class.
/** @type {Record<string, string>} */
const PACKAGE_STACKS = {};

const FAKES = {
  // Logs every call. `compose` dispatches only to a provider that is an executable inside FIXTURE_BIN, as a real
  // `podman compose` would dispatch to the selected provider; an unselected or unknown provider fails the call.
  podman: `echo "podman $* PCP=\${PODMAN_COMPOSE_PROVIDER-unset}" >> "$CALL_LOG"
if [ "$1" = compose ]; then
  shift
  provider="\${PODMAN_COMPOSE_PROVIDER-}"
  case "$provider" in
    "" | */*) echo "provider not selected" >&2; exit 125 ;;
  esac
  [ -x "$FIXTURE_BIN/$provider" ] || { echo "provider $provider not in fixture" >&2; exit 125; }
  exec "$FIXTURE_BIN/$provider" "$@"
fi
exit 0`,
  "podman-compose": `echo "provider $*" >> "$CALL_LOG"
exit 0`,
  docker: `echo "docker $*" >> "$CALL_LOG"
exit 99`,
};

const PREFLIGHT = `echo "preflight $* PCP=\${PODMAN_COMPOSE_PROVIDER-unset}" >> "$CALL_LOG"
exit "\${PREFLIGHT_STATUS:-0}"`;

const HIPPO = `echo "hippo $*" >> "$CALL_LOG"
while [ "$#" -gt 0 ] && [ "$1" != -- ]; do shift; done
[ "$#" -gt 0 ] && shift
exec "$@"`;

/**
 * @param {string} filename
 * @param {string} body
 */
function writeExecutable(filename, body) {
  mkdirSync(path.dirname(filename), { recursive: true });
  writeFileSync(filename, `#!/bin/sh\n${body}\n`);
  chmodSync(filename, EXECUTABLE_MODE);
}

/** @typedef {{root: string, bin: string, log: string}} Fixture */
/**
 * @param {string} prefix
 * @param {{withHippo?: boolean}} [options]
 * @returns {Fixture}
 */
function makeFixture(prefix, { withHippo = false } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), prefix));
  const bin = path.join(root, "bin");
  mkdirSync(bin);
  for (const [name, body] of Object.entries(FAKES)) {
    writeExecutable(path.join(bin, name), body);
  }
  writeExecutable(path.join(root, "scripts", "container-runtime-check"), PREFLIGHT);
  if (withHippo) {
    writeExecutable(path.join(root, "hippo"), HIPPO);
  }
  return { root, bin, log: path.join(root, "calls.log") };
}

/**
 * @param {Fixture} f
 * @param {Record<string, string>} [extra]
 * @returns {Record<string, string>}
 */
function environment(f, extra = {}) {
  return { PATH: `${f.bin}:/usr/bin:/bin`, CALL_LOG: f.log, FIXTURE_BIN: f.bin, ...extra };
}

/**
 * @param {Fixture} f
 * @returns {string[]}
 */
function calls(f) {
  return existsSync(f.log) ? readFileSync(f.log, "utf8").split("\n").filter(Boolean) : [];
}

/**
 * @param {string} line
 * @returns {boolean}
 */
const isPreflight = (line) => line.startsWith("preflight ");
/**
 * @param {string} line
 * @returns {boolean}
 */
const isCompose = (line) => line.startsWith("podman compose ");

/** @param {readonly string[]} lines */
function assertNoDocker(lines) {
  assert.deepEqual(
    lines.filter((line) => line.startsWith("docker ")),
    [],
    "docker must never be invoked",
  );
}

for (const [name, supervisedClass] of Object.entries(PACKAGE_STACKS)) {
  test(`package.json ${name} runs scripts/container-compose inside HIPPO at class ${supervisedClass}, preflights before compose, never docker`, () => {
    const f = makeFixture("stack-", { withHippo: true });
    try {
      copyFileSync(path.join(REPO, "scripts", "container-compose"), path.join(f.root, "scripts", "container-compose"));
      chmodSync(path.join(f.root, "scripts", "container-compose"), EXECUTABLE_MODE);
      const command = PACKAGE_SCRIPTS[name];
      assert.ok(typeof command === "string", `package.json scripts.${name} is missing`);
      const result = spawnSync("/bin/sh", ["-c", command], {
        cwd: f.root,
        encoding: "utf8",
        env: environment(f),
        timeout: TEST_TIMEOUT_MS,
      });
      assert.equal(result.status, 0, result.stderr);
      const lines = calls(f);
      assert.ok(
        lines[0]?.startsWith(
          `hippo run --class ${supervisedClass} --resource-tier standard --disk-path . -- scripts/container-compose `,
        ),
        `the first call must be the HIPPO-supervised wrapper:\n${lines.join("\n")}`,
      );
      const preflight = lines.findIndex((line) => isPreflight(line));
      assert.equal(lines[preflight], "preflight --compose PCP=podman-compose");
      assert.ok(
        lines.findIndex((line) => isCompose(line)) > preflight,
        `preflight must precede compose:\n${lines.join("\n")}`,
      );
      for (const line of lines.filter((entry) => isCompose(entry))) {
        assert.match(line, / PCP=podman-compose$/u, line);
      }
      assertNoDocker(lines);
    } finally {
      rmSync(f.root, { recursive: true, force: true });
    }
  });
}
