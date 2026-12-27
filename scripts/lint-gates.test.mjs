import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
import { load as loadYaml } from "js-yaml";
import test from "node:test";

// The three lint gates receive every staged or changed path from Rhino and must pick out their own
// file type. A selector that misses a file is a gate that passes without looking, so each case below
// proves both directions: a finding at the warning threshold fails, and an unselected or clean path
// passes.
const lintShell = nodePath.resolve(import.meta.dirname, "lint-shell");
const lintDockerfiles = nodePath.resolve(import.meta.dirname, "lint-dockerfiles");
const lintWorkflows = nodePath.resolve(import.meta.dirname, "lint-workflows");

// The shellcheck rule SC2034 (unused variable) is warning-level; SC2086 (unquoted expansion) is info-level.
const shellWarning = "#!/usr/bin/env bash\nunused=1\n";
const shellInfoOnly = "#!/usr/bin/env bash\nset -euo pipefail\necho $1\n";
// The hadolint rule DL3025 (shell-form CMD) is warning-level.
const dockerWarning = "FROM alpine:3.20\nCMD node server.js\n";
const dockerClean = 'FROM alpine:3.20\nCMD ["true"]\n';
const workflowClean = [
  "name: clean",
  "on: push",
  "jobs:",
  "  build:",
  "    runs-on: ubuntu-latest",
  "    steps:",
  "      - run: echo ok",
  "",
].join("\n");
// An undefined job in `needs` is an actionlint error.
const workflowBroken = [
  "name: broken",
  "on: push",
  "jobs:",
  "  build:",
  "    runs-on: ubuntu-latest",
  "    needs: [missing]",
  "    steps:",
  "      - run: echo ok",
  "",
].join("\n");

/**
 * @param {Record<string, string>} files
 * @returns {string}
 */
function workspace(files) {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-lint-gates-"));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(nodePath.dirname(nodePath.join(root, path)), { recursive: true });
    writeFileSync(nodePath.join(root, path), content);
  }
  return root;
}

/**
 * @param {string} script
 * @param {string} root
 * @param {readonly string[]} paths
 * @returns {import("node:child_process").SpawnSyncReturns<string>}
 */
function run(script, root, paths) {
  return spawnSync(script, paths, { cwd: root, encoding: "utf8" });
}

/**
 * @param {Record<string, string>} files
 * @param {(root: string) => void} body
 */
