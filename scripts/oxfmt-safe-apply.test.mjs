import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
import { env } from "node:process";
import test from "node:test";
import { applyFormatted } from "./oxfmt-safe-apply.mjs";
import { mirrorFiles } from "./oxfmt-safe-mirror.mjs";

const RESTRICTIVE_UMASK = 0o077;
const EXPECTED_PERMISSIONS = 0o644;
const PERMISSION_MODULUS = 0o1000;

test("refuses formatting when unchanged configuration changed after the snapshot", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-apply-source-"));
  const dest = mkdtempSync(nodePath.join(tmpdir(), "ose-apply-dest-"));
  try {
    writeFileSync(nodePath.join(root, "a.json"), "a");
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}");
    const records = mirrorFiles(root, dest, ["a.json", ".oxfmtrc.json"]);
    writeFileSync(nodePath.join(dest, "a.json"), "formatted");
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), '{"printWidth":80}');
    assert.throws(() => applyFormatted(records), /changed/u);
    assert.equal(readFileSync(nodePath.join(root, "a.json"), "utf8"), "a");
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(dest, { recursive: true, force: true });
  }
});

test("preserves the original file mode under a restrictive umask", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-apply-source-"));
  const dest = mkdtempSync(nodePath.join(tmpdir(), "ose-apply-dest-"));
  const prior = process.umask(RESTRICTIVE_UMASK);
  try {
    writeFileSync(nodePath.join(root, "a.json"), "a");
    chmodSync(nodePath.join(root, "a.json"), EXPECTED_PERMISSIONS);
    const records = mirrorFiles(root, dest, ["a.json"]);
    writeFileSync(nodePath.join(dest, "a.json"), "A");
    applyFormatted(records);
    assert.equal(statSync(nodePath.join(root, "a.json")).mode % PERMISSION_MODULUS, EXPECTED_PERMISSIONS);
  } finally {
    process.umask(prior);
    rmSync(root, { recursive: true, force: true });
    rmSync(dest, { recursive: true, force: true });
  }
});

/**
 * @param {Partial<import("node:child_process").SpawnSyncReturns<Buffer>>} fields
 * @returns {import("node:child_process").SpawnSyncReturns<Buffer>}
 */
function spawnResult(fields) {
  return {
    pid: 0,
    output: [],
    stdout: Buffer.alloc(0),
    stderr: Buffer.alloc(0),
    status: null,
    signal: null,
    ...fields,
  };
}

test("copies nothing when there are no records", () => {
  assert.doesNotThrow(() => applyFormatted([]));
});

test("refuses a record whose source is outside the root its siblings share", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-apply-source-"));
  const dest = mkdtempSync(nodePath.join(tmpdir(), "ose-apply-dest-"));
  try {
    writeFileSync(nodePath.join(root, "a.json"), "a");
    writeFileSync(nodePath.join(root, "b.json"), "b");
    const records = mirrorFiles(root, dest, ["a.json", "b.json"]);
    const altered = records.map((record, index) => {
      if (index === 1) {
        record.source = nodePath.join(root, "elsewhere.json");
      }
      return record;
    });
    assert.throws(() => applyFormatted(altered), /inconsistent roots/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(dest, { recursive: true, force: true });
  }
});

test("reports a copyback helper that cannot start, and one that exits with a failure", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-apply-source-"));
  const dest = mkdtempSync(nodePath.join(tmpdir(), "ose-apply-dest-"));
  try {
    writeFileSync(nodePath.join(root, "a.json"), "a");
    const records = mirrorFiles(root, dest, ["a.json"]);
    assert.throws(
      () => applyFormatted(records, () => spawnResult({ error: new Error("python3 unavailable") })),
      /python3 unavailable/u,
    );
    assert.throws(
      () => applyFormatted(records, () => spawnResult({ status: 1, stderr: Buffer.from("bad input") })),
      /Formatter copyback failed: bad input/u,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(dest, { recursive: true, force: true });
  }
});

test("refuses all copyback if any source diverged during formatting", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-apply-source-"));
  const dest = mkdtempSync(nodePath.join(tmpdir(), "ose-apply-dest-"));
  try {
    writeFileSync(nodePath.join(root, "a.json"), '{"a":1}');
    writeFileSync(nodePath.join(root, "b.json"), '{"b":1}');
    const records = mirrorFiles(root, dest, ["a.json", "b.json"]);
    writeFileSync(nodePath.join(dest, "a.json"), '{ "a": 1 }');
    writeFileSync(nodePath.join(dest, "b.json"), '{ "b": 1 }');
    writeFileSync(nodePath.join(root, "b.json"), "user edit");
    assert.throws(() => applyFormatted(records), /changed/u);
    assert.equal(readFileSync(nodePath.join(root, "a.json"), "utf8"), '{"a":1}');
    assert.equal(readFileSync(nodePath.join(root, "b.json"), "utf8"), "user edit");
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(dest, { recursive: true, force: true });
  }
});

test("runs the helper with the pinned Python beside the running Node, never the caller's", () => {
  const pins = readFileSync(new URL("../.mise.toml", import.meta.url), "utf8");
  const version = /^python = "(?<version>[^"]+)"$/mu.exec(pins)?.groups?.version;
  assert.ok(version, "Python pin is missing from .mise.toml");
  const sandbox = mkdtempSync(nodePath.join(tmpdir(), "ose-apply-python-"));
  const nodeBin = nodePath.join(sandbox, "installs/node/0.0.0/bin");
  const pythonBin = nodePath.join(sandbox, "installs/python", version, "bin");
  const callerBin = nodePath.join(sandbox, "caller-bin");
  const source = nodePath.join(sandbox, "source");
  const mirror = nodePath.join(sandbox, "mirror");
  const priorExecPath = process.execPath;
  const priorPath = env.PATH;
  try {
    for (const directory of [nodeBin, pythonBin, callerBin, source, mirror]) {
      mkdirSync(directory, { recursive: true });
    }
    // Each stand-in interpreter fails with what it received, so the thrown error shows which one ran. The pinned one
    // drains its stdin first: exiting unread would close the pipe under the parent's write (EPIPE), a race.
    const report = `echo "pinned PATH=$PATH marker=\${OXFMT_TEST_MARKER-unset}" >&2`;
    writeFileSync(nodePath.join(pythonBin, "python3"), `#!/bin/sh\ncat > /dev/null\n${report}\nexit 1\n`, {
      mode: 0o700,
    });
    writeFileSync(nodePath.join(callerBin, "python3"), "#!/bin/sh\necho caller >&2\nexit 1\n", { mode: 0o700 });
    writeFileSync(nodePath.join(source, "a.json"), "a");
    const records = mirrorFiles(source, mirror, ["a.json"]);
    process.execPath = nodePath.join(nodeBin, "node");
    env.PATH = [callerBin, priorPath].join(nodePath.delimiter);
    env.OXFMT_TEST_MARKER = "inherited";
    const searched = [nodeBin, pythonBin, "/usr/bin", "/bin"].join(nodePath.delimiter);
    assert.throws(() => applyFormatted(records), {
      message: `Formatter copyback failed: pinned PATH=${searched} marker=unset\n`,
    });
  } finally {
    process.execPath = priorExecPath;
    env.PATH = priorPath;
    delete env.OXFMT_TEST_MARKER;
    rmSync(sandbox, { recursive: true, force: true });
  }
});
