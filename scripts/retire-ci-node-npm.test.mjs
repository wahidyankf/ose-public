// Copyright (c) 2026 wahidyankf
// Tests for retire-ci-node-npm.mjs: the retirement of the bundled npm and its refusals, against a temporary home.
// The command line takes HOME and the mise data settings as arguments, so the tests never set an environment variable.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, mock, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  RefusalError,
  checkRetirementState,
  collectLaunchers,
  dataDirectory,
  inspectShims,
  main,
  ownedDirectory,
  repairOwnedMode,
  retire,
  retirementPaths,
  runCli,
} from "./retire-ci-node-npm.mjs";

const SCRIPT = fileURLToPath(new URL("retire-ci-node-npm.mjs", import.meta.url));
// Modes the fixtures pin: tight ones pass the helper's checks, loose ones carry a group or other write bit.
const TIGHT_MODE = 0o755;
const TIGHT_FILE_MODE = 0o644;
const LOOSE_MODE = 0o775;
const LOOSE_FILE_MODE = 0o664;
const OPEN_FILE_MODE = 0o666;
const OTHER_WRITABLE_MODE = 0o646;
const PRIVATE_MODE = 0o700;
const NO_ACCESS_MODE = 0o000;
const PERMISSION_SPACE = 4096;
const GROUP_WRITE = 0o20;
const OTHER_WRITE = 0o2;
const BINARY_BASE = 2;
const WRAPPER_BODY = "#!/bin/sh\necho stand-in launcher\n";
const VERSION = "24.24.0";
const NEW_VERSION = "24.99.1";
const MARKER = ".ci-npm-retirement-pending";
const TIMEOUT_LIMIT_MS = 10_000;

/** @type {string[]} */
const temporary = [];

after(() => {
  for (const created of temporary) {
    fs.rmSync(created, { recursive: true, force: true });
  }
});

/**
 * A new temporary directory, resolved, removed when this file's tests end.
 * @returns {string}
 */
function tempDir() {
  const created = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "retire-ci-node-npm-")));
  temporary.push(created);
  return created;
}

/**
 * @param {string} target
 * @param {string} text
 * @param {number} [permissions]
 * @returns {void}
 */
function writeFile(target, text, permissions = TIGHT_FILE_MODE) {
  fs.writeFileSync(target, text);
  fs.chmodSync(target, permissions);
}

/**
 * Create a directory and any missing parents, each pinned to the tight mode so the process umask cannot widen them.
 * @param {string} target
 * @returns {string}
 */
function directory(target) {
  const missing = [];
  for (let current = target; !fs.existsSync(current); current = path.dirname(current)) {
    missing.unshift(current);
  }
  for (const made of missing) {
    fs.mkdirSync(made);
    fs.chmodSync(made, TIGHT_MODE);
  }
  return target;
}

/**
 * @param {string} target
 * @returns {boolean} whether the path is a symbolic link, without following it
 */
function isSymlink(target) {
  try {
    return fs.lstatSync(target).isSymbolicLink();
  } catch {
    return false;
  }
}

/**
 * @param {string} target
 * @returns {number} the permission bits of the path, following links
 */
function permissionsOf(target) {
  return fs.statSync(target).mode % PERMISSION_SPACE;
}

/**
 * @param {number} permissions
 * @returns {boolean} whether the group or other write bit is set
 */
function writableByOthers(permissions) {
  return (
    Math.floor(permissions / GROUP_WRITE) % BINARY_BASE === 1 ||
    Math.floor(permissions / OTHER_WRITE) % BINARY_BASE === 1
  );
}

/**
 * Fail the test with the message unless the condition holds.
 * @param {boolean} holds
 * @param {string} message
 * @returns {void}
 */
function expect(holds, message) {
  assert.ok(holds, message);
}

/**
 * Expect the body to refuse, with the named reason when one is given.
 * @param {() => unknown} body
 * @param {string} [reason]
 * @returns {void}
 */
function refusal(body, reason) {
  if (reason === undefined) {
    assert.throws(body, RefusalError);
  } else {
    assert.throws(body, { name: "RefusalError", message: reason });
  }
}

/**
 * @param {string} version
 * @param {string} image
 * @param {string} config
 * @returns {Record<string, unknown>} the selection record that mise reports for one pinned image
 */
function selectionOf(version, image, config) {
  return {
    version,
    requested_version: version,
    install_path: image,
    source: { type: "mise.toml", path: config },
    installed: true,
    active: true,
  };
}

/**
 * Write the mise stand-in. Its ls and where answers are read from files beside it, and its reshim step runs the
 * given shell text.
 * @param {string} mise
 * @param {string} [reshim]
 * @returns {void}
 */
