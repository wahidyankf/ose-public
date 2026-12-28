import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";
import { browserEnv } from "./browser-fonts";
import { hostEnv } from "./tests/e2e/support/env";

// Fixture config for the browser boundary. It runs the browser scenarios that need the parity fixture: those tagged
// @fixture, which have no real-corpus witness (an empty path category, a malformed manifest, the parity bilingual
// shell, and the two course-catalog scenarios). The real-corpus config excludes @fixture, so each of these runs exactly
// once, on the fixture. The request-level htmx spec moved to the HTTP home's fixture config. It starts its own server on
// 3191 with the parity fixture and never reuses a listener.
// The fixture config serves the parity fixture from its own server on 3191, which no external server can serve. It refuses
// BASE_URL, so container mode never runs these scenarios against a server that cannot serve them.
if (process.env.BASE_URL !== undefined && process.env.BASE_URL !== "") {
  throw new Error("playwright.fixture.config.ts runs only on the parity fixture it starts; unset BASE_URL to run it");
}

const workspaceRoot = path.resolve(__dirname, "../..");
const behaviours = path.join(workspaceRoot, "specs/apps/ayokoding/www/behaviours");

// The nine HTTP-only feature files (008) belong to the be home, even when one carries @fixture. The operations readiness
// file is excluded here too, because the be home binds it.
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
].map((file) => `!${path.join(behaviours, file)}`);

// Bddgen generates the fixture scenarios below the project root, with the same steps as the real-corpus config.
const bddTestDir = defineBddConfig({
  featuresRoot: workspaceRoot,
  features: [path.join(behaviours, "**/*.feature"), ...httpOnlyFeatures],
  tags: "@fixture",
  steps: "./tests/e2e/steps/**/*.steps.ts",
  outputDir: ".features-gen/fe-fixture",
});

// A browser names its device, so the table holds readonly values and the descriptor is looked up per project.
interface BrowserSpec {
  readonly name: string;
  readonly deviceName: keyof typeof devices;
}
const browsers: readonly BrowserSpec[] = [
  { name: "chromium", deviceName: "Desktop Chrome" },
  { name: "firefox", deviceName: "Desktop Firefox" },
  { name: "webkit", deviceName: "Desktop Safari" },
];

const isCI = Boolean(process.env.CI);

const { timeout, fullyParallel, workers, forbidOnly, retries, reporter, use, webServer, projects } = defineConfig({
  // Measured basis: the longest test took 2.8 s across three browsers (evidence/P3-E2E/fe-e2e-2.raw.txt). 15 s bounds a hang.
  timeout: 15_000,
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  // Zero retries everywhere: a failure is evidence, never flake to absorb.
  retries: 0,
  reporter: isCI ? [["list"], ["html"]] : "list",
  use: {
    baseURL: "http://localhost:3191",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "apps/ayokoding-www/dist/ayokoding-www",
    url: "http://localhost:3191/en",
    reuseExistingServer: false,
    // Measured basis: five starts reached the first 200 in at most 63 ms (evidence/P3-E2E/server-start-measure.txt).
    timeout: 10_000,
    cwd: workspaceRoot,
    env: {
      AYOKODING_WEB_PORT: "3191",
      AYOKODING_WEB_FIXTURE: "parity",
    },
  },
  projects: browsers.map((browser: BrowserSpec) => ({
    name: `bdd-fixture-${browser.name}`,
    testDir: bddTestDir,
    use: { ...devices[browser.deviceName], launchOptions: { env: browserEnv(hostEnv(), __dirname) } },
  })),
});
export { timeout, fullyParallel, workers, forbidOnly, retries, reporter, use, webServer, projects };
