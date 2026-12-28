import path from "node:path";
import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const workspaceRoot = path.resolve(__dirname, "../..");
const externalBaseUrl = process.env.WEB_BASE_URL ?? process.env.BASE_URL;
// A non-empty external base URL names a server the caller started, such as the OSE Platform container. Then this config
// starts no server, and every scenario that remains runs against that server. Unset or empty, the config owns the server.
const containerMode = externalBaseUrl !== undefined && externalBaseUrl !== "";
const localBaseUrl = "http://localhost:3220";
const isCi = Boolean(process.env.CI);
const CI_RETRIES = 2;
const isReleaseGate = Boolean(process.env.OSE_WEB_RELEASE_GATE);
// The release build compiles GraphQL out (apps/ose-www/config/prod.exs). Release-gate mode leaves out every @graphql scenario
// and the untagged scenarios listed here, each for the reason it names. The default lane runs them all.
const RELEASE_GATE_EXCLUDED_SCENARIOS: readonly { readonly title: string; readonly reason: string }[] = [
  {
    title: "The About page renders at /about with its title and content",
    reason: "its Given reads the About page through /api/graphql, which the release build compiles out",
  },
  {
    title: "The Updates page lists the published updates newest first",
    reason: "its Given reads the update posts through /api/graphql, which the release build compiles out",
  },
  {
    title: "The search page returns matching results",
    reason: "its Given indexes the pages through /api/graphql, which the release build compiles out",
  },
  {
    title: "The search page shows no results for unknown terms",
    reason: "its Given indexes the pages through /api/graphql, which the release build compiles out",
  },
];
// The fixture corpus the suite asserts against. Set here, before workers start,
// so the step definitions read the same directory the webServer serves.
process.env.OSE_WEB_CONTENT_DIR ??= path.join(workspaceRoot, "apps/ose-www/tests/e2e-fixtures/content");

const escapeRegExp = (text: string): string => text.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);

const testDir = defineBddConfig({
  featuresRoot: workspaceRoot,
  // The full owner corpus runs through the same live public boundary.
  features: path.join(workspaceRoot, "specs/apps/ose/www/behaviours/**/*.feature"),
  steps: "./src/steps/**/*.steps.ts",
  tags: isReleaseGate ? "not @e2e-exempt and not @graphql" : "not @e2e-exempt",
});

export default defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? CI_RETRIES : 0,
  workers: isCi ? 1 : undefined,
  reporter: [["list"], ["html"], ["junit", { outputFile: "test-results/junit.xml" }]],
  grepInvert: isReleaseGate
    ? RELEASE_GATE_EXCLUDED_SCENARIOS.map((scenario) => new RegExp(`${escapeRegExp(scenario.title)}$`, "u"))
    : undefined,
  use: {
    baseURL: containerMode ? externalBaseUrl : localBaseUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: containerMode
    ? undefined
    : {
        command: "MIX_ENV=e2e mix phx.server",
        url: localBaseUrl,
        reuseExistingServer: false,
        timeout: 180_000,
        cwd: path.join(workspaceRoot, "apps/ose-www"),
        env: {
          OSE_WEB_SHOW_DRAFTS: "false",
          OSE_WEB_CONTENT_DIR: path.join(workspaceRoot, "apps/ose-www/tests/e2e-fixtures/content"),
        },
      },
});