function writeMise(mise, reshim = ":") {
  writeFile(
    mise,
    [
      "#!/bin/sh",
      'here=$(/usr/bin/dirname "$0")',
      'case "$1" in',
      'ls) /bin/cat "$here/selection.json" ;;',
      'where) /bin/cat "$here/where.txt" ;;',
      `reshim) ${reshim} ;;`,
      "*) exit 1 ;;",
      "esac",
      "",
    ].join("\n"),
    TIGHT_MODE,
  );
}

/**
 * A temporary home with a pinned Node image, a mise stand-in, and the default mise data settings.
 * @returns {{ home: string, version: string, config: string, image: string, mise: string, misedata: string, xdg: string }}
 */
function makeFixture() {
  const home = tempDir();
  const config = path.join(home, ".mise.toml");
  writeFile(config, `[tools]\nnode = "${VERSION}"\n`);
  const image = path.join(home, ".local/share/mise/installs/node", VERSION);
  directory(path.join(image, "bin"));
  directory(path.join(image, "lib/node_modules/npm"));
  directory(path.join(home, ".local/share/mise"));
  writeFile(path.join(image, "lib/node_modules/npm/package.json"), '{"name":"npm"}');
  writeFile(path.join(image, "bin/node"), `#!/bin/sh\necho v${VERSION}\n`, TIGHT_MODE);
  for (const name of ["npm", "npx"]) {
    fs.symlinkSync(`../lib/node_modules/npm/bin/${name}-cli.js`, path.join(image, "bin", name));
  }
  const mise = path.join(home, "mise");
  writeMise(mise);
  return { home, version: VERSION, config, image, mise, misedata: "", xdg: "" };
}

/**
 * The command-line arguments of a fixture: the runtime, this script, mise, HOME, MISE_DATA_DIR, and XDG_DATA_HOME.
 * @param {ReturnType<typeof makeFixture>} f
 * @returns {string[]}
 */
function argvOf(f) {
  return [process.execPath, SCRIPT, f.mise, f.home, f.misedata, f.xdg];
}

/**
 * Write the selection and the image that the mise stand-in reports for a run.
 * @param {ReturnType<typeof makeFixture>} f
 * @param {unknown} [selection] - a list of selection records, or the raw text that mise would print
 * @returns {void}
 */
function prepare(f, selection) {
  const text =
    typeof selection === "string"
      ? selection
      : JSON.stringify(selection ?? [selectionOf(f.version, f.image, f.config)]);
  writeFile(path.join(f.home, "selection.json"), `${text}\n`);
  writeFile(path.join(f.home, "where.txt"), `${f.image}\n`);
}

/**
 * Run the retirement in this process, from the fixture's home, against the stand-in mise.
 * @param {ReturnType<typeof makeFixture>} f
 * @param {{ selection?: unknown, options?: { wrappers?: Set<string>, shimsOf?: (data: string, mise: string) => string[] } }} [run]
 * @returns {{ code: number, stdout: string, stderr: string }}
 */
function runScript(f, { selection, options } = {}) {
  prepare(f, selection);
  const previous = process.cwd();
  process.chdir(f.home);
  try {
    const result = runCli(argvOf(f), options);
    return { code: result.exitCode, stdout: result.stdout, stderr: result.stderr };
  } finally {
    process.chdir(previous);
  }
}

/**
 * @param {string} body
 * @returns {string} the SHA-256 digest of a launcher body
 */
function digestOf(body) {
  return createHash("sha256").update(body).digest("hex");
}

test("the retirement removes the bundled npm and npx, and a second run is a no-op", () => {
  const f = makeFixture();
  const first = runScript(f);
  expect(first.code === 0, `the first run must retire the bundled tools and exit 0: ${first.stderr}`);
  expect(first.stdout === "bundled npm retired\n", "the success line must be printed");
  expect(!isSymlink(path.join(f.image, "bin/npm")), "bin/npm must be removed by the first run");
  expect(!isSymlink(path.join(f.image, "bin/npx")), "bin/npx must be removed by the first run");
  expect(fs.statSync(path.join(f.image, "bin/node")).isFile(), "bin/node must survive the retirement");
  expect(runScript(f).code === 0, "a second run over a retired image must exit 0 as a no-op");
});

