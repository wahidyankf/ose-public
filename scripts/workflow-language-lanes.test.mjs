// A language lane in the PR quality gate must run its own language and nothing else, and the
// repository-policy job must carry a toolchain for every language whose files the staged formatter
// touches. Both invariants broke silently once before, when a lane ran another language's targets
// without its toolchain and the policy job could not run the pinned formatter.
// The same workflow must also run on pull requests only: a push trigger on `main` would repeat the
// run of the tree that the protected, up-to-date pull request already tested.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const WORKFLOW = ".github/workflows/pr-quality-gate.yml";
const POLICY_JOB = "repository-policy";

// Language tags the repository actually declares, read from the projects rather than from the
// workflow: a lane that forgets a brand-new language is exactly what this file exists to catch.
function declaredLanguageTags() {
  const output = execFileSync(
    "git",
    ["grep", "-h", "-o", "-E", '"lang:[a-z]+"', "--", "apps/**/project.json", "libs/**/project.json"],
    { encoding: "utf8" },
  );
  return new Set(
    output
      .split("\n")
      .filter(Boolean)
      .map((line) => line.replaceAll('"', "")),
  );
}

// One entry per job that runs `nx affected`, with the exclude lists it passes.
function lanes(workflow) {
  const found = new Map();
  let job = null;
  for (const line of workflow.split("\n")) {
    const header = /^ {2}([a-z][a-z0-9-]*):\s*$/.exec(line);
    if (header) job = header[1];
    const exclude = /--exclude='([^']*)'/.exec(line);
    if (job && exclude) {
      if (!found.has(job)) found.set(job, []);
      found.get(job).push(new Set(exclude[1].split(",").filter(Boolean)));
    }
  }
  return found;
}

function setupActions(workflow, jobName) {
  const actions = new Set();
  let job = null;
  for (const line of workflow.split("\n")) {
    const header = /^ {2}([a-z][a-z0-9-]*):\s*$/.exec(line);
    if (header) job = header[1];
    const uses = /uses:\s*\.\/\.github\/actions\/setup-([a-z]+)\s*$/.exec(line);
    if (job === jobName && uses) actions.add(uses[1]);
  }
  return actions;
}

test("every language lane excludes every language but its own", () => {
  const workflow = readFileSync(WORKFLOW, "utf8");
  const declared = declaredLanguageTags();
  assert.ok(declared.size > 1, "expected the repository to declare more than one language tag");

  for (const [job, excludeLists] of lanes(workflow)) {
    const own = `lang:${job === "typescript" ? "ts" : job}`;
    if (!declared.has(own)) continue; // a lane for a language no project declares yet

    for (const excluded of excludeLists) {
      const missing = [...declared].filter((tag) => tag !== own && !excluded.has(`tag:${tag}`));
      assert.deepEqual(
        missing,
        [],
        `${WORKFLOW}: the ${job} lane does not exclude ${missing.join(", ")}, so it would run those ` +
          "projects without their toolchain",
      );
      assert.ok(
        !excluded.has(`tag:${own}`),
        `${WORKFLOW}: the ${job} lane excludes its own ${own}, so it would run nothing`,
      );
    }
  }
});

