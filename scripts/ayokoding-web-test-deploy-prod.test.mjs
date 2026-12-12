// Contract for the ayokoding-web scheduled test-deploy workflow. The shared contract lives in
// scheduled-deploy-workflow.mjs; this file adds only what this workflow alone carries: the
// post-deploy crawl, which is read-only and never gates the production dispatch.
import { strict as assert } from "node:assert";
import test from "node:test";
import {
  commandsOf,
  defineDeployRequestContract,
  envEntries,
  jobIds,
  mapping,
  needsOf,
  readWorkflow,
  requireJob,
  runScripts,
} from "./scheduled-deploy-workflow.mjs";

const WORKFLOW = ".github/workflows/ayokoding-web-test-deploy-prod.yml";
const SITE = "https://www.ayokoding.com";

defineDeployRequestContract({
  workflowPath: WORKFLOW,
  cron: "0 21,9 * * *",
  dispatchTarget: "ayokoding-prod-deploy.yml",
  concurrencyGroup: "ayokoding-web-deploy-prod",
  projects: ["ayokoding-web", "ayokoding-web-be-e2e", "ayokoding-web-fe-e2e"],
});

const crawl = () => requireJob(readWorkflow(WORKFLOW), "post-deploy-crawl");

test("the post-deploy-crawl job exists", () => {
  assert.ok(jobIds(readWorkflow(WORKFLOW)).includes("post-deploy-crawl"));
});

test("post-deploy-crawl is continue-on-error: true", () => {
  assert.equal(mapping(crawl(), 4)["continue-on-error"], "true");
});

test("post-deploy-crawl ends within ten minutes, the window the private deploy waits for", () => {
  const minutes = Number(mapping(crawl(), 4)["timeout-minutes"]);
  assert.ok(
    Number.isFinite(minutes) && minutes <= 10,
    `timeout-minutes is ${mapping(crawl(), 4)["timeout-minutes"]}, expected 10 or less`,
  );
});

test("post-deploy-crawl needs guard only", () => {
  assert.deepEqual(needsOf(crawl()), ["guard"]);
});

test("deploy-request does not need post-deploy-crawl", () => {
  assert.ok(!needsOf(requireJob(readWorkflow(WORKFLOW), "deploy-request")).includes("post-deploy-crawl"));
});

test(`post-deploy-crawl sets env BASE_URL to ${SITE}`, () => {
  assert.ok(envEntries(crawl()).some((entry) => entry.name === "BASE_URL" && entry.value === SITE));
});

test("post-deploy-crawl runs nx run ayokoding-web-be-e2e:test:e2e", () => {
  const commands = commandsOf(runScripts(crawl()));
  assert.ok(commands.some((command) => /\bnx\b.*\brun ayokoding-web-be-e2e:test:e2e(\s|$)/.test(command)));
});

test("no write-capable request targets the ayokoding site", () => {
  const write = /(-X|--request)\s*["']?(POST|PUT|DELETE|PATCH)\b/i;
  assert.doesNotMatch(crawl().join("\n"), write);
  const naming = readWorkflow(WORKFLOW)
    .split("\n")
    .filter((line) => /ayokoding\.com|BASE_URL/.test(line) && write.test(line));
  assert.deepEqual(naming, []);
});
