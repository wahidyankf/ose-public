// Fake-command contract for the package.json container entry points that start a Podman Compose stack.
// scripts/container-compose is copied into a temporary root, so its ROOT-relative preflight resolves
// to a fake that logs its arguments and the provider it saw. podman, podman-compose, npx, dotnet and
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
import { dirname, join, resolve } from "node:path";
import test from "node:test";

const REPO = resolve(import.meta.dirname, "..");
const PACKAGE_SCRIPTS = JSON.parse(readFileSync(join(REPO, "package.json"), "utf8")).scripts;

// package.json stacks that start a Compose project in the foreground, each mapped to the HIPPO class it runs under. Each
// runs its Compose call through scripts/container-compose inside that supervised command, so the preflight and the
// provider are admitted with the workload. None is declared today; a new stack is added here with its class.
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
  npx: `echo "npx $*" >> "$CALL_LOG"
if [ "$1" = bddgen ]; then exit 0; fi
if [ -n "\${E2E_HOLD_FILE-}" ]; then echo held > "$E2E_HOLD_FILE"; exec sleep 60; fi
exit "\${E2E_STATUS:-0}"`,
  dotnet: `echo "dotnet $*" >> "$CALL_LOG"
exit 0`,
};

const PREFLIGHT = `echo "preflight $* PCP=\${PODMAN_COMPOSE_PROVIDER-unset}" >> "$CALL_LOG"
exit "\${PREFLIGHT_STATUS:-0}"`;

const HIPPO = `echo "hippo $*" >> "$CALL_LOG"
while [ "$#" -gt 0 ] && [ "$1" != -- ]; do shift; done
[ "$#" -gt 0 ] && shift
exec "$@"`;

function writeExecutable(path, body) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `#!/bin/sh\n${body}\n`);
  chmodSync(path, 0o755);
}

function makeFixture(prefix, { withHippo = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), prefix));
  const bin = join(root, "bin");
  mkdirSync(bin);
  for (const [name, body] of Object.entries(FAKES)) writeExecutable(join(bin, name), body);
  writeExecutable(join(root, "scripts", "container-runtime-check"), PREFLIGHT);
  if (withHippo) writeExecutable(join(root, "hippo"), HIPPO);
  return { root, bin, log: join(root, "calls.log") };
}

function environment(f, extra = {}) {
  return { PATH: `${f.bin}:/usr/bin:/bin`, CALL_LOG: f.log, FIXTURE_BIN: f.bin, ...extra };
}

function calls(f) {
  return existsSync(f.log) ? readFileSync(f.log, "utf8").split("\n").filter(Boolean) : [];
}

const isPreflight = (line) => line.startsWith("preflight ");
const isCompose = (line) => line.startsWith("podman compose ");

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
      copyFileSync(join(REPO, "scripts", "container-compose"), join(f.root, "scripts", "container-compose"));
      chmodSync(join(f.root, "scripts", "container-compose"), 0o755);
      const command = PACKAGE_SCRIPTS[name];
      assert.equal(typeof command, "string", `package.json scripts.${name} is missing`);
      const result = spawnSync("/bin/sh", ["-c", command], {
        cwd: f.root,
        encoding: "utf8",
        env: environment(f),
        timeout: 30_000,
      });
      assert.equal(result.status, 0, result.stderr);
      const lines = calls(f);
      assert.ok(
        lines[0]?.startsWith(
          `hippo run --class ${supervisedClass} --resource-tier standard --disk-path . -- scripts/container-compose `,
        ),
        `the first call must be the HIPPO-supervised wrapper:\n${lines.join("\n")}`,
      );
      const preflight = lines.findIndex(isPreflight);
      assert.equal(lines[preflight], "preflight --compose PCP=podman-compose");
      assert.ok(lines.findIndex(isCompose) > preflight, `preflight must precede compose:\n${lines.join("\n")}`);
      for (const line of lines.filter(isCompose)) assert.match(line, / PCP=podman-compose$/, line);
      assertNoDocker(lines);
    } finally {
      rmSync(f.root, { recursive: true, force: true });
    }
  });
}
