#!/usr/bin/env node
// Copyright (c) 2026 wahidyankf
/**
 * Retire the bundled npm from the selected mise-managed CI Node image. Every command runs as an argument list with no
 * shell, and every unsafe path or selection is refused before anything is changed. The script reads no environment
 * variable: the caller passes HOME and the mise data settings as arguments, and child processes inherit the
 * environment.
 * Usage: node scripts/retire-ci-node-npm.mjs <mise executable> <HOME> <MISE_DATA_DIR or ""> <XDG_DATA_HOME or "">
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { isEntryPoint } from "./entry-point.mjs";

// The digests of the two shipped npm launcher wrappers that the retirement may remove.
const WRAPPERS = new Set([
  "b5b9e4ea55578d78472243a8c65cf0d27264a226d4596ea7203379b42a167192",
  "0a6f43cb58b81269aad0d3eff77f68b5d06ea7c241c199a63bee8b0dd337effc",
]);

// The mode of the marker directory that holds the npm tree while it is retired.
const PRIVATE_DIRECTORY_MODE = 0o700;
// The permission bits of a mode, below the file-type bits.
const PERMISSION_SPACE = 4096;
const GROUP_WRITE = 0o20;
const OTHER_WRITE = 0o2;
const BINARY_BASE = 2;
const ROOT_UID = 0;
// The program, this script, the mise executable, HOME, MISE_DATA_DIR, and XDG_DATA_HOME.
const ARGUMENT_COUNT = 6;
const MARKER_NAME = ".ci-npm-retirement-pending";
const NPM_LAUNCHERS = ["npm", "npx"];
const RESHIM_TIMEOUT_MS = 60_000;
const VERSION_PATTERN = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u;
const LAUNCHER_TARGET = "../lib/node_modules/npm/bin/";

/** A safety refusal: the retirement stops with this reason, and nothing after it runs. */
export class RefusalError extends Error {
  /** @param {string} reason */
  constructor(reason) {
    super(reason);
    this.name = "RefusalError";
  }
}

/**
 * @param {string} reason
 * @returns {never}
 */
function refuse(reason) {
  throw new RefusalError(reason);
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>} whether the value is a JSON object
 */
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} error
 * @returns {error is NodeJS.ErrnoException} whether the value is an error that carries a system code
 */
function isSystemError(error) {
  return error instanceof Error && "code" in error && typeof error.code === "string";
}

/**
 * @param {unknown} error
 * @returns {string | undefined} the error's system code, such as ENOENT
 */
function errorCode(error) {
  return isSystemError(error) ? error.code : undefined;
}

/**
 * @param {unknown} error
 * @returns {string} the text of the error
 */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Whether a single bit is set, without bitwise operators.
 * @param {number} value
 * @param {number} bit
 * @returns {boolean}
 */
function hasBit(value, bit) {
  return Math.floor(value / bit) % BINARY_BASE === 1;
}

/**
 * @param {number} mode
 * @returns {boolean} whether the group or other write bit is set
 */
function hasGroupOrOtherWrite(mode) {
  return hasBit(mode, GROUP_WRITE) || hasBit(mode, OTHER_WRITE);
}

/**
 * @param {number} mode
 * @returns {number} the permission bits of a mode
 */
function permissionsOf(mode) {
  return mode % PERMISSION_SPACE;
}

/**
 * @param {number} permissions
 * @returns {number} the permissions with the group and other write bits cleared
 */
function withoutGroupOrOtherWrite(permissions) {
  const group = hasBit(permissions, GROUP_WRITE) ? GROUP_WRITE : 0;
  const other = hasBit(permissions, OTHER_WRITE) ? OTHER_WRITE : 0;
  return permissions - group - other;
}

/**
 * The user id of this process, refused where the platform has none.
 * @returns {number}
 */
function currentUid() {
  const uid = process.getuid?.();
  if (uid === undefined) {
    refuse("POSIX user ids are required");
  }
  return uid;
}

/**
 * Run an argument list with no shell, fail on a non-zero exit, and return stdout when it is captured. The child
 * inherits this process's environment, and a child that outlives its timeout is killed with SIGKILL.
 * @param {string[]} argv - the executable and its arguments
 * @param {{ timeoutMs?: number, capture?: boolean }} [options]
 * @returns {string}
 */
