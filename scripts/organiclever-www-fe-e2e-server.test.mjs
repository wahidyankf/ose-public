import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

// Contract for the organiclever-www fe-e2e server. Locally, Playwright starts its own server on port 3200 and never
// reuses one it did not start. When the workflow provides the server (the compose stack on that port) it names the
// server through BASE_URL, and Playwright then starts none. The reusable workflow sets BASE_URL on that lane.

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const APP = path.join(ROOT, "apps/organiclever-www-fe-e2e");
const WORKFLOW = path.join(ROOT, ".github/workflows/_reusable-www-test-local-deploy.yml");
const APP_INPUT = "${{ inputs.app-name }}";
const HEALTH_INPUT = "${{ inputs.health-url }}";
const STOP_INPUT = "${{ inputs.stop-containers-before-fe-e2e }}";
const FE_E2E_RUN = "nx run " + APP_INPUT + "-fe-e2e:test:e2e";
const LOAD_TIMEOUT_MS = 120_000;

/**
 * The webServer and baseURL the fe-e2e config resolves, with BASE_URL unset or set to baseUrl.
 * @param {string | undefined} baseUrl
 * @returns {{ webServer: null | { url: string, reuseExistingServer: boolean }, baseURL: string }}
 */
function resolvedConfig(baseUrl) {
  const env = { ...process.env, CI: "" };
  delete env.BASE_URL;
  if (baseUrl !== undefined) {
    env.BASE_URL = baseUrl;
  }
  const script = [
    'import("./playwright.config.ts").then((m) => {',
    "  const c = m.default;",
    "  process.stdout.write(JSON.stringify({",
    "    webServer: c.webServer ? { url: c.webServer.url, reuseExistingServer: c.webServer.reuseExistingServer } : null,",
    "    baseURL: c.use.baseURL,",
    "  }));",
    "});",
  ].join("\n");
  const run = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", script], {
    cwd: APP,
    env,
    encoding: "utf8",
    timeout: LOAD_TIMEOUT_MS,
  });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  return JSON.parse(run.stdout);
}

test(
  "locally the fe-e2e config starts its own server on 3200 and never reuses one",
  { timeout: LOAD_TIMEOUT_MS },
  () => {
    const local = resolvedConfig(undefined);
    assert.ok(local.webServer !== null, "no webServer locally");
    assert.equal(local.webServer.url, "http://localhost:3200");
    assert.equal(local.webServer.reuseExistingServer, false);
    assert.equal(local.baseURL, "http://localhost:3200");
  },
);

test("with BASE_URL naming the provided server, the fe-e2e config starts none", { timeout: LOAD_TIMEOUT_MS }, () => {
  const provided = resolvedConfig("http://localhost:3200");
  assert.equal(provided.webServer, null);
  assert.equal(provided.baseURL, "http://localhost:3200");
});

test("the reusable workflow names the compose server through BASE_URL on the fe-e2e lane", () => {
  const workflow = readFileSync(WORKFLOW, "utf8");
  assert.ok(
    workflow.includes('-- env BASE_URL="' + HEALTH_INPUT + '" pnpm exec ' + FE_E2E_RUN),
    "the fe-e2e lane must name the compose server through BASE_URL",
  );
  assert.match(workflow, /# The compose stack above provides the server under test/u);
});

test("the reusable workflow sets no BASE_URL on the lane that stops the containers first", () => {
  const workflow = readFileSync(WORKFLOW, "utf8");
  const start = workflow.indexOf('if [ "' + STOP_INPUT + '" = "true" ]; then');
  assert.notEqual(start, -1, "the stop-containers branch is missing");
  const stopBranch = workflow.slice(start, workflow.indexOf("else", start));
  assert.match(stopBranch, /podman compose .* down/u);
  assert.ok(stopBranch.includes("pnpm exec " + FE_E2E_RUN), "the stopped stack runs fe-e2e without BASE_URL");
  assert.ok(!stopBranch.includes("BASE_URL"), "the stopped stack provides no server, so BASE_URL must not be set");
});