test("a repinned image is retired alone and the previous pin keeps its npm", () => {
  const f = makeFixture();
  const oldImage = f.image;
  const newImage = path.join(path.dirname(oldImage), NEW_VERSION);
  fs.cpSync(oldImage, newImage, { recursive: true, verbatimSymlinks: true });
  writeFile(path.join(newImage, "bin/node"), `#!/bin/sh\necho v${NEW_VERSION}\n`, TIGHT_MODE);
  writeFile(f.config, `[tools]\nnode = "${NEW_VERSION}"\n`);
  f.image = newImage;
  f.version = NEW_VERSION;
  const repinned = runScript(f);
  expect(repinned.code === 0, `the run for the repinned image must exit 0; the helper said: ${repinned.stderr}`);
  expect(!isSymlink(path.join(newImage, "bin/npm")), "the selected image must lose bin/npm");
  expect(!fs.existsSync(path.join(newImage, "lib/node_modules/npm")), "the selected image must lose its npm tree");
  expect(isSymlink(path.join(oldImage, "bin/npm")), "the previous pin must keep bin/npm");
  expect(
    fs.statSync(path.join(oldImage, "lib/node_modules/npm")).isDirectory(),
    "the previous pin must keep its npm tree",
  );
});

test("a selection must be exactly one installed, active project pin", () => {
  const f = makeFixture();
  const selection = selectionOf(f.version, f.image, f.config);
  const invalid = [
    [],
    [selection, selection],
    [{ ...selection, requested_version: "24" }],
    [{ ...selection, version: "24", requested_version: "24" }],
    [{ ...selection, installed: false }],
    [{ ...selection, active: false }],
    [{ ...selection, source: { type: "mise.toml", path: path.join(f.home, "other.toml") } }],
    [{ ...selection, source: { type: "npm", path: f.config } }],
    [{ ...selection, source: { type: "mise.toml", path: 1 } }],
    [{ ...selection, install_path: "relative/install" }],
    [{ ...selection, install_path: 1 }],
  ];
  for (const candidate of invalid) {
    const result = runScript(f, { selection: candidate });
    expect(
      result.code !== 0,
      `an invalid selection must be refused with a non-zero exit: ${JSON.stringify(candidate)}`,
    );
    expect(isSymlink(path.join(f.image, "bin/npm")), "a refused selection must leave bin/npm in place");
    expect(
      fs.statSync(path.join(f.image, "lib/node_modules/npm")).isDirectory(),
      "a refused selection must leave the npm tree",
    );
  }
});

test("the install path of the selection must agree with mise where", () => {
  const f = makeFixture();
  const result = runScript(f, { selection: [{ ...selectionOf(f.version, f.image, f.config), install_path: f.home }] });
  expect(result.code !== 0, "an install path that disagrees with mise where must be refused");
  expect(isSymlink(path.join(f.image, "bin/npm")), "a refused install path must leave bin/npm in place");
  expect(
    fs.statSync(path.join(f.image, "lib/node_modules/npm")).isDirectory(),
    "a refused install path must leave the npm tree",
  );
});

test("stale shims that point at mise are removed even when the npm package is gone", () => {
  const f = makeFixture();
  expect(runScript(f).code === 0, "the first run must retire the image and exit 0");
  const shims = directory(path.join(path.resolve(f.image, "../../.."), "shims"));
  for (const name of ["npm", "npx"]) {
    fs.symlinkSync(f.mise, path.join(shims, name));
  }
  expect(runScript(f).code === 0, "a run over stale shims that point at mise must exit 0");
  expect(!isSymlink(path.join(shims, "npm")), "a stale npm shim that points at mise must be removed");
  expect(!isSymlink(path.join(shims, "npx")), "a stale npx shim that points at mise must be removed");
});

test("a foreign shim is refused before anything changes", () => {
  const f = makeFixture();
  const shims = directory(path.join(path.resolve(f.image, "../../.."), "shims"));
  fs.symlinkSync("/bin/sh", path.join(shims, "npm"));
  expect(runScript(f).code !== 0, "a foreign npm shim must be refused with a non-zero exit");
  expect(isSymlink(path.join(f.image, "bin/npm")), "a refused foreign shim must leave bin/npm in place");
});

test("a group-writable image that the user owns is repaired", () => {
  const f = makeFixture();
  fs.chmodSync(f.image, LOOSE_MODE);
  expect(runScript(f).code === 0, "a group-writable owned image must be repaired and retired with exit 0");
  expect(
    !writableByOthers(permissionsOf(f.image)),
    "the repaired image directory must have no group or other write bits",
  );
});

test("a foreign launcher is refused before anything changes", () => {
  const f = makeFixture();
  fs.unlinkSync(path.join(f.image, "bin/npm"));
  writeFile(path.join(f.image, "bin/npm"), "foreign", TIGHT_MODE);
  expect(runScript(f).code !== 0, "a foreign launcher must be refused with a non-zero exit");
  expect(isSymlink(path.join(f.image, "bin/npx")), "a refused foreign launcher must leave bin/npx in place");
});

