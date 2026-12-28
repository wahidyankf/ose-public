import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { env as inheritedEnvironment } from "node:process";
import test from "node:test";
import { fileURLToPath } from "node:url";

// Contract for the real-corpus config of ayokoding-www-be-e2e. The operations readiness scenarios tagged
// @local-binary need the binary this run starts, so the read-only BASE_URL run leaves them out, and the local run keeps
// every one. The behaviour checks list what Playwright would run; the static checks keep each scenario bound to a step.

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const APP = path.join(ROOT, "apps/ayokoding-www-be-e2e");
const CONFIG = "playwright.real-corpus.config.ts";
const FEATURE_REL = "specs/apps/ayokoding/www/behaviours/operations/operational-readiness.feature";
const STEPS_REL = "apps/ayokoding-www-be-e2e/tests/e2e/steps/operations-http.steps.ts";
const README_REL = "apps/ayokoding-www-be-e2e/README.md";
const CONFIG_REL = "apps/ayokoding-www-be-e2e/playwright.real-corpus.config.ts";
const LIVE_SITE = "https://www.ayokoding.com";
const LOCAL_TAG = "@local-binary";
const OPERATIONS_GROUP = "› Operational readiness ›";
const OPERATIONS_COUNT = 6;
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
 * The scenarios of a feature, each with the tags it inherits from the Feature line and its own.
 * @param {string} featureText
 * @returns {Scenario[]}
 */
function scenariosOf(featureText) {
  /** @type {Scenario[]} */
  const scenarios = [];
  /** @type {string[]} */
  let featureTags = [];
  /** @type {string[]} */
  let tags = [];
  for (const raw of featureText.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("@")) {
      tags.push(...line.split(/\s+/u));
    } else if (line.startsWith("Feature:")) {
      featureTags = tags;
      tags = [];
    } else if (line.startsWith("Scenario:")) {
      scenarios.push({ title: line.slice("Scenario:".length).trim(), tags: [...featureTags, ...tags] });
      tags = [];
    } else if (line !== "" && !line.startsWith("#")) {
      tags = [];
    }
  }
  return scenarios;
}

/**
 * The test titles Playwright lists for the real-corpus config. An empty baseUrl runs the local config; a URL runs the
 * read-only BASE_URL config against that address.
 * @param {string} baseUrl
 * @returns {string[]}
 */
function listedTests(baseUrl) {
  const env = { ...inheritedEnvironment };
  delete env.BASE_URL;
  if (baseUrl !== "") {
    env.BASE_URL = baseUrl;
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

test("the operations feature tags every scenario @local-binary", () => {
  const scenarios = scenariosOf(read(FEATURE_REL));
  assert.ok(scenarios.length > 0);
  for (const scenario of scenarios) {
    assert.ok(scenario.tags.includes(LOCAL_TAG), scenario.title);
  }
});

test("every non-exempt operations scenario keeps its step binding", () => {
  const steps = read(STEPS_REL);
  for (const title of operationsTitles) {
    assert.ok(steps.includes(`@scenario ${FEATURE_REL}: ${title}`), title);
  }
  assert.equal(operationsTitles.length, OPERATIONS_COUNT);
});

test("the real-corpus config names the local-binary tag", () => {
  assert.match(read(CONFIG_REL), /not @local-binary/u);
});

test("the README names the local-binary tag and the read-only exclusion", () => {
  const readme = read(README_REL);
  assert.match(readme, /@local-binary/u);
  assert.match(readme, /BASE_URL/u);
});

test("the local run lists every non-exempt operations scenario", { timeout: LISTING_TIMEOUT_MS }, () => {
  const lines = listedTests("");
  const operations = lines.filter((line) => line.includes(OPERATIONS_GROUP));
  assert.equal(operations.length, operationsTitles.length);
  for (const title of operationsTitles) {
    assert.ok(
      lines.some((line) => line.endsWith(` ${title}`)),
      title,
    );
  }
});

test(
  "the read-only BASE_URL run lists no operations scenario and keeps the rest",
  { timeout: LISTING_TIMEOUT_MS },
  () => {
    const local = listedTests("");
    const live = listedTests(LIVE_SITE);
    assert.equal(live.filter((line) => line.includes(OPERATIONS_GROUP)).length, 0);
    assert.equal(live.length, local.length - operationsTitles.length);
    assert.ok(live.length > 0);
  },
);
