// Contract for the non-product full-quality workflow. Its jobs run ose-web nx targets on a fresh checkout, where
// apps/ose-web/deps does not exist, because setup-elixir keeps third-party sources out of its cache. So each job that can
// reach ose-web runs the ose-web:install target inside ./hippo run before its first such command. The e2e job's two
// ose-web Playwright web servers also run `mix deps.get` before they start Phoenix; the install step still runs first.
import { strict as assert } from "node:assert";
import test from "node:test";
import { commandsOf, jobIds, readWorkflow, requireJob, runScripts } from "./scheduled-deploy-workflow.mjs";

const WORKFLOW = ".github/workflows/non-product-full-quality.yml";
const INSTALL = /\brun ose-web:install(?:\s|$)/u;
const INSTALL_STEP = [
  "      - name: Install the ose-web dependencies",
  "        run: >-",
  "          ./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx run ose-web:install",
  "",
].join("\n");

/**
 * Whether one shell command can run an ose-web target. It fails closed: an nx command reaches ose-web unless it runs
 * one named project outside ose-web, or names a project list with no ose-web and no glob pattern.
 * @param {string} command - one shell command from a run step
 * @returns {boolean} true when the command can run an ose-web target
 */
function reachesOseWeb(command) {
  if (INSTALL.test(command) || !/(?:^|\s)nx\s/u.test(command)) {
    return false;
  }
  if (/(?<![\w-])ose-web/u.test(command)) {
    return true;
  }
  if (/\bnx\s+run\s+[^\s:]+:/u.test(command)) {
    return false;
  }
  const list = /--projects(?:=|\s+)(?<list>\S+)/u.exec(command)?.groups?.list;
  if (list === undefined) {
    return true;
  }
  return /[*?[\]{}!]/u.test(list);
}

/**
 * The jobs that can reach ose-web, and a problem for each whose install is missing, late, or outside ./hippo run.
 * @param {string} text - the workflow text to review
 * @returns {{ checked: string[], problems: string[] }} the jobs that reach ose-web, and the problems found
 */
export function reviewOseWebJobs(text) {
  const checked = [];
  const problems = [];
  for (const id of jobIds(text)) {
    const commands = commandsOf(runScripts(requireJob(text, id)));
    const reaching = commands.findIndex((command) => reachesOseWeb(command));
    if (reaching === -1) {
      continue;
    }
    checked.push(id);
    const install = commands.findIndex((command) => INSTALL.test(command));
    const installCommand = commands[install] ?? "";
    if (install === -1 || install > reaching) {
      problems.push(`${id}: ose-web:install does not run before its first ose-web command`);
    } else if (!installCommand.includes("./hippo run")) {
      problems.push(`${id}: ose-web:install runs outside ./hippo run`);
    }
  }
  return { checked, problems };
}

/**
 * A one-job workflow whose single run step is `run`, with the install step before or after it, or absent.
 * @param {string} run - the nx command the run step runs
 * @param {{ install?: boolean, installAfter?: boolean, installCommand?: string }} [options] - the shape of the install step
 * @returns {string} the workflow text
 */
function probe(run, options = {}) {
  const {
    install = true,
    installAfter = false,
    installCommand = "./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx run ose-web:install",
  } = options;
  const installStep = `      - name: Install\n        run: ${installCommand}\n`;
  const runStep = `      - name: Run\n        run: ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- pnpm exec ${run}\n`;
  let steps = runStep;
  if (install) {
    steps = installAfter ? runStep + installStep : installStep + runStep;
  }
  return `name: probe\non: push\njobs:\n  job:\n    runs-on: ubuntu-latest\n    steps:\n${steps}`;
}

const REACHING = [
  "nx run ose-web:test:quick",
  "nx run-many -t test:quick --projects ose-web",
  "nx run-many -t test:quick --projects=ose-web-fe-e2e",
  "nx run-many -t test:quick --projects='ose*'",
  "nx run-many -t test:quick --projects 'ose*'",
  "nx affected -t test:quick",
  "nx run-many -t test:quick",
];
const NOT_REACHING = ["nx run ts-env-loader:test:quick", "nx run-many -t test:quick --projects=ts-env-loader,web-ui"];