test("a launcher link whose raw target differs only by a doubled or trailing slash is refused", () => {
  const f = makeFixture();
  const launcher = path.join(f.image, "bin/npm");
  for (const target of ["..//lib/node_modules/npm/bin/npm-cli.js", "../lib/node_modules/npm/bin/npm-cli.js/"]) {
    fs.rmSync(launcher, { force: true });
    fs.symlinkSync(target, launcher);
    const result = runScript(f);
    expect(result.code !== 0, `a launcher link with an equivalent spelling must be refused: ${target}`);
    expect(
      result.stderr.includes("unexpected launcher link"),
      `a refused launcher link must name the refusal: ${result.stderr}`,
    );
    expect(isSymlink(launcher), "a refused launcher link must stay in place");
    expect(
      fs.statSync(path.join(f.image, "lib/node_modules/npm")).isDirectory(),
      "a refused launcher link must keep the npm tree",
    );
  }
});

test("a listed regular-file launcher is retired only when its digest is on the allow list", () => {
  const f = makeFixture();
  const launcher = path.join(f.image, "bin/npm");
  fs.unlinkSync(launcher);
  writeFile(launcher, WRAPPER_BODY, TIGHT_MODE);
  expect(runScript(f).code !== 0, "the shipped allow-list must not hold this body");
  expect(fs.existsSync(launcher), "an unlisted launcher must stay in place after the refusal");
  const result = runScript(f, { options: { wrappers: new Set([digestOf(WRAPPER_BODY)]) } });
  expect(result.code === 0, `an allow-listed launcher must be retired with exit 0; the helper said: ${result.stderr}`);
  expect(!fs.existsSync(launcher), "the allow-listed launcher must be removed");
  expect(!isSymlink(path.join(f.image, "bin/npx")), "bin/npx must be removed with the allow-listed launcher");
  expect(!fs.existsSync(path.join(f.image, "lib/node_modules/npm")), "the npm tree must be removed");
  expect(fs.statSync(path.join(f.image, "bin/node")).isFile(), "bin/node must survive the allow-listed retirement");
});

test("a package manifest that is not a JSON object is refused without a stack trace", () => {
  const f = makeFixture();
  const manifest = path.join(f.image, "lib/node_modules/npm/package.json");
  for (const body of ["[]", '"npm"', "1", "null", "{"]) {
    writeFile(manifest, body);
    const result = runScript(f);
    expect(result.code !== 0, `a manifest that is not a JSON object must be refused: ${body}`);
    expect(result.stderr.startsWith("npm retirement refused: "), "a refused manifest must print the refusal prefix");
    expect(!result.stderr.includes("    at "), "a refused manifest must not print a stack trace");
    expect(isSymlink(path.join(f.image, "bin/npm")), "a refused manifest must leave bin/npm in place");
    expect(
      fs.existsSync(path.join(f.image, "lib/node_modules/npm")),
      "a refused manifest must leave the npm tree in place",
    );
  }
  writeFile(manifest, '{"name":"npm"}');
});

test("an image outside the configured mise data directory is refused", () => {
  const f = makeFixture();
  f.misedata = path.join(f.home, "other");
  expect(runScript(f).code !== 0, "an image outside MISE_DATA_DIR must be refused with a non-zero exit");
  expect(isSymlink(path.join(f.image, "bin/npx")), "a refused external image must leave bin/npx in place");
});

test("a data directory reached through a symlinked ancestor is accepted", () => {
  const f = makeFixture();
  const alias = path.join(f.home, "ancestor-alias");
  fs.symlinkSync(path.join(f.home, ".local"), alias, "dir");
  f.misedata = path.join(alias, "share/mise");
  expect(runScript(f).code === 0, "a data directory behind a symlinked ancestor must be accepted with exit 0");
  expect(!isSymlink(path.join(f.image, "bin/npm")), "the image behind a symlinked ancestor must lose bin/npm");
});

test("a custom MISE_DATA_DIR is accepted", () => {
  const f = makeFixture();
  const newData = path.join(f.home, "custom-data");
  fs.renameSync(path.join(f.home, ".local/share/mise"), newData);
  f.image = path.join(newData, "installs/node", VERSION);
  f.misedata = newData;
  const shims = directory(path.join(newData, "shims"));
  fs.symlinkSync(f.mise, path.join(shims, "npm"));
  expect(runScript(f).code === 0, "a custom MISE_DATA_DIR must be accepted with exit 0");
  expect(!isSymlink(path.join(shims, "npm")), "a stale npm shim under a custom MISE_DATA_DIR must be removed");
});

test("a foreign shim that a reshim step restores is kept and refused", () => {
  const f = makeFixture();
  const shims = directory(path.join(path.resolve(f.image, "../../.."), "shims"));
  writeMise(f.mise, `/bin/ln -s /bin/sh ${shims}/npm`);
  expect(runScript(f).code !== 0, "a foreign shim that reshim restores must be refused with a non-zero exit");
  // The link is read raw, so its target is the seven bytes of /bin/sh.
  expect(fs.readlinkSync(path.join(shims, "npm")) === "/bin/sh", "the restored foreign shim must keep its raw target");
  expect(
    fs.lstatSync(path.join(shims, "npm")).size === "/bin/sh".length,
    "the restored foreign shim must keep its raw size",
  );
  expect(fs.statSync(path.join(f.image, MARKER)).isDirectory(), "a refused retirement must keep its marker directory");
});

