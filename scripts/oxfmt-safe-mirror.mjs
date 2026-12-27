import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { isRecord } from "./oxfmt-safe-config.mjs";

const PERMISSION_MODULUS = 0o1000n;

/**
 * Refuse a path relative to the root that is empty, climbs out of the root, or is absolute.
 * @param {string} rel
 */
export function refuseOutsideRoot(rel) {
  if (!rel || rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    throw new Error("Formatter input outside root");
  }
}

/**
 * @param {string} sourceRoot
 * @param {string} input
 * @returns {{absolute: string, rel: string} | undefined}
 */
function approvedInput(sourceRoot, input) {
  if (
    !input ||
    path.isAbsolute(input) ||
    input.includes("\0") ||
    input.split("/").some((part) => part === ".." || part === "node_modules")
  ) {
    throw new Error("Unsafe formatter input path");
  }
  const absolute = path.resolve(sourceRoot, input);
  const rel = path.relative(sourceRoot, absolute);
  refuseOutsideRoot(rel);
  let current = sourceRoot;
  for (const part of rel.split(path.sep)) {
    current = path.resolve(current, part);
    try {
      if (lstatSync(current).isSymbolicLink()) {
        throw new Error("Formatter input contains a symlink");
      }
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
        throw error;
      }
      return;
    }
  }
  return { absolute, rel };
}

/**
 * Refuse anything that is not a regular file whose path has no link in it.
 * @param {import("node:fs").BigIntStats} info
 * @param {string} absolute
 */
export function assertRegularFile(info, absolute) {
  if (!info.isFile() || realpathSync(absolute) !== absolute) {
    throw new Error("Formatter input must be a regular file");
  }
}

/**
 * Refuse a file that is not the one that was checked before it was opened.
 * @param {{ isFile: () => boolean, ino: bigint, dev: bigint }} info
 * @param {{ isFile: () => boolean, ino: bigint, dev: bigint }} opened
 * @param {string} absolute
 */
export function assertSameFile(info, opened, absolute) {
  if (!opened.isFile() || opened.ino !== info.ino || opened.dev !== info.dev || realpathSync(absolute) !== absolute) {
    throw new Error("Formatter input identity changed before reading");
  }
}

/**
 * @param {{ ino: bigint, dev: bigint }} left
 * @param {{ ino: bigint, dev: bigint }} right
 * @returns {boolean}
 */
function sameInode(left, right) {
  return left.ino === right.ino && left.dev === right.dev;
}

/**
 * Refuse a read during which the file, its directory, or the root changed.
 * @param {{ opened: { ino: bigint, dev: bigint, mode: bigint, size: bigint, mtimeNs: bigint }, after: { ino: bigint, dev: bigint, mode: bigint, size: bigint, mtimeNs: bigint }, parentInfo: { ino: bigint, dev: bigint }, parentAfter: { ino: bigint, dev: bigint }, rootInfo: { ino: bigint, dev: bigint }, rootAfter: { ino: bigint, dev: bigint } }} states
 */
export function assertUnchanged({ opened, after, parentInfo, parentAfter, rootInfo, rootAfter }) {
  const unchanged =
    sameInode(opened, after) &&
    opened.mode === after.mode &&
    opened.size === after.size &&
    opened.mtimeNs === after.mtimeNs &&
    sameInode(parentInfo, parentAfter) &&
    sameInode(rootInfo, rootAfter);
  if (!unchanged) {
    throw new Error("Formatter input identity changed while reading");
  }
}

/**
 * @param {string} sourceRoot
 * @param {string} absolute
 * @returns {{bytes: Buffer, info: import("node:fs").BigIntStats, rootInfo: import("node:fs").BigIntStats, parentInfo: import("node:fs").BigIntStats}}
 */
function readStable(sourceRoot, absolute) {
  const info = lstatSync(absolute, { bigint: true });
  const rootInfo = lstatSync(sourceRoot, { bigint: true });
  const parentInfo = lstatSync(path.dirname(absolute), { bigint: true });
  assertRegularFile(info, absolute);
  // Read-only is zero. Keep O_NOFOLLOW when opening the already resolved path.
  const fd = openSync(absolute, constants.O_NOFOLLOW);
  try {
    const opened = fstatSync(fd, { bigint: true });
    assertSameFile(info, opened, absolute);
    const bytes = readFileSync(fd);
    const after = fstatSync(fd, { bigint: true });
    const parentAfter = lstatSync(path.dirname(absolute), { bigint: true });
    const rootAfter = lstatSync(sourceRoot, { bigint: true });
    assertUnchanged({ opened, after, parentInfo, parentAfter, rootInfo, rootAfter });
    return { bytes, info, rootInfo, parentInfo };
  } finally {
    closeSync(fd);
  }
}

/**
 * @param {string} source
 * @param {string} destination
 * @param {readonly string[]} paths
 * @returns {{source: string, target: string, bytes: Buffer, mode: number, inode: number, device: number, snapshot: {root: string[], parent: string[], original: string[], path: string}}[]}
 */
export function mirrorFiles(source, destination, paths) {
  const sourceRoot = realpathSync(source);
  const records = [];
  for (const input of paths) {
    const approved = approvedInput(sourceRoot, input);
    if (!approved) {
      continue;
    }
    const { absolute, rel } = approved;
    const { bytes, info, rootInfo, parentInfo } = readStable(sourceRoot, absolute);
    if (rel.split(path.sep).at(-1) === "package.json") {
      /** @type {unknown} */
      const manifest = JSON.parse(bytes.toString("utf8"));
      if (!isRecord(manifest)) {
        throw new Error("Invalid package manifest");
      }
      if (manifest.name === "tailwindcss") {
        throw new Error("Tailwind package self-resolution is forbidden");
      }
    }
    const target = path.resolve(destination, rel);
    mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
    // The low three octal digits are the regular permission bits (excluding special mode bits).
    writeFileSync(target, bytes, { flag: "wx", mode: Number(info.mode % PERMISSION_MODULUS) });
    records.push({
      source: absolute,
      target,
      bytes,
      mode: Number(info.mode),
      inode: Number(info.ino),
      device: Number(info.dev),
      snapshot: {
        root: [String(rootInfo.dev), String(rootInfo.ino)],
        parent: [String(parentInfo.dev), String(parentInfo.ino)],
        original: [
          String(info.dev),
          String(info.ino),
          String(info.mode),
          createHash("sha256").update(bytes).digest("hex"),
        ],
        path: rel,
      },
    });
  }
  return records;
}
