import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { env as inheritedEnvironment } from "node:process";
import test from "node:test";
import { fileURLToPath } from "node:url";

// Contract for the real-corpus config of ayokoding-www-be-e2e. The three probe scenarios tagged @local-probe request
// /healthz and /readyz, which the live site does not serve, so only the post-deploy crawl (AYOKODING_LIVE_CRAWL=1)
// leaves them out. The container run and every local run keep all six non-exempt operations scenarios.

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const APP = path.join(ROOT, "apps/ayokoding-www-be-e2e");
const WORKFLOWS = path.join(ROOT, ".github/workflows");
const CONFIG = "playwright.real-corpus.config.ts";
const FEATURE_REL = "specs/apps/ayokoding/www/behaviours/operations/operational-readiness.feature";
const STEPS_REL = "apps/ayokoding-www-be-e2e/tests/e2e/steps/operations-http.steps.ts";
const README_REL = "apps/ayokoding-www-be-e2e/README.md";
const CONFIG_REL = "apps/ayokoding-www-be-e2e/playwright.real-corpus.config.ts";
const CRAWL_WORKFLOW = "ayokoding-web-test-deploy-prod.yml";
const CRAWL_JOB = "post-deploy-crawl";
const LIVE_SITE = "https://www.ayokoding.com";
const CONTAINER_SITE = "http://127.0.0.1:3302";
const LIVE_VARIABLE = "AYOKODING_LIVE_CRAWL";
const PROBE_TAG = "@local-probe";
const OPERATIONS_GROUP = "› Operational readiness ›";
const OPERATIONS_COUNT = 6;
const PROBE_TITLES = [
  "Liveness answers while the app serves",
  "Readiness answers when the content is loaded",
  "The liveness and readiness routes carry the headers too and expose no extra information",
];
const JOB_HEADER = /\n {2}(?<job>[a-z][a-z0-9-]*):\s*\n/gu;
const LISTING_TIMEOUT_MS = 240_000;

/**
 * @param {string} rel
 * @returns {string}
 */
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

/**
 * @typedef {{ title: string, tags: string[] }} Scenario
 */

/**
 * The scenarios of a feature, each with the tags on the lines above it.
 * @param {string} featureText
 * @returns {Scenario[]}
 */
function scenariosOf(featureText) {
  /** @type {Scenario[]} */
  const scenarios = [];
  /** @type {string[]} */
  let tags = [];
  for (const raw of featureText.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("@")) {
      tags.push(...line.split(/\s+/u));
    } else if (line.startsWith("Scenario:")) {
      scenarios.push({ title: line.slice("Scenario:".length).trim(), tags });
      tags = [];
    } else if (line !== "" && !line.startsWith("#") && !line.startsWith("Feature:")) {
      tags = [];
    }
  }
  return scenarios;
}

/**
 * The job of a workflow that holds the given index, read from the job header above it.
 * @param {string} text
 * @param {number} index
 * @returns {string}
 */
function jobOf(text, index) {
  let job = "";
  for (const match of text.slice(0, index).matchAll(JOB_HEADER)) {
    job = match.groups?.job ?? "";
  }
  return job;
}

/**
 * The titles Playwright lists for the real-corpus config.
 * @param {{ baseUrl: string, liveCrawl: boolean }} run - baseUrl "" leaves BASE_URL unset; liveCrawl sets the crawl variable.
 * @returns {string[]}
 */
function listedTests({ baseUrl, liveCrawl }) {
  /** @type {Record<string, string | undefined>} */
  const env = Object.fromEntries(
    Object.entries(inheritedEnvironment).filter(
      ([key, value]) => key !== "BASE_URL" && key !== LIVE_VARIABLE && value !== undefined,
    ),
  );
  if (baseUrl !== "") {
    env.BASE_URL = baseUrl;
  }
  if (liveCrawl) {
    env[LIVE_VARIABLE] = "1";
  }
  const generate = spawnSync("pnpm", ["exec", "bddgen", `--config=${CONFIG}`], { cwd: APP, env, encoding: "utf8" });
  assert.equal(generate.status, 0, generate.stderr || generate.stdout);
  const list = spawnSync("pnpm", ["exec", "playwright", "test", `--config=${CONFIG}`, "--list"], {
    cwd: APP,
    env,
    encoding: "utf8",
  });
  assert.equal(list.status, 0, list.stderr || list.stdout);
  return list.stdout.split("\n").filter((line) => line.includes("[bdd-http]"));
}