test("a data directory set by XDG_DATA_HOME is accepted", () => {
  const f = makeFixture();
  const xdg = directory(path.join(f.home, "xdg"));
  const newData = path.join(xdg, "mise");
  fs.renameSync(path.join(f.home, ".local/share/mise"), newData);
  f.image = path.join(newData, "installs/node", VERSION);
  f.xdg = xdg;
  expect(runScript(f).code === 0, "an XDG_DATA_HOME data directory must be accepted with exit 0");
  expect(!isSymlink(path.join(f.image, "bin/npm")), "the image under XDG_DATA_HOME must lose bin/npm");
});

test("a retirement whose reshim failed is retried", () => {
  const f = makeFixture();
  writeMise(f.mise, "exit 9");
  expect(runScript(f).code !== 0, "a failing reshim must make the run exit non-zero");
  expect(fs.statSync(path.join(f.image, MARKER)).isDirectory(), "a failed reshim must keep the marker directory");
  writeMise(f.mise);
  expect(runScript(f).code === 0, "the retry after a failed reshim must exit 0");
  expect(!fs.existsSync(path.join(f.image, MARKER)), "the retry must remove the marker directory");
});

test("a retirement that stopped with its npm tree in quarantine is recovered", () => {
  const f = makeFixture();
  const marker = path.join(f.image, MARKER);
  fs.mkdirSync(marker, { mode: PRIVATE_MODE });
  fs.renameSync(path.join(f.image, "lib/node_modules/npm"), path.join(marker, "npm"));
  fs.unlinkSync(path.join(marker, "npm/package.json"));
  expect(runScript(f).code === 0, "a retirement stopped in quarantine must recover with exit 0");
  expect(!fs.existsSync(marker), "the recovered retirement must remove the marker directory");
});

test("an owned directory refuses a group or other write bit, and anything that is not a directory", () => {
  const root = tempDir();
  const loose = path.join(root, "loose");
  fs.mkdirSync(loose);
  fs.chmodSync(loose, LOOSE_MODE);
  refusal(() => ownedDirectory(loose));
  const plain = path.join(root, "plain");
  writeFile(plain, "x", TIGHT_FILE_MODE);
  refusal(() => ownedDirectory(plain));
  const tight = path.join(root, "tight");
  fs.mkdirSync(tight);
  fs.chmodSync(tight, TIGHT_MODE);
  ownedDirectory(tight);
});

test("a repair refuses a target of the wrong type and a file with another hard link", () => {
  const root = tempDir();
  const file = path.join(root, "file");
  writeFile(file, "x", LOOSE_FILE_MODE);
  refusal(() => repairOwnedMode(file, { directory: true }));
  const dir = path.join(root, "dir");
  fs.mkdirSync(dir);
  fs.chmodSync(dir, LOOSE_MODE);
  refusal(() => repairOwnedMode(dir));
  fs.linkSync(file, path.join(root, "second-name"));
  refusal(() => repairOwnedMode(file));
  fs.unlinkSync(path.join(root, "second-name"));
  repairOwnedMode(file);
  expect(permissionsOf(file) === TIGHT_FILE_MODE, "a repaired file must lose its group write bit");
});

test("a repair refuses a target that changes before it is opened", () => {
  const root = tempDir();
  const file = path.join(root, "swapped");
  writeFile(file, "x", LOOSE_FILE_MODE);
  const changed = { dev: 0, ino: 0, mode: fs.constants.S_IFREG + LOOSE_FILE_MODE, uid: os.userInfo().uid };
  const fstat = mock.method(fs, "fstatSync", () => changed);
  try {
    refusal(() => repairOwnedMode(file));
  } finally {
    fstat.mock.restore();
  }
  expect(permissionsOf(file) === LOOSE_FILE_MODE, "a refused repair must not change the mode");
});

test("shims refuse a symlinked root and an unsafe mise executable", () => {
  const root = tempDir();
  const data = path.join(root, "data");
  fs.mkdirSync(data);
  fs.chmodSync(data, TIGHT_MODE);
  fs.symlinkSync(root, path.join(data, "shims"));
  refusal(() => inspectShims(data, "/bin/sh"));
  fs.unlinkSync(path.join(data, "shims"));
  directory(path.join(data, "shims"));
  const mise = path.join(root, "mise-tool");
  writeFile(mise, "x", LOOSE_MODE);
  refusal(() => inspectShims(data, mise));
});

