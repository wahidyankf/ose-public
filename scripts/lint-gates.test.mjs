import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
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

test("lint-shell passes a script whose only findings are below the warning threshold", () => {
  withWorkspace({ "tools/info.sh": shellInfoOnly }, (root) => {
    assert.equal(run(lintShell, root, ["tools/info.sh"]).status, 0);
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