const operationsTitles = scenariosOf(read(FEATURE_REL))
  .filter((scenario) => !scenario.tags.includes("@e2e-exempt"))
  .map((scenario) => scenario.title);

/**
 * @param {string[]} lines
 * @returns {string[]}
 */
function operationsListed(lines) {
  return lines.filter((line) => line.includes(OPERATIONS_GROUP));
}

test("the operations feature tags exactly the three probe scenarios @local-probe", () => {
  const tagged = scenariosOf(read(FEATURE_REL))
    .filter((scenario) => scenario.tags.includes(PROBE_TAG))
    .map((scenario) => scenario.title);
  assert.deepEqual(tagged, PROBE_TITLES);
});

test("every non-exempt operations scenario keeps its step binding", () => {
  const steps = read(STEPS_REL);
  for (const title of operationsTitles) {
    assert.ok(steps.includes(`@scenario ${FEATURE_REL}: ${title}`), title);
  }
  assert.equal(operationsTitles.length, OPERATIONS_COUNT);
});

test("the real-corpus config names the live crawl variable and the probe tag", () => {
  const config = read(CONFIG_REL);
  assert.match(config, /AYOKODING_LIVE_CRAWL === "1"/u);
  assert.match(config, /not @local-probe/u);
});

test("the README names the variable, the probe tag, and the container run", () => {
  const readme = read(README_REL);
  assert.match(readme, /AYOKODING_LIVE_CRAWL/u);
  assert.match(readme, /@local-probe/u);
  assert.match(readme, /127\.0\.0\.1:3302/u);
});

test("only the post-deploy-crawl job of the crawl workflow sets the live crawl variable", () => {
  const files = readdirSync(WORKFLOWS).filter((name) => read(`.github/workflows/${name}`).includes(LIVE_VARIABLE));
  assert.deepEqual(files, [CRAWL_WORKFLOW]);
  const text = read(`.github/workflows/${CRAWL_WORKFLOW}`);
  const first = text.indexOf(LIVE_VARIABLE);
  assert.notEqual(first, -1, "the crawl workflow never sets the variable");
  assert.equal(text.indexOf(LIVE_VARIABLE, first + 1), -1, "the variable is set more than once");
  assert.equal(jobOf(text, first), CRAWL_JOB);
  assert.match(text, /AYOKODING_LIVE_CRAWL: "1"/u);
});

test("the local run lists all six non-exempt operations scenarios", { timeout: LISTING_TIMEOUT_MS }, () => {
  const lines = listedTests({ baseUrl: "", liveCrawl: false });
  const operations = operationsListed(lines);
  assert.equal(operations.length, OPERATIONS_COUNT);
  for (const title of operationsTitles) {
    assert.ok(
      lines.some((line) => line.endsWith(` ${title}`)),
      title,
    );
  }
});

test(
  "the container URL run lists all six operations scenarios, as the local run does",
  { timeout: LISTING_TIMEOUT_MS },
  () => {
    const local = listedTests({ baseUrl: "", liveCrawl: false });
    const container = listedTests({ baseUrl: CONTAINER_SITE, liveCrawl: false });
    assert.equal(operationsListed(container).length, OPERATIONS_COUNT);
    assert.equal(container.length, local.length);
  },
);

test(
  "the live crawl lists the shutdown scenarios and leaves out the three probes",
  { timeout: LISTING_TIMEOUT_MS },
  () => {
    const local = listedTests({ baseUrl: "", liveCrawl: false });
    const live = listedTests({ baseUrl: LIVE_SITE, liveCrawl: true });
    const operations = operationsListed(live);
    assert.equal(operations.length, OPERATIONS_COUNT - PROBE_TITLES.length);
    for (const title of PROBE_TITLES) {
      assert.equal(
        live.some((line) => line.endsWith(` ${title}`)),
        false,
        title,
      );
    }
    assert.equal(live.length, local.length - PROBE_TITLES.length);
  },
);
