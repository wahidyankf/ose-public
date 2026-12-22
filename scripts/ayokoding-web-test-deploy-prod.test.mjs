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
const JOB_INDENT = 4;
const CRAWL_TIMEOUT_MINUTES = 20;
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
  assert.equal(mapping(crawl(), JOB_INDENT)["continue-on-error"], "true");
});

// The crawl's two step budgets sum to 812 s: 348 s for the 2543-URL sitemap run (crawl.spec.ts expects
// crawlTestTimeoutMs(2543, live) to be 348000) and 464 s for the 3469-URL inventory run (464000). Two minutes of setup
// on top is 14 min, so the cap is 20 with margin. The cap covers both crawl steps plus setup, and the job runs beside
// the lanes, which take far longer, so it never delays the run's completion.
test("post-deploy-crawl caps at twenty minutes, covering both crawl step budgets and setup", () => {
  assert.equal(Number(mapping(crawl(), JOB_INDENT)["timeout-minutes"]), CRAWL_TIMEOUT_MINUTES);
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
  assert.ok(commands.some((command) => /\bnx\b.*\brun ayokoding-web-be-e2e:test:e2e(?:\s|$)/u.test(command)));
});

test("no write-capable request targets the ayokoding site", () => {
  const write = /(?:-X|--request)\s*["']?(?:POST|PUT|DELETE|PATCH)\b/iu;
  assert.doesNotMatch(crawl().join("\n"), write);
  const naming = readWorkflow(WORKFLOW)
    .split("\n")
    .filter((line) => /ayokoding\.com|BASE_URL/u.test(line) && write.test(line));
  assert.deepEqual(naming, []);
});