test("every job that can reach ose-web installs its dependencies first, inside ./hippo run", () => {
  const { checked, problems } = reviewOseWebJobs(readWorkflow(WORKFLOW));
  assert.deepEqual(problems, []);
  assert.deepEqual(checked, ["unit-and-static", "integration", "e2e"]);
});

test("every command shape that can reach ose-web needs the install before it", () => {
  for (const run of REACHING) {
    const bare = reviewOseWebJobs(probe(run, { install: false }));
    assert.deepEqual(bare.checked, ["job"], `not checked: ${run}`);
    assert.equal(bare.problems.length, 1, `no problem without install: ${run}`);
    assert.deepEqual(reviewOseWebJobs(probe(run)).problems, [], `false problem with install: ${run}`);
  }
});

test("a command that names only projects outside ose-web needs no install", () => {
  for (const run of NOT_REACHING) {
    assert.deepEqual(reviewOseWebJobs(probe(run, { install: false })), { checked: [], problems: [] }, run);
  }
});

test("the install must run before the first ose-web command and inside ./hippo run", () => {
  const late = reviewOseWebJobs(probe("nx run ose-web:test:quick", { installAfter: true }));
  assert.equal(late.problems.length, 1);
  assert.match(late.problems.join("\n"), /does not run before/u);
  const outside = reviewOseWebJobs(
    probe("nx run ose-web:test:quick", { installCommand: "pnpm exec nx run ose-web:install" }),
  );
  assert.match(outside.problems.join("\n"), /outside \.\/hippo run/u);
});

test("the checker flags mutants of the real workflow", () => {
  const text = readWorkflow(WORKFLOW);
  const outside = text.replaceAll(
    "./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx run ose-web:install",
    "pnpm exec nx run ose-web:install",
  );
  assert.notEqual(outside, text);
  assert.ok(reviewOseWebJobs(outside).problems.length > 0, "an install outside ./hippo run must be flagged");
  const at = text.indexOf("\n  e2e:\n");
  const withoutE2eInstall = text.slice(0, at) + text.slice(at).replace(INSTALL_STEP, "");
  assert.notEqual(withoutE2eInstall, text);
  assert.ok(reviewOseWebJobs(withoutE2eInstall).problems.some((problem) => problem.startsWith("e2e:")));
});

// The Playwright browsers must be installed before a job runs a browser project's integration or e2e target.
const PLAYWRIGHT_SETUP = /^\s*-\s+uses:\s+\.\/\.github\/actions\/setup-playwright\s*$/u;
const BROWSER_PROJECTS = new Set(["ayokoding-web-fe-e2e", "ose-web-fe-e2e"]);

/**
 * The jobs that run a browser project's integration or e2e target, and a problem for each that sets up Playwright after
 * its run step, or never. Commented-out lines are not steps, so they do not count.
 * @param {string} text - the workflow text to review
 * @returns {{ checked: string[], problems: string[] }} the browser jobs, and the jobs whose setup comes too late or is missing
 */
function playwrightProblems(text) {
  const checked = [];
  const problems = [];
  for (const id of jobIds(text)) {
    const lines = requireJob(text, id).filter((line) => !line.trimStart().startsWith("#"));
    const list = /-t\s+test:(?:integration|e2e)\s+--projects=(?<list>\S+)/u.exec(runScripts(lines).join("\n"))?.groups
      ?.list;
    if (list === undefined || !list.split(",").some((project) => BROWSER_PROJECTS.has(project))) {
      continue;
    }
    checked.push(id);
    const setup = lines.findIndex((line) => PLAYWRIGHT_SETUP.test(line));
    const run = lines.findIndex((line) => line.includes("run-many"));
    if (setup === -1 || setup > run) {
      problems.push(id);
    }
  }
  return { checked, problems };
}

test("every job that runs a browser project's integration or e2e target sets up Playwright first", () => {
  assert.deepEqual(playwrightProblems(readWorkflow(WORKFLOW)), { checked: ["integration", "e2e"], problems: [] });
});

test("a commented-out Playwright setup step does not count", () => {
  const text = readWorkflow(WORKFLOW);
  const commented = text.replaceAll(
    "      - uses: ./.github/actions/setup-playwright\n",
    "      # - uses: ./.github/actions/setup-playwright\n",
  );
  assert.notEqual(commented, text);
  assert.deepEqual(playwrightProblems(commented).problems, ["integration", "e2e"]);
});
