import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

// Pin the tier deterministically for e2e runs — leaving APP_ENV unset would fall back to
// "local" per the env loader contract, which is kept in a Project Plan outside this repository,
// which would read a developer's real .env.local instead of test fixtures.
process.env.APP_ENV ??= "test";

const workspaceRoot = path.resolve(import.meta.dirname, "../..");
const inCi = Boolean(process.env.CI);
const ciRetries = 2;
const configuredBaseUrl = process.env.BASE_URL;
const baseUrl =
  configuredBaseUrl === undefined || configuredBaseUrl === "" ? "http://localhost:3200" : configuredBaseUrl;
// A BASE_URL names a server the workflow provides (the compose stack on 3200), so Playwright starts none and never
// finds its own port taken. Locally, Playwright starts its own server and never reuses one it did not start.
const providedServer = configuredBaseUrl !== undefined && configuredBaseUrl !== "";

const testDir = defineBddConfig({
  featuresRoot: workspaceRoot,
  features: [path.join(workspaceRoot, "specs/apps/organiclever/www/behaviours/frontend/**/*.feature")],
  steps: "./src/steps/**/*.steps.ts",
  tags: "not @e2e-exempt",
});

export default defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: inCi,
  retries: inCi ? ciRetries : 0,
  workers: inCi ? 1 : undefined,
  reporter: [["list"], ["html"], ["junit", { outputFile: "test-results/junit.xml" }]],
  use: {
    baseURL: baseUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: providedServer
    ? undefined
    : {
        command: "pnpm exec nx run organiclever-www:start",
        url: "http://localhost:3200",
        reuseExistingServer: false,
        timeout: 120_000,
        cwd: workspaceRoot,
      },
  projects: inCi
    ? [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }]
    : [
        { name: "chromium", use: { ...devices["Desktop Chrome"] } },
        { name: "firefox", use: { ...devices["Desktop Firefox"] } },
        { name: "webkit", use: { ...devices["Desktop Safari"] } },
      ],
});
