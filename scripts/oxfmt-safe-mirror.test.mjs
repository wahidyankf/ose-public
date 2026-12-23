import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
import test from "node:test";
import { mirrorFiles } from "./oxfmt-safe-mirror.mjs";

test("mirrors ordinary relative paths and rejects links, traversal and self-reference", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-mirror-source-"));
  const dest = mkdtempSync(nodePath.join(tmpdir(), "ose-mirror-dest-"));
  try {
    mkdirSync(nodePath.join(root, "nested"));
    writeFileSync(nodePath.join(root, "nested", "a b.json"), '{"x":1}');
    const records = mirrorFiles(root, dest, ["nested/a b.json", "deleted.json"]);
    assert.equal(records.length, 1);
    assert.equal(readFileSync(nodePath.join(dest, "nested", "a b.json"), "utf8"), '{"x":1}');
    assert.throws(() => mirrorFiles(root, dest, ["../outside.json"]), /Unsafe/u);
    symlinkSync("/etc/passwd", nodePath.join(root, "nested", "link.json"));
    assert.throws(() => mirrorFiles(root, dest, ["nested/link.json"]), /symlink/u);
    writeFileSync(nodePath.join(root, "nested", "package.json"), '{"name":"tailwindcss"}');
    assert.throws(() => mirrorFiles(root, dest, ["nested/package.json"]), /self-resolution/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(dest, { recursive: true, force: true });
  }
});

test("rejects a non-object package manifest before placing it in the mirror", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-mirror-source-"));
  const dest = mkdtempSync(nodePath.join(tmpdir(), "ose-mirror-dest-"));
  try {
    writeFileSync(nodePath.join(root, "package.json"), '"tailwindcss"');
    assert.throws(() => mirrorFiles(root, dest, ["package.json"]), /Invalid package manifest/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(dest, { recursive: true, force: true });
  }
});