test("the data directory is computed from its arguments and refuses a relative home or a parent reference", () => {
  const root = tempDir();
  directory(path.join(root, ".local/share"));
  directory(path.join(root, "xdg"));
  refusal(() => dataDirectory("relative-home", "", ""), "invalid mise data directory");
  refusal(() => dataDirectory(root, `${root}/a/../b`, ""), "invalid mise data directory");
  expect(
    dataDirectory(root, "", "") === path.join(root, ".local/share/mise"),
    "the default data directory is under HOME",
  );
  expect(
    dataDirectory(root, "", `${root}/xdg`) === path.join(root, "xdg/mise"),
    "XDG_DATA_HOME is used when MISE_DATA_DIR is empty",
  );
});

test("the retirement refuses when a shim survives the removal", () => {
  const f = makeFixture();
  const shim = path.join(f.home, "npm-shim");
  fs.symlinkSync(f.home, shim);
  const data = path.resolve(f.image, "../../..");
  refusal(() => retire(f.mise, data, f.image, [], { shimsOf: () => [shim] }), "mise shims remain");
});

test("the retirement state refuses a marker that is a link", () => {
  const f = makeFixture();
  const { package: pkg, marker, quarantine } = retirementPaths(f.image);
  fs.symlinkSync(f.home, marker);
  refusal(() => checkRetirementState(pkg, marker, quarantine), "unsafe marker");
});

test("the command refuses a missing mise argument, a relative one, and an unset HOME before anything is read", () => {
  const f = makeFixture();
  const short = runCli([process.execPath, SCRIPT, f.mise]);
  expect(short.exitCode === 1, "a command with too few arguments must exit 1");
  expect(
    short.stderr === "npm retirement refused: absolute mise executable required\n",
    `too few arguments must name the mise requirement: ${short.stderr}`,
  );
  const relative = runCli([process.execPath, SCRIPT, "mise", f.home, "", ""]);
  expect(
    relative.stderr === "npm retirement refused: absolute mise executable required\n",
    `a relative mise must be refused: ${relative.stderr}`,
  );
  const unset = runCli([process.execPath, SCRIPT, f.mise, "", "", ""]);
  expect(
    unset.stderr === "npm retirement refused: HOME is not set\n",
    `an empty HOME argument must be refused: ${unset.stderr}`,
  );
});

test("main is the retirement itself, and returns the success line", () => {
  const f = makeFixture();
  prepare(f);
  const previous = process.cwd();
  process.chdir(f.home);
  try {
    expect(main(argvOf(f)) === "bundled npm retired\n", "main must return the success line");
  } finally {
    process.chdir(previous);
  }
});

test("an unsafe Node binary and an unexpected Node version are refused through a run", () => {
  const f = makeFixture();
  const node = path.join(f.image, "bin/node");
  fs.chmodSync(node, LOOSE_MODE);
  expect(
    runScript(f).stderr.includes("npm retirement refused: unsafe Node binary"),
    "an unsafe node binary must be refused",
  );
  writeFile(node, "#!/bin/sh\necho v1.0.0\n", TIGHT_MODE);
  expect(
    runScript(f).stderr.includes("npm retirement refused: unexpected Node version"),
    "an unexpected version must be refused",
  );
});

test("a symlinked shims directory and a group-writable mise executable are refused through a run", () => {
  const f = makeFixture();
  const shims = path.join(path.resolve(f.image, "../../.."), "shims");
  directory(shims);
  fs.rmdirSync(shims);
  fs.symlinkSync(f.home, shims);
  expect(
    runScript(f).stderr.includes("npm retirement refused: unsafe shims directory"),
    "a symlinked shims directory must be refused",
  );
  fs.unlinkSync(shims);
  directory(shims);
  fs.chmodSync(f.mise, LOOSE_MODE);
  expect(
    runScript(f).stderr.includes("npm retirement refused: unsafe mise executable"),
    "an unsafe mise executable must be refused",
  );
});

test("an unsafe marker and an unsafe quarantine are refused through a run", () => {
  const f = makeFixture();
  const marker = path.join(f.image, MARKER);
  fs.symlinkSync(f.home, marker);
  expect(
    runScript(f).stderr.includes("npm retirement refused: unsafe marker"),
    "a marker that is a link must be refused",
  );
  fs.unlinkSync(marker);
  fs.mkdirSync(marker, { mode: PRIVATE_MODE });
  writeFile(path.join(marker, "stray"), "x");
  expect(
    runScript(f).stderr.includes("npm retirement refused: unexpected marker contents"),
    "stray marker entries must be refused",
  );
  fs.unlinkSync(path.join(marker, "stray"));
  fs.symlinkSync(f.home, path.join(marker, "npm"));
  expect(
    runScript(f).stderr.includes("npm retirement refused: unsafe quarantine"),
    "an unsafe quarantine must be refused",
  );
  fs.unlinkSync(path.join(marker, "npm"));
  directory(path.join(marker, "npm"));
  expect(
    runScript(f).stderr.includes("npm retirement refused: duplicate npm tree"),
    "a duplicate npm tree must be refused",
  );
});