function withWorkspace(files, body) {
  const root = workspace(files);
  try {
    body(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("lint-shell fails on a warning-level finding in a selected *.sh path", () => {
  withWorkspace({ "tools/bad.sh": shellWarning }, (root) => {
    const result = run(lintShell, root, ["tools/bad.sh"]);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /SC2034/u);
  });
});

test("lint-shell fails a script whose only findings are below the warning threshold", () => {
  withWorkspace({ "tools/info.sh": shellInfoOnly }, (root) => {
    const result = run(lintShell, root, ["tools/info.sh"]);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /SC2086/u);
  });
});

test("lint-shell selects an extensionless file by its shell shebang", () => {
  withWorkspace({ "bin/wrapper": shellWarning.replace("bash", "sh") }, (root) => {
    assert.equal(run(lintShell, root, ["bin/wrapper"]).status, 1);
  });
});

test("lint-shell ignores non-shell, extensionless non-shell, and deleted paths", () => {
  withWorkspace(
    {
      "docs/notes.md": shellWarning,
      "conf/Caddyfile": "example.com {\n  reverse_proxy 127.0.0.1:8000\n}\n",
      "bin/tool": "#!/usr/bin/env python3\nunused = 1\n",
    },
    (root) => {
      const result = run(lintShell, root, ["docs/notes.md", "conf/Caddyfile", "bin/tool", "tools/deleted.sh"]);
      assert.equal(result.status, 0, result.stdout + result.stderr);
    },
  );
});

test("lint-dockerfiles fails on a warning-level finding in every Dockerfile name form", () => {
  for (const path of ["app/Dockerfile", "infra/Dockerfile.be.dev", "infra/api.Dockerfile"]) {
    withWorkspace({ [path]: dockerWarning }, (root) => {
      const result = run(lintDockerfiles, root, [path]);
      assert.equal(result.status, 1, path);
      assert.match(result.stdout, /DL3025/u, path);
    });
  }
});

test("lint-dockerfiles passes a clean Dockerfile and ignores unselected and deleted paths", () => {
  withWorkspace(
    { "app/Dockerfile": dockerClean, "app/Dockerfile.dockerignore": "node_modules\n", "app/run.sh": dockerWarning },
    (root) => {
      const result = run(lintDockerfiles, root, [
        "app/Dockerfile",
        "app/Dockerfile.dockerignore",
        "app/run.sh",
        "app/deleted/Dockerfile",
      ]);
      assert.equal(result.status, 0, result.stdout + result.stderr);
    },
  );
});

test("lint-workflows lints every workflow when any workflow path changes", () => {
  withWorkspace(
    { ".github/workflows/clean.yml": workflowClean, ".github/workflows/broken.yml": workflowBroken },
    (root) => {
      // Only the clean file changed, yet a caller can break against an unchanged file, so the whole
      // workflow set is linted.
      const result = run(lintWorkflows, root, [".github/workflows/clean.yml"]);
      assert.equal(result.status, 1);
      assert.match(result.stdout, /broken\.yml/u);
    },
  );
});

test("lint-workflows is triggered by a local composite action change", () => {
  withWorkspace(
    { ".github/workflows/broken.yml": workflowBroken, ".github/actions/setup-x/action.yml": "name: x\n" },
    (root) => {
      assert.equal(run(lintWorkflows, root, [".github/actions/setup-x/action.yml"]).status, 1);
    },
  );
});

test("lint-workflows passes a clean workflow set and skips a change set without workflow paths", () => {
  withWorkspace({ ".github/workflows/clean.yml": workflowClean }, (root) => {
    assert.equal(run(lintWorkflows, root, [".github/workflows/clean.yml"]).status, 0);
  });
  withWorkspace({ ".github/workflows/broken.yml": workflowBroken, "README.md": "# r\n" }, (root) => {
    assert.equal(run(lintWorkflows, root, ["README.md"]).status, 0);
  });
});

// A gate whose binary is missing fails rather than skips. The pull-request surface runs in CI's
// repository-policy job, so that job has to install the pinned tools before it runs the surface,
// and each tool has to stay declared under `toolchains` so doctor reports it locally.
test("CI installs, and the registry declares, every lint gate binary before the pull-request surface", () => {
  const workflow = readFileSync(".github/workflows/pr-quality-gate.yml", "utf8");
  const action = readFileSync(".github/actions/setup-lint-tools/action.yml", "utf8");
  const config = readFileSync("repo-config.yml", "utf8");

  const job = [];
  let current = null;
  for (const line of workflow.split("\n")) {
    const header = /^ {2}(?<job>[a-z][a-z0-9-]*):\s*$/u.exec(line)?.groups?.job;
    if (header !== undefined) {
      current = header;
    }
    if (current === "repository-policy") {
      job.push(line);
    }
  }
  const setup = job.findIndex((line) => /uses:\s*\.\/\.github\/actions\/setup-lint-tools\s*$/u.test(line));
  const surface = job.findIndex((line) => line.includes("gate run --surface pull-request"));
  assert.notEqual(setup, -1, "the repository-policy job never uses setup-lint-tools");
  assert.ok(surface > setup, "setup-lint-tools must run before the pull-request surface");

  for (const binary of ["shellcheck", "hadolint", "actionlint"]) {
    assert.match(
      action,
      new RegExp(String.raw`install -m 0755 \S+ "\$bin/${binary}"`, "u"),
      `setup-lint-tools never installs ${binary}`,
    );
    assert.match(
      config,
      new RegExp(String.raw`- \{ id: ${binary}, executable: ${binary}, probe: \[--version\], required: true \}`, "u"),
      `repo-config.yml toolchains does not declare ${binary}`,
    );
    assert.match(
      config,
      new RegExp(String.raw`- id: ${binary}\n\s+type: check`, "u"),
      `repo-config.yml declares no ${binary} gate`,
    );
  }
});

// The format gate has no standalone check per binary: scripts/format-staged invokes ruff and
// tofu directly, and a missing binary fails rather than skips. So setup-lint-tools has to
// install those format binaries too, and each has to stay declared under `toolchains`.
test("CI installs every setup-lint-tools-owned format binary before the pull-request surface", () => {
  const action = readFileSync(".github/actions/setup-lint-tools/action.yml", "utf8");
  const config = readFileSync("repo-config.yml", "utf8");

  for (const binary of ["ruff", "tofu"]) {
    assert.match(
      action,
      new RegExp(String.raw`install -m 0755 \S+ "\$bin/${binary}"`, "u"),
      `setup-lint-tools never installs ${binary}`,
    );
    assert.match(
      config,
      new RegExp(String.raw`- \{ id: ${binary}, executable: ${binary}, probe: \[--version\], required: true \}`, "u"),
      `repo-config.yml toolchains does not declare ${binary}`,
    );
  }
});

// The pull-request surface hands a gate every changed path, deleted ones included, unless the gate declares
// `regular-files`. format-staged, md-mermaid, shellcheck and hadolint act only on existing files, and a rename-heavy
// change set can push the full list past the argument limit, so they take regular-files at no cost. actionlint is
// triggered by workflow paths and takes regular-files as a decision: its cost is the deletion-only gap, where a change
// that only deletes a workflow or local composite action no longer triggers it. repo-config.yml records that gap.
/**
 * @param {string} config
 * @param {string} id
 * @returns {string}
 */
function gateEntry(config, id) {
  const lines = config.split("\n");
  const start = lines.indexOf(`    - id: ${id}`);
  assert.notEqual(start, -1, `repo-config.yml declares no ${id} gate`);
  const header = lines[start];
  assert.ok(header !== undefined);
  const gate = [header];
  for (const line of lines.slice(start + 1)) {
    if (/^ {4}- id: |^\S/u.test(line)) {
      break;
    }
    gate.push(line);
  }
  return gate.join("\n");
}

test("pull-request gates declare regular-files inputs, with the actionlint deletion-only gap recorded", () => {
  const config = readFileSync("repo-config.yml", "utf8");
  for (const id of ["format-staged", "md-mermaid", "shellcheck", "hadolint", "actionlint"]) {
    assert.match(
      gateEntry(config, id),
      /^ {8}staged:\n {10}kind: regular-files$/mu,
      `${id} does not take regular-files`,
    );
  }
  assert.ok(
    config.includes("Known gap: regular-files drops deleted paths"),
    "repo-config.yml no longer records the actionlint regular-files deletion-only gap",
  );
});

// The pull-request registry runs in two places. The repository-policy job replays every entry in one list, and two
// entries own a job of their own. The list must name each other entry exactly once, and the aggregate quality-gate job
// must need every other job of the workflow, so no check is dropped, run twice, or left unneeded. Its check name must be
// exactly quality-gate, the name the ruleset requires.
/**
 * @param {unknown} node
 * @returns {node is Record<string, unknown>}
 */
const isRecord = (node) => typeof node === "object" && node !== null && !Array.isArray(node);
/**
 * Orders two names by their locale collation, for comparing two lists of ids.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
const byName = (a, b) => a.localeCompare(b);
test("the pull-request registry runs once across repository-policy and its own jobs, and quality-gate needs every job", () => {
  /** @type {string[]} */
  const surface = [];
  /** @param {unknown} node */
  const visit = (node) => {
    if (Array.isArray(node)) {
      for (const child of node) {
        visit(child);
      }
    } else if (isRecord(node)) {
      const runOn = node["run-on"];
      if (typeof node.id === "string" && isRecord(runOn) && "pull-request" in runOn) {
        surface.push(node.id);
      }
      for (const child of Object.values(node)) {
        visit(child);
      }
    }
  };
  const registry = loadYaml(readFileSync("repo-config.yml", "utf8"));
  visit(isRecord(registry) && isRecord(registry.gates) ? registry.gates.entries : undefined);
  // Behaviour-coverage's job also runs exemption-proof, which checks the exemption alternative-proofs over every spec.
  const owned = ["behaviour-coverage", "env-validate", "exemption-proof"];
  const workflow = readFileSync(".github/workflows/pr-quality-gate.yml", "utf8");

  const listed =
    /GATE_ENTRIES: >-\n(?<entries>(?:[ ]{12}\S.*\n)+)/u.exec(workflow)?.groups?.entries?.trim().split(/\s+/u) ?? [];
  assert.equal(new Set(listed).size, listed.length, "the repository-policy list names an entry twice");
  assert.deepEqual(
    [...listed].toSorted(byName),
    surface.filter((id) => !owned.includes(id)).toSorted(byName),
    "the repository-policy list must name every pull-request entry except the entries that own a job",
  );
  for (const id of owned) {
    assert.ok(surface.includes(id), `${id} is not a pull-request entry`);
  }
  assert.match(workflow, /--entry behaviour-coverage/u);
  assert.match(workflow, /--entry exemption-proof/u);
  assert.match(workflow, /uses: \.\/\.github\/workflows\/validate-env\.yml/u);

  const jobs = [...workflow.matchAll(/^ {2}(?<job>[a-z][a-z0-9-]*):\s*$/gmu)].map((match) => match.groups?.job ?? "");
  // The quality-gate job is the last job of the file, so its section runs to the end.
  const aggregate = workflow.slice(workflow.indexOf("\n  quality-gate:\n"));
  assert.match(aggregate, /^ {4}name: quality-gate$/mu, "the aggregate job must be named exactly quality-gate");
  const needs =
    /^ {4}needs:\n {6}\[\n(?<list>[\s\S]*?)\n {6}\]/mu
      .exec(aggregate)
      ?.groups?.list?.split(/[\s,]+/u)
      .filter(Boolean) ?? [];
  assert.deepEqual(
    [...needs].toSorted(byName),
    jobs.filter((job) => job !== "quality-gate").toSorted(byName),
    "quality-gate must need every other job of the workflow, and no other",
  );
});

// The Hex dependency fetch must run before the lifecycle surface. The mix-hex-audit, mix-deps-audit and sobelow gates
// read the locked dependencies, and a fresh runner has none until the fetch step has run.
test("the repository-policy job fetches the locked Hex dependencies before the lifecycle surface reads them", () => {
  const workflow = readFileSync(".github/workflows/pr-quality-gate.yml", "utf8");
  const job = [];
  let current = null;
  for (const line of workflow.split("\n")) {
    const header = /^ {2}(?<job>[a-z][a-z0-9-]*):\s*$/u.exec(line)?.groups?.job;
    if (header !== undefined) {
      current = header;
    }
    if (current === "repository-policy") {
      job.push(line);
    }
  }
  const fetch = job.findIndex((line) => line.includes("name: Fetch the locked Hex dependencies"));
  const surface = job.findIndex((line) => line.includes("name: Verify the declared lifecycle surface"));
  assert.notEqual(fetch, -1, "the repository-policy job never fetches the locked Hex dependencies");
  assert.notEqual(surface, -1, "the repository-policy job no longer verifies the lifecycle surface");
  assert.ok(fetch < surface, "the Hex dependency fetch must run before the lifecycle surface that audits them");
});
