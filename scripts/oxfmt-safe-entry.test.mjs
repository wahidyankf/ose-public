import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
import { env as inheritedEnvironment } from "node:process";
import test from "node:test";

const entry = nodePath.resolve("scripts/format-oxfmt.mjs");
const env = {
  ...inheritedEnvironment,
  PATH: `${nodePath.resolve("node_modules/.bin")}${nodePath.delimiter}${inheritedEnvironment.PATH}`,
};

test("staged entry uses the installed toolchain without loading source modules", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-format-entry-"));
  try {
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}");
    writeFileSync(nodePath.join(root, "data.json"), '{"a":1}\n');
    const run = spawnSync(process.execPath, [entry, "staged", "--", "data.json"], { cwd: root, env, encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(readFileSync(nodePath.join(root, "data.json"), "utf8"), '{ "a": 1 }\n');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("missing installed tool fails without editing the source", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-format-entry-"));
  try {
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}");
    writeFileSync(nodePath.join(root, "data.json"), '{"a":1}\n');
    const run = spawnSync(process.execPath, [entry, "staged", "--", "data.json"], {
      cwd: root,
      env: { ...env, PATH: "/usr/bin:/bin" },
      encoding: "utf8",
    });
    assert.notEqual(run.status, 0);
    assert.equal(readFileSync(nodePath.join(root, "data.json"), "utf8"), '{"a":1}\n');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
