import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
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