test("the repository policy job sets up every language the staged formatter formats", () => {
  const workflow = readFileSync(WORKFLOW, "utf8");
  const formatter = readFileSync("scripts/format-staged", "utf8");
  const present = setupActions(workflow, POLICY_JOB);

  // Only languages that have a composite action to begin with can be required here.
  const available = new Set(
    execFileSync("git", ["ls-files", "--", ".github/actions"], { encoding: "utf8" })
      .split("\n")
      .map((path) => /^\.github\/actions\/setup-([a-z]+)\//.exec(path)?.[1])
      .filter(Boolean),
  );

  for (const tag of declaredLanguageTags()) {
    const language = tag.slice("lang:".length);
    if (!available.has(language)) continue;
    // The formatter names the language only when it has a formatter for its files.
    if (!formatter.includes(`${language}_paths`)) continue;
    assert.ok(
      present.has(language),
      `${WORKFLOW}: the ${POLICY_JOB} job has no setup-${language} step, so the pull-request surface ` +
        `cannot run the ${language} formatter that scripts/format-staged invokes`,
    );
  }
});

// A composite action is not always enough. prettier is installed into node_modules rather than
// onto PATH, so the policy job has to prepend its bin directory before it runs the pull-request
// surface. ruff needs no entry here: it resolves from the required toolchain on PATH, so it is not
// a project-local install.
const PROJECT_LOCAL_FORMATTERS = [{ binary: "prettier", bin: "node_modules/.bin" }];

test("the repository policy job puts every project-local formatter on PATH", () => {
  const workflow = readFileSync(WORKFLOW, "utf8");
  const formatter = readFileSync("scripts/format-staged", "utf8");

  let job = null;
  const jobLines = [];
  for (const line of workflow.split("\n")) {
    const header = /^ {2}([a-z][a-z0-9-]*):\s*$/.exec(line);
    if (header) job = header[1];
    if (job === POLICY_JOB) jobLines.push(line);
  }
  assert.ok(jobLines.length > 0, `${WORKFLOW}: no ${POLICY_JOB} job`);
  const jobText = jobLines.join("\n");

  for (const { binary, bin } of PROJECT_LOCAL_FORMATTERS) {
    // Only demand the PATH entry while the formatter still calls the binary bare.
    const callsBare = new RegExp(`(^|[^\\w/-])${binary} `, "m").test(formatter);
    if (!callsBare) continue;
    assert.ok(
      jobText.includes(bin),
      `${WORKFLOW}: the ${POLICY_JOB} job never puts ${bin} on PATH, so the pull-request surface ` +
        `cannot run the bare \`${binary}\` that scripts/format-staged invokes`,
    );
  }
});

// The gate used to run on `push` to `main` as well as on pull requests. `main` is protected: a pull
// request merges only when it is up to date with `main` and its gate is green, so the pull-request
// run already tested the tree that lands and the push run repeated it. With one event left, a step
// that still branches on a push, or reads the push-only `github.event.before`, is dead code.
test("the quality gate triggers on pull requests only and never branches on a push", () => {
  const live = readFileSync(WORKFLOW, "utf8")
    .split("\n")
    .filter((line) => !/^\s*#/.test(line));
  const problems = [];

  // The `on:` block runs from its key to the next top-level key.
  const start = live.indexOf("on:");
  assert.notEqual(start, -1, `${WORKFLOW}: the workflow has no block-style \`on:\` key`);
  const block = [];
  for (const line of live.slice(start + 1)) {
    if (/^\S/.test(line)) break;
    block.push(line);
  }

  const events = block.map((line) => /^ {2}([a-z_]+):/.exec(line)?.[1]).filter(Boolean);
  if (events.join(",") !== "pull_request") {
    problems.push(`on: triggers [${events.join(", ")}], expected only [pull_request]`);
  }
  const types = block.map((line) => /^ {4}types:\s*\[([^\]]*)\]\s*$/.exec(line)?.[1]).find(Boolean);
  const listed = (types ?? "").split(",").map((type) => type.trim());
  if (listed.join(",") !== "opened,synchronize,reopened") {
    problems.push(`pull_request types are [${listed.join(", ")}], expected [opened, synchronize, reopened]`);
  }

  for (const line of live) {
    if (/github\.event_name\s*==\s*['"]push['"]/.test(line) || /github\.event\.before/.test(line)) {
      problems.push(`push-only expression can never be true here: ${line.trim()}`);
    }
  }

  assert.deepEqual(problems, [], `${WORKFLOW}:\n${problems.join("\n")}`);
});

// The detect step decides which lanes run. The ose-web e2e homes boot Phoenix through their Playwright
// webServer, and they become affected without apps/ose-web changing, so their affected state must
// reach the TypeScript integration lane as its own output: has-elixir alone misses them.
function detectRunBlock(workflow) {
  const lines = workflow.split("\n");
  const start = lines.indexOf("      - id: detect");
  assert.notEqual(start, -1, `${WORKFLOW}: no detect step`);
  const run = lines.findIndex((line, index) => index > start && line === "        run: |");
  assert.notEqual(run, -1, `${WORKFLOW}: the detect step has no run block`);
  const end = lines.findIndex((line, index) => index > run && /^ {2}\S/.test(line));
  return lines
    .slice(run + 1, end)
    .map((line) => line.replace(/^ {10}/, ""))
    .join("\n");
}

// Runs the workflow's own detect script against a fake hippo that reports the given affected projects,
// and returns the GITHUB_OUTPUT lines it wrote.
const FAKE_HIPPO = `#!/usr/bin/env bash
while [ "$1" != "--" ]; do shift; done; shift
case "$*" in
  "npx nx show projects --affected") printf '%s\\n' $FAKE_AFFECTED ;;
  "npx nx show project "*" --json") echo '{"tags":["lang:ts"]}' ;;
  *) echo "unexpected: $*" >&2; exit 9 ;;
esac
`;

function runDetect(affected) {
  const dir = mkdtempSync(join(tmpdir(), "detect-"));
  try {
    writeFileSync(join(dir, "hippo"), FAKE_HIPPO, { mode: 0o755 });
    writeFileSync(join(dir, "detect.sh"), detectRunBlock(readFileSync(WORKFLOW, "utf8")));
    const output = join(dir, "github-output");
    writeFileSync(output, "");
    execFileSync("bash", [join(dir, "detect.sh")], {
      cwd: dir,
      env: { ...process.env, FAKE_AFFECTED: affected, GITHUB_OUTPUT: output },
      encoding: "utf8",
    });
    return readFileSync(output, "utf8").split("\n").filter(Boolean);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function lastValue(outputLines, key) {
  return outputLines
    .filter((line) => line.startsWith(`${key}=`))
    .map((line) => line.slice(key.length + 1))
    .at(-1);
}

test("detect sets has-elixir-e2e only when an ose-web e2e home is affected", () => {
  assert.equal(lastValue(runDetect("ayokoding-web-be-e2e ose-web-fe-e2e"), "has-elixir-e2e"), "true");
  assert.equal(lastValue(runDetect("ose-web-be-e2e"), "has-elixir-e2e"), "true");
  assert.equal(lastValue(runDetect("ayokoding-web-be-e2e"), "has-elixir-e2e"), "false");
  assert.equal(lastValue(runDetect(""), "has-elixir-e2e"), "false");
});

test("typescript-integration installs Elixir when has-elixir or has-elixir-e2e is set", () => {
  const lines = readFileSync(WORKFLOW, "utf8").split("\n");
  const jobStart = lines.indexOf("  typescript-integration:");
  assert.notEqual(jobStart, -1, `${WORKFLOW}: no typescript-integration job`);
  const setup = lines.findIndex(
    (line, index) => index > jobStart && line === "      - uses: ./.github/actions/setup-elixir",
  );
  assert.notEqual(setup, -1, `${WORKFLOW}: typescript-integration has no setup-elixir step`);
  assert.equal(
    lines[setup + 1].trim(),
    "if: needs.detect.outputs.has-ts == 'true' && (needs.detect.outputs.has-elixir == 'true' || needs.detect.outputs.has-elixir-e2e == 'true')",
  );
  assert.ok(
    lines.includes("      has-elixir-e2e: ${{ steps.detect.outputs.has-elixir-e2e }}"),
    `${WORKFLOW}: detect does not declare the has-elixir-e2e job output`,
  );
});
