// Contract for the ose-web scheduled test-deploy workflow. The shared contract lives in
// scheduled-deploy-workflow.mjs; this file adds only what this workflow alone carries: the install
// step of the quick and integration jobs, and the absence of a crawl job.
import { strict as assert } from "node:assert";
import test from "node:test";
import {
  commandsOf,
  defineDeployRequestContract,
  jobIds,
  readWorkflow,
  requireJob,
  runScripts,
} from "./scheduled-deploy-workflow.mjs";

const WORKFLOW = ".github/workflows/ose-web-test-deploy-prod.yml";

defineDeployRequestContract({
  workflowPath: WORKFLOW,
  cron: "0 22,10 * * *",
  dispatchTarget: "ose-web-prod-deploy.yml",
  concurrencyGroup: "ose-web-deploy-prod",
  projects: ["ose-web", "ose-web-be-e2e", "ose-web-fe-e2e"],
  integrationProjects: ["ose-web", "ose-web-be-e2e", "ose-web-fe-e2e"],
});

test("the quick job first runs nx run ose-web:install behind ./hippo run, before its run-many targets", () => {
  const commands = commandsOf(runScripts(requireJob(readWorkflow(WORKFLOW), "quick")));
  const [install] = commands;
  assert.ok(install, "the job has no install command");
  assert.match(install, /\brun ose-web:install(?:\s|$)/u, "the first quick command is not nx run ose-web:install");
  assert.ok(install.includes("./hippo run"), "the install is not behind ./hippo run");
});

test("the integration job first runs nx run ose-web:install behind ./hippo run, before its run-many target", () => {
  const commands = commandsOf(runScripts(requireJob(readWorkflow(WORKFLOW), "integration")));
  const [install] = commands;
  assert.ok(install, "the job has no install command");
  assert.match(
    install,
    /\brun ose-web:install(?:\s|$)/u,
    "the first integration command is not nx run ose-web:install",
  );
  assert.ok(install.includes("./hippo run"), "the install is not behind ./hippo run");
  const runMany = commands.findIndex((command) => /\brun-many\b/u.test(command));
  assert.ok(runMany > 0, "the integration job has no run-many command after the install");
});

test("the file has no crawl job", () => {
  assert.deepEqual(
    jobIds(readWorkflow(WORKFLOW)).filter((id) => id.includes("crawl")),
    [],
  );
});
