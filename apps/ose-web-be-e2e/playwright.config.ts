import path from "node:path";
import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const workspaceRoot = path.resolve(__dirname, "../..");
const externalBaseUrl = process.env.WEB_BASE_URL ?? process.env.BASE_URL;
const localBaseUrl = "http://localhost:3220";
// The fixture corpus the suite asserts against. Set here, before workers start,
// so the step definitions read the same directory the webServer serves.
process.env["OSE_WEB_CONTENT_DIR"] ??= path.join(workspaceRoot, "apps/ose-web/tests/e2e-fixtures/content");

const testDir = defineBddConfig({
  featuresRoot: workspaceRoot,
  features: path.join(workspaceRoot, "specs/apps/ose/web/behaviours/backend/**/*.feature"),
  steps: "./src/steps/**/*.steps.ts",
  // The release gate (OSE_WEB_RELEASE_GATE=1) runs against a build without GraphQL.
  tags: process.env["OSE_WEB_RELEASE_GATE"] ? "not @e2e-exempt and not @graphql" : "not @e2e-exempt",
});

export default defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"], ["html"], ["junit", { outputFile: "test-results/junit.xml" }]],
  use: {
    baseURL: externalBaseUrl ?? localBaseUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: externalBaseUrl
    ? undefined
    : {
        command: "mix deps.get && MIX_ENV=e2e mix phx.server",
        url: localBaseUrl,
        reuseExistingServer: true,
        timeout: 180000,
        cwd: path.join(workspaceRoot, "apps/ose-web"),
        env: {
          OSE_WEB_SHOW_DRAFTS: "false",
          OSE_WEB_CONTENT_DIR: path.join(workspaceRoot, "apps/ose-web/tests/e2e-fixtures/content"),
        },
      },
});
