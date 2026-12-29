import path from "node:path";
import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";
import { siteOrigin } from "./tests/e2e/support/origin";

// Real-corpus config for the HTTP boundary. The server starts with no fixture selected, so it serves the real corpus.
// The read-only BASE_URL mode runs only this config, against that address, and starts no server.
// Only the post-deploy crawl sets AYOKODING_LIVE_CRAWL=1. The live site does not serve /healthz or /readyz (it answers
// 404), so that run leaves out the @local-probe scenarios. Every other run, including the container run and every
// local run, keeps all of them.
const workspaceRoot = path.resolve(__dirname, "../..");
const behaviours = path.join(workspaceRoot, "specs/apps/ayokoding/www/behaviours");

// The nine HTTP-only feature files (008), and the operations readiness file, which the HTTP home binds too.
const httpOnlyFeatures = [
  "content/content-tree-routes.feature",
  "content/content-rendering-http.feature",
  "navigation/url-compatibility.feature",
  "navigation/routes-and-navigation-http.feature",
  "navigation/entry-pages-http.feature",
  "search/search-http.feature",
  "discovery/discovery-documents.feature",
  "discovery/http-caching.feature",
  "local-development/local-development-http.feature",
  "operations/operational-readiness.feature",
].map((file) => path.join(behaviours, file));

const baseUrl = process.env.BASE_URL;
const readOnly = baseUrl !== undefined && baseUrl !== "";
const liveCrawl = process.env.AYOKODING_LIVE_CRAWL === "1";

const testDir = defineBddConfig({
  featuresRoot: workspaceRoot,
  features: httpOnlyFeatures,
  steps: "./tests/e2e/steps/**/*.steps.ts",
  outputDir: ".features-gen/be-real-corpus",
  tags: liveCrawl ? "not @fixture and not @e2e-exempt and not @local-probe" : "not @fixture and not @e2e-exempt",
});

const isCI = Boolean(process.env.CI);

const {
  testDir: configuredTestDir,
  timeout,
  fullyParallel,
  workers,
  forbidOnly,
  retries,
  reporter,
  use,
  webServer,
  projects,
} = defineConfig({
  testDir,
  // Measured basis: the longest test took 1.6 s in the be run (evidence/P3-E2E/be-e2e-1.raw.txt). 15 s bounds a hang.
  timeout: 15_000,
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  // Zero retries everywhere: a failure is evidence, never flake to absorb.
  retries: 0,
  reporter: isCI ? [["list"], ["html"]] : "list",
  use: {
    baseURL: baseUrl ?? "http://localhost:3191",
    trace: "retain-on-failure",
  },
  // Playwright owns a fresh server on 3191 unless BASE_URL names the server under test.
  webServer: readOnly
    ? undefined
    : {
        command: "apps/ayokoding-www/dist/ayokoding-www",
        url: "http://localhost:3191/en",
        reuseExistingServer: false,
        // Measured basis: five starts reached the first 200 in at most 63 ms (evidence/P3-E2E/server-start-measure.txt).
        timeout: 10_000,
        cwd: workspaceRoot,
        env: {
          AYOKODING_WEB_PORT: "3191",
          AYOKODING_WEB_SITE_URL: siteOrigin,
        },
      },
  projects: [
    {
      name: "bdd-http",
      testDir,
    },
  ],
});
export {
  configuredTestDir as testDir,
  timeout,
  fullyParallel,
  workers,
  forbidOnly,
  retries,
  reporter,
  use,
  webServer,
  projects,
};