function runTool(argv, { timeoutMs, capture = true } = {}) {
  const [file = "", ...args] = argv;
  const output = execFileSync(file, args, {
    encoding: "utf8",
    killSignal: "SIGKILL",
    timeout: timeoutMs,
    stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit",
  });
  return capture ? output : "";
}
/**
 * @param {string} target
 * @returns {boolean} whether the path is a symbolic link, without following it
 */
function isSymlink(target) {
  try {
    return fs.lstatSync(target).isSymbolicLink();
  } catch (error) {
    if (errorCode(error) === "ENOENT") {
      return false;
    }
    throw error;
  }
}

/**
 * @param {string} target
 * @returns {boolean} whether the path exists, following a symbolic link
 */
function exists(target) {
  return fs.existsSync(target);
}

/**
 * The real path of a path that may not exist yet, resolved as far as it does.
 * @param {string} target
 * @returns {string}
 */
function resolveLoosely(target) {
  try {
    return fs.realpathSync(target);
  } catch {
    return path.resolve(target);
  }
}

/**
 * @param {unknown} value
 * @returns {Record<string, unknown> | null} the value as a JSON object, or null when it is not one
 */
function asObject(value) {
  return isRecord(value) ? value : null;
}

/**
 * @param {unknown} value
 * @returns {unknown[] | null} the value as a JSON array, or null when it is not one
 */
function asList(value) {
  return Array.isArray(value) ? value : null;
}

/**
 * @param {string} target
 * @returns {boolean} whether the current user may execute the path
 */