test("an unsafe npm package and an unsafe manifest are refused through a run", () => {
  const f = makeFixture();
  const pkg = path.join(f.image, "lib/node_modules/npm");
  const stash = path.join(f.home, "stash");
  fs.renameSync(pkg, stash);
  fs.symlinkSync(stash, pkg);
  expect(
    runScript(f).stderr.includes("npm retirement refused: unsafe package"),
    "a package that is a link must be refused",
  );
  fs.unlinkSync(pkg);
  fs.renameSync(stash, pkg);
  fs.chmodSync(path.join(pkg, "package.json"), OPEN_FILE_MODE);
  expect(
    runScript(f).stderr.includes("npm retirement refused: unexpected npm package"),
    "an unsafe manifest must be refused",
  );
});

test("an allow-listed launcher's group write bit is repaired before it is collected", () => {
  const f = makeFixture();
  const launcher = path.join(f.image, "bin/npm");
  fs.unlinkSync(launcher);
  writeFile(launcher, WRAPPER_BODY, LOOSE_MODE);
  const collected = collectLaunchers(f.image, new Set([digestOf(WRAPPER_BODY)]));
  expect(collected.includes(launcher), "the allow-listed launcher must be collected");
  expect(permissionsOf(launcher) === TIGHT_MODE, "the launcher must lose its group write bit");
});

test("the command line prints the retirement and exits 0, and prints a refusal and exits 1", () => {
  const f = makeFixture();
  prepare(f);
  const ran = spawnSync(process.execPath, argvOf(f).slice(1), { cwd: f.home, encoding: "utf8" });
  expect(
    ran.status === 0 && ran.stdout === "bundled npm retired\n",
    `the command must retire and print the line: ${ran.stderr}`,
  );
  prepare(f, "[]");
  const refused = spawnSync(process.execPath, argvOf(f).slice(1), { cwd: f.home, encoding: "utf8" });
  expect(refused.status === 1, "a refused command must exit 1");
  expect(
    refused.stderr === "npm retirement refused: one active Node selection required\n",
    `the refusal must be printed: ${refused.stderr}`,
  );
});

test("an unreadable launcher directory is an error, not an absent launcher", () => {
  const f = makeFixture();
  const bin = path.join(f.image, "bin");
  fs.chmodSync(bin, NO_ACCESS_MODE);
  try {
    assert.throws(() => collectLaunchers(f.image), { code: "EACCES" });
  } finally {
    fs.chmodSync(bin, TIGHT_MODE);
  }
});

test("a platform without user ids refuses every ownership check", () => {
  const original = process.getuid;
  Reflect.deleteProperty(process, "getuid");
  try {
    refusal(() => ownedDirectory(tempDir()), "POSIX user ids are required");
  } finally {
    process.getuid = original;
  }
});

test("a repair clears a lone other-write bit and keeps the other bits", () => {
  const root = tempDir();
  const file = path.join(root, "other-writable");
  writeFile(file, "x", OTHER_WRITABLE_MODE);
  repairOwnedMode(file);
  expect(permissionsOf(file) === TIGHT_FILE_MODE, "the other-write bit must be cleared and the read bits kept");
});

test("a selection that mise reports as an object, not a list, is refused", () => {
  const f = makeFixture();
  const result = runScript(f, { selection: "{}" });
  expect(result.code === 1, "a selection that is not a list must refuse with exit 1");
  expect(
    result.stderr === "npm retirement refused: one active Node selection required\n",
    `the refusal must name the selection: ${result.stderr}`,
  );
});

test("inspectShims refuses a mise executable that cannot be run", () => {
  const root = tempDir();
  const data = path.join(root, "data");
  directory(path.join(data, "shims"));
  const mise = path.join(root, "mise");
  writeFile(mise, "x", TIGHT_FILE_MODE);
  refusal(() => inspectShims(data, mise), "unsafe mise executable");
});

test("an unreadable shim is an error, not an absent shim", () => {
  const root = tempDir();
  const data = path.join(root, "data");
  const shims = directory(path.join(data, "shims"));
  const mise = path.join(root, "mise");
  writeFile(mise, "x", TIGHT_MODE);
  fs.symlinkSync(mise, path.join(shims, "npm"));
  fs.chmodSync(shims, NO_ACCESS_MODE);
  try {
    assert.throws(() => inspectShims(data, mise), { code: "EACCES" });
  } finally {
    fs.chmodSync(shims, TIGHT_MODE);
  }
});

