import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import nodePath from "node:path";
import test from "node:test";
import { load as loadYaml } from "js-yaml";

// The Go gates of the pull-request surface run through the Nx targets of the Go app, and every target that reads the
// files build:assets generates depends on build:assets. A clean checkout has none of those generated files, so a gate
// that runs a raw Go tool there fails with a typecheck error that a warm local tree hides.

const root = nodePath.resolve(import.meta.dirname, "..");
const appDir = "apps/ayokoding-www";
const generatedDirs = new Set(["internal/adapters/out/shareddata/data", "internal/adapters/in/web/assets/dist"]);

/**
 * @param {string} relative
 * @returns {string} The file text, read from the repository root.
 */
function read(relative) {
  return readFileSync(nodePath.join(root, relative), "utf8");
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>} Whether the value is a plain JSON object.
 */
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {value is unknown[]} Whether the value is a JSON array.
 */
function isList(value) {
  return Array.isArray(value);
}

/**
 * @param {unknown} value
 * @param {string} label
 * @returns {Record<string, unknown>} The value, once it is known to be a JSON object.
 */
function requireRecord(value, label) {
  if (!isRecord(value)) {
    throw new TypeError(`${label} is not a JSON object`);
  }
  return value;
}

/**
 * @param {unknown} value
 * @param {string} label
 * @returns {string} The value, once it is known to be a string.
 */
function requireString(value, label) {
  if (typeof value !== "string") {
    throw new TypeError(`${label} is not a string`);
  }
  return value;
}

/**
 * @param {unknown} value
 * @param {string} label
 * @returns {unknown[]} The value, once it is known to be a JSON array.
 */
function requireList(value, label) {
  if (!isList(value)) {
    throw new TypeError(`${label} is not a JSON array`);
  }
  return value;
}

/**
 * @param {string} relative
 * @returns {Record<string, unknown>} The parsed JSON object of a repository file.
 */
function readJsonObject(relative) {
  return requireRecord(JSON.parse(read(relative)), relative);
}

const config = loadYaml(read("repo-config.yml"));
const targets = requireRecord(readJsonObject(`${appDir}/project.json`).targets, "project targets");

/**
 * @param {unknown} node
 * @param {Record<string, unknown>[]} found
 * @returns {Record<string, unknown>[]} The check gates that run on the pull-request surface.
 */
function pullRequestChecks(node, found = []) {
  if (isList(node)) {
    for (const child of node) {
      pullRequestChecks(child, found);
    }
  } else if (isRecord(node)) {
    const runOn = node["run-on"];
    if (node.type === "check" && typeof node.id === "string" && isRecord(runOn) && "pull-request" in runOn) {
      found.push(node);
    }
    for (const child of Object.values(node)) {
      pullRequestChecks(child, found);
    }
  }
  return found;
}

/**
 * @param {Record<string, unknown>} gate
 * @returns {string} The command the gate runs, as one line.
 */
function commandLine(gate) {
  const command = requireRecord(gate.command, "gate command");
  const literals = requireList(command.args, "gate arguments").map((arg) =>
    requireString(requireRecord(arg, "gate argument").literal, "gate literal"),
  );
  return [requireString(command.executable, "gate executable"), ...literals].join(" ");
}

/**
 * @param {Record<string, unknown>} target
 * @returns {string[]} The names of the targets that this target depends on.
 */
function dependencies(target) {
  const entries = target.dependsOn === undefined ? [] : requireList(target.dependsOn, "dependsOn");
  return entries.map((entry) => {
    if (typeof entry === "string") {
      return entry;
    }
    return requireString(requireRecord(entry, "dependsOn entry").target, "dependsOn target");
  });
}

const goGates = pullRequestChecks(config).filter((gate) => typeof gate.id === "string" && gate.id.startsWith("go-"));

test("the Go gates of the pull-request surface are declared and run through Nx targets of the Go app", () => {
  const ids = new Set(goGates.map((gate) => String(gate.id)));
  assert.ok(ids.has("go-vulncheck"), "repo-config.yml declares go-vulncheck on the pull-request surface");
  assert.ok(ids.has("go-gosec"), "repo-config.yml declares go-gosec on the pull-request surface");
  for (const gate of goGates) {
    const line = commandLine(gate);
    const match = /^pnpm exec nx run ayokoding-www:(?<target>[\w:-]+)$/u.exec(line);
    assert.ok(match, `${String(gate.id)} must run an ayokoding-www Nx target, not a raw Go tool: ${line}`);
    const name = match.groups?.target ?? "";
    assert.ok(name in targets, `${String(gate.id)} runs ${name}, which project.json does not declare`);
    const target = requireRecord(targets[name], name);
    assert.ok(dependencies(target).includes("build:assets"), `${name} must depend on build:assets`);
  }
});

test("build:assets lists each generated directory as an output and the repository ignores it", () => {
  const { outputs } = requireRecord(targets["build:assets"], "build:assets target");
  const outputSet = new Set(requireList(outputs, "build:assets outputs"));
  const ignored = new Set(read(`${appDir}/.gitignore`).split("\n"));
  for (const dir of generatedDirs) {
    assert.ok(outputSet.has(`{projectRoot}/${dir}`), `build:assets must output ${dir}, so a cache hit restores it`);
    assert.ok(ignored.has(`${dir}/`), `${dir} is generated, so the app .gitignore must list it`);
  }
});

test("the lint target depends on build:assets, because golangci-lint typechecks the embed directives", () => {
  assert.ok(dependencies(requireRecord(targets.lint, "lint target")).includes("build:assets"));
});
