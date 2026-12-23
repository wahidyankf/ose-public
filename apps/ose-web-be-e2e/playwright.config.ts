import path from "node:path";
import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const workspaceRoot = path.resolve(__dirname, "../..");
const externalBaseUrl = process.env.WEB_BASE_URL ?? process.env.BASE_URL;
const localBaseUrl = "http://localhost:3220";
// The fixture corpus the suite asserts against. Set here, before workers start,
// so the step definitions read the same directory the webServer serves.
process.env.OSE_WEB_CONTENT_DIR ??= path.join(workspaceRoot, "apps/ose-web/tests/e2e-fixtures/content");

const isReleaseGate = Boolean(process.env.OSE_WEB_RELEASE_GATE);
const testDir = defineBddConfig({
  featuresRoot: workspaceRoot,
  features: path.join(workspaceRoot, "specs/apps/ose/web/behaviours/backend/**/*.feature"),
  steps: "./src/steps/**/*.steps.ts",
  // The release gate (OSE_WEB_RELEASE_GATE=1) runs against a build without GraphQL.
  tags: isReleaseGate ? "not @e2e-exempt and not @graphql" : "not @e2e-exempt",
});

const isCI = Boolean(process.env.CI);
const CI_RETRY_COUNT = 2;

const {
  testDir: configuredTestDir,
  fullyParallel,
  forbidOnly,
  retries,
  workers,
  reporter,
  use,
  webServer,
} = defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? CI_RETRY_COUNT : 0,
  workers: isCI ? 1 : undefined,
  reporter: [["list"], ["html"], ["junit", { outputFile: "test-results/junit.xml" }]],
  use: {
    baseURL: externalBaseUrl ?? localBaseUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer:
    externalBaseUrl !== undefined && externalBaseUrl !== ""
      ? undefined
      : {
          command: "mix deps.get && MIX_ENV=e2e mix phx.server",
          url: localBaseUrl,
          reuseExistingServer: true,
          timeout: 180_000,
          cwd: path.join(workspaceRoot, "apps/ose-web"),
          env: {
            OSE_WEB_SHOW_DRAFTS: "false",
            OSE_WEB_CONTENT_DIR: path.join(workspaceRoot, "apps/ose-web/tests/e2e-fixtures/content"),
          },
        },
});
export { configuredTestDir as testDir, fullyParallel, forbidOnly, retries, workers, reporter, use, webServer };
