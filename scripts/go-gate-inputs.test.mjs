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
const generatedDirs = ["internal/adapters/out/shareddata/data", "internal/adapters/in/web/assets/dist"];

/**
 * @param {string} relative
 * @returns {string} The file text, read from the repository root.
 */
function read(relative) {
  return readFileSync(nodePath.join(root, relative), "utf8");
}

const config = loadYaml(read("repo-config.yml"));
const targets = JSON.parse(read(`${appDir}/project.json`)).targets;

/**
 * @param {unknown} node
 * @param {Record<string, any>[]} found
 * @returns {Record<string, any>[]} The check gates that run on the pull-request surface.
 */
function pullRequestChecks(node, found = []) {
  if (Array.isArray(node)) {
    for (const child of node) {
      pullRequestChecks(child, found);
    }
  } else if (node !== null && typeof node === "object") {
    const runOn = node["run-on"];
    if (node.type === "check" && typeof node.id === "string" && runOn && "pull-request" in runOn) {
      found.push(node);
    }
    for (const child of Object.values(node)) {
      pullRequestChecks(child, found);
    }
  }
  return found;
}

/**
 * @param {Record<string, any>} gate
 * @returns {string} The command the gate runs, as one line.
 */
function commandLine(gate) {
  return [
    gate.command.executable,
    ...gate.command.args.map((/** @type {{ literal: string }} */ arg) => arg.literal),
  ].join(" ");
}

/**
 * @param {Record<string, any>} target
 * @returns {string[]} The names of the targets that this target depends on.
 */
function dependencies(target) {
  return (target.dependsOn ?? []).map((/** @type {string | { target: string }} */ dependency) =>
    typeof dependency === "string" ? dependency : dependency.target,
  );
}

const goGates = pullRequestChecks(config).filter((gate) => String(gate.id).startsWith("go-"));

test("the Go gates of the pull-request surface are declared and run through Nx targets of the Go app", () => {
  const ids = goGates.map((gate) => gate.id);
  assert.ok(ids.includes("go-vulncheck"), "repo-config.yml declares go-vulncheck on the pull-request surface");
  assert.ok(ids.includes("go-gosec"), "repo-config.yml declares go-gosec on the pull-request surface");
  for (const gate of goGates) {
    const line = commandLine(gate);
    const match = /^pnpm exec nx run ayokoding-www:(?<target>[\w:-]+)$/u.exec(line);
    assert.ok(match, `${gate.id} must run an ayokoding-www Nx target, not a raw Go tool: ${line}`);
    const name = match.groups?.target ?? "";
    assert.ok(targets[name], `${gate.id} runs ${name}, which project.json does not declare`);
    assert.ok(dependencies(targets[name]).includes("build:assets"), `${name} must depend on build:assets`);
  }
});

test("build:assets lists each generated directory as an output and the repository ignores it", () => {
  const outputs = targets["build:assets"].outputs;
  const ignored = read(`${appDir}/.gitignore`).split("\n");
  for (const dir of generatedDirs) {
    assert.ok(outputs.includes(`{projectRoot}/${dir}`), `build:assets must output ${dir}, so a cache hit restores it`);
    assert.ok(ignored.includes(`${dir}/`), `${dir} is generated, so the app .gitignore must list it`);
  }
});

test("the lint target depends on build:assets, because golangci-lint typechecks the embed directives", () => {
  assert.ok(dependencies(targets.lint).includes("build:assets"));
});