test("a failure without a system code is rethrown unchanged", () => {
  const f = makeFixture();
  const lstat = mock.method(fs, "lstatSync", () => {
    throw new Error("no code here");
  });
  try {
    assert.throws(() => collectLaunchers(f.image), /^Error: no code here$/u);
  } finally {
    lstat.mock.restore();
  }
});

test("a failure that is not an error is reported as its text, through the shim lookup option", () => {
  const f = makeFixture();
  /** @type {unknown} */
  const plain = "plain text";
  const result = runScript(f, {
    options: {
      shimsOf: () => {
        throw plain;
      },
    },
  });
  expect(result.code === 1, "a non-error failure must refuse with exit 1");
  expect(result.stderr === "npm retirement refused: plain text\n", `the text must be reported: ${result.stderr}`);
});

test("a HOME or XDG_DATA_HOME with a parent reference is refused, before the path is normalised", () => {
  const root = tempDir();
  directory(path.join(root, ".local/share"));
  directory(path.join(root, "xdg"));
  refusal(() => dataDirectory(`${root}/a/../b`, "", ""), "invalid mise data directory");
  refusal(() => dataDirectory(root, "", `${root}/x/../xdg`), "invalid mise data directory");
  const f = makeFixture();
  directory(path.join(f.home, "a"));
  const result = runCli([process.execPath, SCRIPT, f.mise, `${f.home}/a/../${path.basename(f.home)}`, "", ""]);
  expect(result.exitCode === 1, "a HOME with a parent reference must refuse with exit 1");
  expect(
    result.stderr === "npm retirement refused: invalid mise data directory\n",
    `the refusal must name the data directory: ${result.stderr}`,
  );
});

test("a removal that leaves a link's target in place is verified before the npm tree is removed", () => {
  const f = makeFixture();
  const removal = mock.method(fs, "rmSync", () => {
    // The removal does nothing, so the probe tree stays in place.
  });
  try {
    const result = runScript(f);
    expect(result.code === 1, "a removal that does not remove the tree must be refused");
    expect(
      result.stderr === "npm retirement refused: safe removal unavailable\n",
      `the refusal must name the removal: ${result.stderr}`,
    );
  } finally {
    removal.mock.restore();
  }
  expect(
    fs.statSync(path.join(f.image, "lib/node_modules/npm")).isDirectory(),
    "a refused removal must keep the npm tree",
  );
});

test("a symlink inside the npm tree is removed as a link, and its target survives", () => {
  const f = makeFixture();
  const outside = path.join(f.home, "outside.txt");
  writeFile(outside, "keep me");
  fs.symlinkSync(outside, path.join(f.image, "lib/node_modules/npm/linked.txt"));
  expect(runScript(f).code === 0, "a run over a tree with a link must succeed");
  expect(fs.readFileSync(outside, "utf8") === "keep me", "the target of a link in the npm tree must survive");
});

test("a launcher that is not a regular file is refused without being read", () => {
  const f = makeFixture();
  const launcher = path.join(f.image, "bin/npm");
  fs.unlinkSync(launcher);
  const mkfifo = spawnSync("/usr/bin/mkfifo", [launcher], { encoding: "utf8" });
  expect(mkfifo.status === 0, `the fixture needs a FIFO: ${mkfifo.stderr}`);
  const importUrl = pathToFileURL(SCRIPT).href;
  const code = `import { collectLaunchers } from "${
    importUrl
  }"; try { collectLaunchers(process.argv[1]); console.log("no refusal"); } catch (error) { console.log(error.name + ": " + error.message); }`;
  const probe = spawnSync(process.execPath, ["--input-type=module", "-e", code, f.image], {
    encoding: "utf8",
    timeout: TIMEOUT_LIMIT_MS,
  });
  expect(probe.signal === null, `reading the FIFO must not block: ${probe.signal}`);
  expect(
    probe.stdout === "RefusalError: unexpected launcher\n",
    `a FIFO launcher must be refused by name: ${probe.stdout}${probe.stderr}`,
  );
});

test("a reshim that ignores SIGTERM is killed at its timeout, and the retirement refuses", () => {
  const f = makeFixture();
  writeMise(f.mise, "trap '' TERM; exec /bin/sleep 30");
  const started = Date.now();
  /** @type {unknown} */
  let thrown = null;
  try {
    retire(f.mise, path.resolve(f.image, "../../.."), f.image, [], { reshimTimeoutMs: 300 });
  } catch (error) {
    thrown = error;
  }
  expect(
    thrown instanceof Error && "code" in thrown && thrown.code === "ETIMEDOUT",
    "the reshim must time out with ETIMEDOUT",
  );
  expect(Date.now() - started < TIMEOUT_LIMIT_MS, "the reshim must be killed at its timeout, not waited on");
});
