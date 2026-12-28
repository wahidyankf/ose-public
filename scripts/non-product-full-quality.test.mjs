// Contract for the non-product full-quality workflow. Its jobs run ose-www nx targets on a fresh checkout, where
// apps/ose-www/deps does not exist, because setup-elixir keeps third-party sources out of its cache. So each job that can
// reach ose-www runs the ose-www:install target inside ./hippo run before its first such command. The e2e job's two
// ose-www Playwright web servers also run `mix deps.get` before they start Phoenix; the install step still runs first.
import { strict as assert } from "node:assert";
import test from "node:test";
import { commandsOf, jobIds, readWorkflow, requireJob, runScripts } from "./scheduled-deploy-workflow.mjs";

const WORKFLOW = ".github/workflows/non-product-full-quality.yml";
const INSTALL = /\brun ose-www:install(?:\s|$)/u;
const INSTALL_STEP = [
  "      - name: Install the ose-www dependencies",
  "        run: >-",
  "          ./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx run ose-www:install",
  "",
].join("\n");

/**
 * Whether one shell command can run an ose-www target. It fails closed: an nx command reaches ose-www unless it runs
 * one named project outside ose-www, or names a project list with no ose-www and no glob pattern.
 * @param {string} command - one shell command from a run step
 * @returns {boolean} true when the command can run an ose-www target
 */
function reachesOseWeb(command) {
  if (INSTALL.test(command) || !/(?:^|\s)nx\s/u.test(command)) {
    return false;
  }
  if (/(?<![\w-])ose-www/u.test(command)) {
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
 * The jobs that can reach ose-www, and a problem for each whose install is missing, late, or outside ./hippo run.
 * @param {string} text - the workflow text to review
 * @returns {{ checked: string[], problems: string[] }} the jobs that reach ose-www, and the problems found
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
      problems.push(`${id}: ose-www:install does not run before its first ose-www command`);
    } else if (!installCommand.includes("./hippo run")) {
      problems.push(`${id}: ose-www:install runs outside ./hippo run`);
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
    installCommand = "./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx run ose-www:install",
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
  "nx run ose-www:test:quick",
  "nx run-many -t test:quick --projects ose-www",
  "nx run-many -t test:quick --projects=ose-www-fe-e2e",
  "nx run-many -t test:quick --projects='ose*'",
  "nx run-many -t test:quick --projects 'ose*'",
  "nx affected -t test:quick",
  "nx run-many -t test:quick",
];
const NOT_REACHING = [
  "nx run ts-env-loader:test:quick",
  "nx run-many -t test:quick --projects=ts-env-loader,ts-web-ui",
];

test("every job that can reach ose-www installs its dependencies first, inside ./hippo run", () => {
  const { checked, problems } = reviewOseWebJobs(readWorkflow(WORKFLOW));
  assert.deepEqual(problems, []);
  assert.deepEqual(checked, ["unit-and-static", "integration", "e2e"]);
});

test("every command shape that can reach ose-www needs the install before it", () => {
  for (const run of REACHING) {
    const bare = reviewOseWebJobs(probe(run, { install: false }));
    assert.deepEqual(bare.checked, ["job"], `not checked: ${run}`);
    assert.equal(bare.problems.length, 1, `no problem without install: ${run}`);
    assert.deepEqual(reviewOseWebJobs(probe(run)).problems, [], `false problem with install: ${run}`);
  }
});

test("a command that names only projects outside ose-www needs no install", () => {
  for (const run of NOT_REACHING) {
    assert.deepEqual(reviewOseWebJobs(probe(run, { install: false })), { checked: [], problems: [] }, run);
  }
});

test("the install must run before the first ose-www command and inside ./hippo run", () => {
  const late = reviewOseWebJobs(probe("nx run ose-www:test:quick", { installAfter: true }));
  assert.equal(late.problems.length, 1);
  assert.match(late.problems.join("\n"), /does not run before/u);
  const outside = reviewOseWebJobs(
    probe("nx run ose-www:test:quick", { installCommand: "pnpm exec nx run ose-www:install" }),
  );
  assert.match(outside.problems.join("\n"), /outside \.\/hippo run/u);
});

test("the checker flags mutants of the real workflow", () => {
  const text = readWorkflow(WORKFLOW);
  const outside = text.replaceAll(
    "./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx run ose-www:install",
    "pnpm exec nx run ose-www:install",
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
const BROWSER_PROJECTS = new Set(["ayokoding-www-fe-e2e", "ose-www-fe-e2e", "ts-web-ui"]);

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

// The library suites run at their real level: ts-web-ui's Playwright suite is an integration suite, and a library has
// no e2e level, so the e2e job runs no library project.
const LIBRARY_PROJECTS = ["ts-env-loader", "ts-web-ui"];

/**
 * The projects one job passes to a target's run-many command, or an empty list when the job runs no such command.
 * @param {string} text - the workflow text to review
 * @param {string} id - the job id
 * @param {string} target - the target name, such as test:integration
 * @returns {string[]} the project names
 */
function projectsOf(text, id, target) {
  const run = runScripts(requireJob(text, id)).join("\n");
  const list = new RegExp(`-t\\s+${target}\\s+--projects=(\\S+)`, "u").exec(run)?.[1];
  return list === undefined ? [] : list.split(",");
}

test("ts-web-ui's suite runs in the integration job, and the e2e job runs no library project", () => {
  const text = readWorkflow(WORKFLOW);
  assert.ok(projectsOf(text, "integration", "test:integration").includes("ts-web-ui"));
  for (const project of LIBRARY_PROJECTS) {
    assert.ok(!projectsOf(text, "e2e", "test:e2e").includes(project), `e2e job must not run ${project}`);
  }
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