function canExecute(target) {
  try {
    fs.accessSync(target, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Refuse unless the path is a directory this user owns, with no group or other write bit.
 * @param {string} target
 * @returns {void}
 */
export function ownedDirectory(target) {
  const info = fs.lstatSync(target);
  if (!info.isDirectory() || info.uid !== currentUid() || hasGroupOrOtherWrite(info.mode)) {
    refuse("unsafe directory");
  }
}

/**
 * Remove the group and other write bits from an owned file or directory, refusing any other target. The mode changes
 * through a descriptor opened without following links, after the target is checked again. Device and inode numbers
 * are compared as exact integers, so two inodes that differ only beyond 2^53 are told apart.
 * @param {string} target
 * @param {{ directory?: boolean }} [options]
 * @returns {void}
 */
export function repairOwnedMode(target, { directory = false } = {}) {
  const info = fs.lstatSync(target, { bigint: true });
  const validType = directory ? info.isDirectory() : info.isFile();
  if (!validType || Number(info.uid) !== currentUid() || (!directory && Number(info.nlink) !== 1)) {
    refuse("unsafe permission repair target");
  }
  if (!hasGroupOrOtherWrite(Number(info.mode))) {
    return;
  }
  // The flags are distinct bits, so adding them is the same as joining them.
  const flags = fs.constants.O_RDONLY + fs.constants.O_NOFOLLOW + (directory ? fs.constants.O_DIRECTORY : 0);
  const descriptor = fs.openSync(target, flags);
  try {
    const current = fs.fstatSync(descriptor, { bigint: true });
    if (
      current.dev !== info.dev ||
      current.ino !== info.ino ||
      current.mode !== info.mode ||
      current.uid !== info.uid
    ) {
      refuse("permission repair target changed");
    }
    fs.fchmodSync(descriptor, withoutGroupOrOtherWrite(permissionsOf(Number(info.mode))));
  } finally {
    fs.closeSync(descriptor);
  }
}

/**
 * List the npm and npx shims that point at mise, refusing any other shim.
 * @param {string} data - the resolved mise data directory
 * @param {string} mise - the absolute mise executable
 * @returns {string[]}
 */
export function inspectShims(data, mise) {
  const root = path.join(data, "shims");
  if (isSymlink(root)) {
    refuse("unsafe shims directory");
  }
  if (!exists(root)) {
    return [];
  }
  ownedDirectory(root);
  const executable = fs.realpathSync(mise);
  const info = fs.statSync(executable);
  if (
    !info.isFile() ||
    ![ROOT_UID, currentUid()].includes(info.uid) ||
    hasGroupOrOtherWrite(info.mode) ||
    !canExecute(executable)
  ) {
    refuse("unsafe mise executable");
  }
  /** @type {string[]} */
  const found = [];
  for (const name of NPM_LAUNCHERS) {
    const shim = path.join(root, name);
    let link;
    try {
      link = fs.lstatSync(shim);
    } catch (error) {
      if (errorCode(error) === "ENOENT") {
        continue;
      }
      throw error;
    }
    if (!link.isSymbolicLink() || link.uid !== currentUid() || fs.realpathSync(shim) !== executable) {
      refuse("unexpected mise shim");
    }
    found.push(shim);
  }
  return found;
}

/**
 * The resolved mise data directory: MISE_DATA_DIR when it is given, else a mise directory under XDG_DATA_HOME, else one
 * under HOME. An empty argument stands for an unset setting. The parent-reference check reads the joined text before
 * any normalisation, so a parent reference in HOME, XDG_DATA_HOME, or MISE_DATA_DIR is refused.
 * @param {string} home
 * @param {string} misedata
 * @param {string} xdg
 * @returns {string}
 */
export function dataDirectory(home, misedata, xdg) {
  const raw = misedata || `${xdg || `${home}/.local/share`}/mise`;
  if (!path.isAbsolute(home) || !path.isAbsolute(raw) || raw.split("/").includes("..")) {
    refuse("invalid mise data directory");
  }
  return path.join(fs.realpathSync(path.dirname(raw)), path.basename(raw));
}
/**
 * The exact installed Node version that mise selects for this project, and its install path.
 * @param {string} mise
 * @returns {[string, string]}
 */
export function selectedNode(mise) {
  const records = asList(JSON.parse(runTool([mise, "ls", "--current", "--json", "node"])));
  const record = records?.length === 1 ? asObject(records[0]) : null;
  if (record === null) {
    refuse("one active Node selection required");
  }
  const {
    version,
    requested_version: requested,
    installed,
    active,
    source: sourceRecord,
    install_path: installText,
  } = record;
  if (
    typeof version !== "string" ||
    !VERSION_PATTERN.test(version) ||
    requested !== version ||
    installed !== true ||
    active !== true
  ) {
    refuse("exact installed Node selection required");
  }
  const source = asObject(sourceRecord);
  const sourceText = source?.type === "mise.toml" ? source.path : null;
  if (typeof sourceText !== "string") {
    refuse("project mise configuration required");
  }
  if (
    !path.isAbsolute(sourceText) ||
    resolveLoosely(sourceText) !== fs.realpathSync(path.join(process.cwd(), ".mise.toml"))
  ) {
    refuse("unexpected Node selection source");
  }
  if (typeof installText !== "string" || !path.isAbsolute(installText)) {
    refuse("unexpected Node install path");
  }
  return [version, installText];
}

/**
 * Refuse unless the selected Node install is owned, private to its owner, and runs the selected version.
 * @param {string} data
 * @param {string} version
 * @param {string} expected
 * @returns {void}
 */
export function verifyInstall(data, version, expected) {
  let current = data;
  ownedDirectory(current);
  for (const part of ["installs", "node", version]) {
    current = path.join(current, part);
    if (part === version) {
      repairOwnedMode(current, { directory: true });
    }
    ownedDirectory(current);
  }
  for (const part of ["bin", "lib", "lib/node_modules"]) {
    ownedDirectory(path.join(expected, part));
  }
  const node = path.join(expected, "bin/node");
  const info = fs.lstatSync(node);
  if (!info.isFile() || info.uid !== currentUid() || hasGroupOrOtherWrite(info.mode)) {
    refuse("unsafe Node binary");
  }
  if (runTool([node, "--version"]).trim() !== `v${version}`) {
    refuse("unexpected Node version");
  }
}

/**
 * The npm tree, the marker directory, and the quarantine inside the marker for one Node install.
 * @param {string} expected
 * @returns {{ package: string, marker: string, quarantine: string }}
 */
export function retirementPaths(expected) {
  const marker = path.join(expected, MARKER_NAME);
  return { package: path.join(expected, "lib/node_modules/npm"), marker, quarantine: path.join(marker, "npm") };
}

/**
 * Refuse a marker directory that is a symlink, or whose mode or contents this script did not create.
 * @param {string} marker
 * @returns {void}
 */
function checkMarker(marker) {
  if (isSymlink(marker)) {
    refuse("unsafe marker");
  }
  if (exists(marker)) {
    ownedDirectory(marker);
    const mode = permissionsOf(fs.statSync(marker).mode);
    if (mode !== PRIVATE_DIRECTORY_MODE || fs.readdirSync(marker).some((name) => name !== "npm")) {
      refuse("unexpected marker contents");
    }
  }
}

/**
 * Refuse an npm tree that is a symlink, or whose package manifest is not the npm package.
 * @param {string} pkg
 * @returns {void}
 */
function checkNpmTree(pkg) {
  if (isSymlink(pkg)) {
    refuse("unsafe package");
  }
  if (exists(pkg)) {
    ownedDirectory(pkg);
    const metadata = path.join(pkg, "package.json");
    const info = fs.lstatSync(metadata);
    if (!info.isFile() || info.uid !== currentUid() || hasGroupOrOtherWrite(info.mode)) {
      refuse("unexpected npm package");
    }
    const manifest = asObject(JSON.parse(fs.readFileSync(metadata, "utf8")));
    if (manifest === null || manifest.name !== "npm") {
      refuse("unexpected npm package");
    }
  }
}

/**
 * Refuse any leftover marker, quarantine, or npm tree that this script did not create.
 * @param {string} pkg
 * @param {string} marker
 * @param {string} quarantine
 * @returns {void}
 */
export function checkRetirementState(pkg, marker, quarantine) {
  checkMarker(marker);
  if (isSymlink(quarantine)) {
    refuse("unsafe quarantine");
  }
  if (exists(quarantine)) {
    ownedDirectory(quarantine);
    if (exists(pkg) || isSymlink(pkg)) {
      refuse("duplicate npm tree");
    }
  }
  checkNpmTree(pkg);
}

/**
 * Return the npm and npx launchers to remove, refusing any launcher this script does not recognise. A launcher is
 * checked for its type, owner, and link count before it is read, so a FIFO or a device is refused rather than read.
 * @param {string} expected
 * @param {Set<string>} [wrappers] - the digests of the launcher wrappers that may be removed
 * @returns {string[]}
 */
export function collectLaunchers(expected, wrappers = WRAPPERS) {
  /** @type {string[]} */
  const launchers = [];
  for (const name of NPM_LAUNCHERS) {
    const launcher = path.join(expected, "bin", name);
    if (isSymlink(launcher)) {
      // The raw target is compared, since a doubled or trailing slash would still resolve to the same file.
      const expectedText = `${LAUNCHER_TARGET}${name}-cli.js`;
      if (
        fs.readlinkSync(launcher) !== expectedText ||
        fs.lstatSync(launcher).size !== Buffer.byteLength(expectedText)
      ) {
        refuse("unexpected launcher link");
      }
    } else if (exists(launcher)) {
      const info = fs.lstatSync(launcher);
      if (name !== "npm" || !info.isFile() || info.uid !== currentUid() || info.nlink !== 1) {
        refuse("unexpected launcher");
      }
      const digest = createHash("sha256").update(fs.readFileSync(launcher)).digest("hex");
      if (!wrappers.has(digest)) {
        refuse("unexpected launcher");
      }
      repairOwnedMode(launcher);
    } else {
      continue;
    }
    launchers.push(launcher);
  }
  return launchers;
}
/**
 * Whether removing a tree leaves the directory that one of its links points at in place. Node has no descriptor-based
 * removal, as Python had, so the retirement checks the behaviour it relies on before it removes anything: a link in a
 * probe tree is removed as a link, and the directory it points at survives. The probe lives in the 0700 marker
 * directory and is removed afterwards.
 * @param {string} marker
 * @returns {boolean}
 */
function removalKeepsLinks(marker) {
  const probe = path.join(marker, "probe");
  const victim = path.join(marker, "victim");
  try {
    fs.mkdirSync(victim);
    fs.writeFileSync(path.join(victim, "keep"), "keep");
    fs.mkdirSync(probe);
    fs.symlinkSync(victim, path.join(probe, "link"));
    fs.rmSync(probe, { recursive: true });
    return !exists(probe) && exists(path.join(victim, "keep"));
  } finally {
    fs.rmSync(victim, { recursive: true, force: true });
    fs.rmSync(probe, { recursive: true, force: true });
  }
}

/**
 * Remove the launchers and the npm tree through a marker, then reshim and remove the npm shims. The removal is probed
 * first, and nothing is changed when the probe fails.
 * @param {string} mise
 * @param {string} data
 * @param {string} expected
 * @param {string[]} launchers
 * @param {{ shimsOf?: (data: string, mise: string) => string[], reshimTimeoutMs?: number }} [options]
 * @returns {void}
 */
export function retire(
  mise,
  data,
  expected,
  launchers,
  { shimsOf = inspectShims, reshimTimeoutMs = RESHIM_TIMEOUT_MS } = {},
) {
  const { package: pkg, marker, quarantine } = retirementPaths(expected);
  if (!exists(marker)) {
    fs.mkdirSync(marker, { mode: PRIVATE_DIRECTORY_MODE });
  }
  if (!removalKeepsLinks(marker)) {
    refuse("safe removal unavailable");
  }
  for (const launcher of launchers) {
    fs.unlinkSync(launcher);
  }
  if (exists(pkg)) {
    fs.renameSync(pkg, quarantine);
  }
  if (exists(quarantine)) {
    fs.rmSync(quarantine, { recursive: true });
  }
  runTool([mise, "reshim"], { timeoutMs: reshimTimeoutMs, capture: false });
  for (const shim of shimsOf(data, mise)) {
    fs.unlinkSync(shim);
  }
  if (shimsOf(data, mise).length > 0) {
    refuse("mise shims remain");
  }
  fs.rmdirSync(marker);
}
/**
 * Check the selected Node install, then retire its bundled npm if anything remains to remove.
 * @param {string[]} argv - the runtime, this script, the mise executable, HOME, MISE_DATA_DIR, and XDG_DATA_HOME
 * @param {{ wrappers?: Set<string>, shimsOf?: (data: string, mise: string) => string[] }} [options]
 * @returns {string} the line the command prints on success
 */
export function main(argv, { wrappers = WRAPPERS, shimsOf = inspectShims } = {}) {
  const mise = argv[2] ?? "";
  const home = argv[3] ?? "";
  const misedata = argv[4] ?? "";
  const xdg = argv[5] ?? "";
  if (argv.length !== ARGUMENT_COUNT || !path.isAbsolute(mise)) {
    refuse("absolute mise executable required");
  }
  if (home === "") {
    refuse("HOME is not set");
  }
  const data = dataDirectory(home, misedata, xdg);
  const [version, installPath] = selectedNode(mise);
  const expected = path.join(data, "installs/node", version);
  const selected = runTool([mise, "where", "node"]).trim();
  if (fs.realpathSync(installPath) !== expected || fs.realpathSync(selected) !== expected) {
    refuse("unexpected Node install path");
  }
  verifyInstall(data, version, expected);
  const { package: pkg, marker, quarantine } = retirementPaths(expected);
  checkRetirementState(pkg, marker, quarantine);
  const shims = shimsOf(data, mise);
  const launchers = collectLaunchers(expected, wrappers);
  if (launchers.length > 0 || exists(pkg) || exists(marker) || shims.length > 0) {
    retire(mise, data, expected, launchers, { shimsOf });
  }
  return "bundled npm retired\n";
}

/**
 * Run the retirement as the command line does: the success line, or the refusal with a non-zero exit.
 * @param {string[]} argv
 * @param {{ wrappers?: Set<string>, shimsOf?: (data: string, mise: string) => string[] }} [options]
 * @returns {{ exitCode: number, stdout: string, stderr: string }}
 */
export function runCli(argv, options = {}) {
  try {
    return { exitCode: 0, stdout: main(argv, options), stderr: "" };
  } catch (error) {
    return { exitCode: 1, stdout: "", stderr: `npm retirement refused: ${messageOf(error)}\n` };
  }
}

if (isEntryPoint(import.meta.filename)) {
  const result = runCli(process.argv);
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.exitCode;
}
