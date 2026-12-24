// Contract for the non-product full-quality workflow. Its jobs run ose-web targets on a fresh checkout, where
// apps/ose-web/deps does not exist: setup-elixir keeps third-party sources out of its cache, so each such job has to
// fetch them through the project's install target before it runs anything.
import { strict as assert } from "node:assert";
import test from "node:test";
import { commandsOf, jobIds, readWorkflow, requireJob, runScripts } from "./scheduled-deploy-workflow.mjs";

const WORKFLOW = ".github/workflows/non-product-full-quality.yml";
const OSE_WEB_PROJECT = /--projects=(?:[\w-]+,)*ose-web(?:-[\w-]+)?(?=,|\s|$)/u;

test("every job that runs ose-web projects first installs their dependencies behind ./hippo run", () => {
  const workflow = readWorkflow(WORKFLOW);
  const checked = [];
  for (const id of jobIds(workflow)) {
    const commands = commandsOf(runScripts(requireJob(workflow, id)));
    const runMany = commands.findIndex((command) => OSE_WEB_PROJECT.test(command));
    if (runMany === -1) {
      continue;
    }
    checked.push(id);
    const install = commands.findIndex((command) => /\brun ose-web:install(?:\s|$)/u.test(command));
    assert.ok(install !== -1 && install < runMany, `the ${id} job does not run ose-web:install before its targets`);
    assert.ok(commands[install]?.includes("./hippo run"), `the ${id} job installs outside ./hippo run`);
  }
  assert.deepEqual(checked, ["unit-and-static", "integration", "e2e"]);
});
