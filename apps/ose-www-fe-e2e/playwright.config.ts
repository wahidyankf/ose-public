import path from "node:path";
import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const workspaceRoot = path.resolve(__dirname, "../..");
const externalBaseUrl = process.env.WEB_BASE_URL ?? process.env.BASE_URL;
const localBaseUrl = "http://localhost:3220";
const isCi = Boolean(process.env.CI);
const CI_RETRIES = 2;
// The fixture corpus the suite asserts against. Set here, before workers start,
// so the step definitions read the same directory the webServer serves.
process.env.OSE_WEB_CONTENT_DIR ??= path.join(workspaceRoot, "apps/ose-www/tests/e2e-fixtures/content");

const testDir = defineBddConfig({
  featuresRoot: workspaceRoot,
  // The full owner corpus runs through the same live public boundary.
  features: path.join(workspaceRoot, "specs/apps/ose/www/behaviours/**/*.feature"),
  steps: "./src/steps/**/*.steps.ts",
  tags: "not @e2e-exempt",
});

export default defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? CI_RETRIES : 0,
  workers: isCi ? 1 : undefined,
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
          cwd: path.join(workspaceRoot, "apps/ose-www"),
          env: {
            OSE_WEB_SHOW_DRAFTS: "false",
            OSE_WEB_CONTENT_DIR: path.join(workspaceRoot, "apps/ose-www/tests/e2e-fixtures/content"),
          },
        },
});
