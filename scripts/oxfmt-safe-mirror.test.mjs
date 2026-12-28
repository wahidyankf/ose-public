import assert from "node:assert/strict";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
import test from "node:test";
import { assertRegularFile, assertSameFile, assertUnchanged, mirrorFiles } from "./oxfmt-safe-mirror.mjs";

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

test("refuses the root itself and a directory as formatter inputs", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-mirror-refuse-"));
  const dest = mkdtempSync(nodePath.join(tmpdir(), "ose-mirror-dest-"));
  try {
    mkdirSync(nodePath.join(root, "sub"));
    assert.throws(() => mirrorFiles(root, dest, ["."]), /outside root/u);
    assert.throws(() => mirrorFiles(root, dest, ["sub"]), /must be a regular file/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(dest, { recursive: true, force: true });
  }
});

test("accepts a regular file only when its path has no link in it", () => {
  const base = mkdtempSync(nodePath.join(tmpdir(), "ose-mirror-stat-"));
  try {
    const real = nodePath.join(base, "real");
    mkdirSync(real);
    writeFileSync(nodePath.join(real, "a.txt"), "a");
    symlinkSync(real, nodePath.join(base, "link"));
    const info = lstatSync(nodePath.join(real, "a.txt"), { bigint: true });
    assert.doesNotThrow(() => assertRegularFile(info, nodePath.join(real, "a.txt")));
    assert.throws(() => assertRegularFile(lstatSync(real, { bigint: true }), real), /must be a regular file/u);
    assert.throws(() => assertRegularFile(info, nodePath.join(base, "link", "a.txt")), /must be a regular file/u);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("refuses a file that differs from the one checked before it was opened", () => {
  const base = mkdtempSync(nodePath.join(tmpdir(), "ose-mirror-open-"));
  try {
    const file = nodePath.join(base, "a.txt");
    writeFileSync(file, "a");
    const info = lstatSync(file, { bigint: true });
    const same = { isFile: () => true, ino: info.ino, dev: info.dev };
    assert.doesNotThrow(() => assertSameFile(info, same, file));
    assert.throws(
      () => assertSameFile(info, { ...same, isFile: () => false }, file),
      /identity changed before reading/u,
    );
    assert.throws(
      () => assertSameFile(info, { ...same, ino: info.ino + 1n }, file),
      /identity changed before reading/u,
    );
    assert.throws(
      () => assertSameFile(info, { ...same, dev: info.dev + 1n }, file),
      /identity changed before reading/u,
    );
    const link = nodePath.join(base, "link");
    symlinkSync(base, link);
    assert.throws(() => assertSameFile(info, same, nodePath.join(link, "a.txt")), /identity changed before reading/u);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("refuses a read during which the file, its directory, or the root changed", () => {
  const file = { ino: 1n, dev: 1n, mode: 1n, size: 1n, mtimeNs: 1n };
  const directory = { ino: 2n, dev: 2n };
  const root = { ino: 3n, dev: 3n };
  /**
   * @param {{ file?: Partial<typeof file>, directory?: Partial<typeof directory>, root?: Partial<typeof root> }} changes
   * @returns {Parameters<typeof assertUnchanged>[0]}
   */
  const states = (changes) => ({
    opened: file,
    after: { ...file, ...changes.file },
    parentInfo: directory,
    parentAfter: { ...directory, ...changes.directory },
    rootInfo: root,
    rootAfter: { ...root, ...changes.root },
  });
  assert.doesNotThrow(() => assertUnchanged(states({ file: {}, directory: {}, root: {} })));
  const variants = [
    { file: { ino: 9n } },
    { file: { dev: 9n } },
    { file: { mode: 9n } },
    { file: { size: 9n } },
    { file: { mtimeNs: 9n } },
    { directory: { ino: 9n } },
    { directory: { dev: 9n } },
    { root: { ino: 9n } },
    { root: { dev: 9n } },
  ];
  for (const changes of variants) {
    assert.throws(
      () => assertUnchanged(states({ file: {}, directory: {}, root: {}, ...changes })),
      /changed while reading/u,
    );
  }
});

test("refuses a relative input that is empty, climbs out of the root, or is absolute", async () => {
  const mirror = await import("./oxfmt-safe-mirror.mjs");
  const outside = /Formatter input outside root/u;
  assert.throws(() => mirror.refuseOutsideRoot(""), outside);
  assert.throws(() => mirror.refuseOutsideRoot(".."), outside);
  assert.throws(() => mirror.refuseOutsideRoot(`..${nodePath.sep}outside.ts`), outside);
  assert.throws(() => mirror.refuseOutsideRoot(nodePath.resolve("/outside.ts")), outside);
  assert.equal(mirror.refuseOutsideRoot(`inside${nodePath.sep}file.ts`), undefined);
  assert.equal(mirror.refuseOutsideRoot("..file.ts"), undefined);
});
