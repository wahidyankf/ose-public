import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";
import { browserEnv } from "./browser-fonts";
import { hostEnv } from "./tests/e2e/support/env";

// The browser boundary's one config. It binds every feature file under the corpus except the HTTP-only files: the nine
// the HTTP home binds (008), and the operations readiness file, which the be home binds. The server starts
// with no fixture selected, so it serves the real corpus.
// The Go server owns port 3191 for the acceptance suite. The binary under test is built by `ayokoding-www-fe-e2e:test:e2e`
// through its declared dependency on `ayokoding-www:build`, and Playwright always owns this server's lifecycle.
const workspaceRoot = path.resolve(__dirname, "../..");
const behaviours = path.join(workspaceRoot, "specs/apps/ayokoding/www/behaviours");

// The nine HTTP-only feature files (008), and the operations readiness file. The browser home excludes them by negated
// globs.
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

// BASE_URL names a server the caller started, such as the AyoKoding container. Then this config starts no server, and the
// scenarios and specs that container mode keeps run against that server. The exclusions below name what it leaves out.
// Unset, the config owns the 3191 server and runs everything, as before.
const baseUrl = process.env.BASE_URL;
const containerMode = baseUrl !== undefined && baseUrl !== "";

// Feature files that container mode leaves out, each with its reason. The default lane runs every one of them.
const CONTAINER_EXCLUDED_FEATURES: Readonly<Record<string, string>> = {
  "local-development/local-development.feature":
    "its scenarios spawn the binary on free ports to check its own ports and startup messages, and its htmx fragment scenario stays in the default lane only",
};
const containerExcludedFeatures = containerMode
  ? Object.keys(CONTAINER_EXCLUDED_FEATURES).map((file) => `!${path.join(behaviours, file)}`)
  : [];

// Bddgen generates the browser corpus specs below the project root. The ordinary specs in tests/e2e run under the
// specs-<browser> projects with their own testDir, because the BDD runtime resolves its config from the generated directory.
const testDir = defineBddConfig({
  featuresRoot: workspaceRoot,
  features: [path.join(behaviours, "**/*.feature"), ...httpOnlyFeatures, ...containerExcludedFeatures],
  // Fixture-owned scenarios run only on the parity fixture (playwright.fixture.config.ts), which selects the @fixture
  // tag. Every other scenario runs here on real-corpus witnesses.
  tags: "not @fixture",
  steps: "./tests/e2e/steps/**/*.steps.ts",
  outputDir: ".features-gen/fe-real-corpus",
});

// The `htmx-fragments.spec.ts` test moved to the HTTP home's fixture config: it asserts fixture content the real corpus lacks.
const specFiles = [
  "browser-progress.spec.ts",
  "design-fidelity.spec.ts",
  "font-environment.spec.ts",
  "lesson-breadcrumb.spec.ts",
  "lesson-chrome.spec.ts",
  "lesson-sequence.spec.ts",
  "section-children.spec.ts",
  "theme-contrast.spec.ts",
  "playwright-owned-server.spec.ts",
];

// Specs that only make sense when Playwright owns the 3191 server. Container mode (BASE_URL set) runs every other spec in
// specFiles; the default lane runs all of them, as before.
const CONTAINER_EXCLUDED_SPECS: Readonly<Record<string, string>> = {
  "playwright-owned-server.spec.ts":
    "asserts that Playwright starts its own Go server on port 3191 and never reuses a listener, which a container run never does",
};
const specFilesForTarget = containerMode ? specFiles.filter((spec) => !(spec in CONTAINER_EXCLUDED_SPECS)) : specFiles;

// The server answers every page with an ETag and `max-age=0, must-revalidate` (http-caching.feature). A second
// navigation to the same URL in one page, such as a Given and a When that both open a route, therefore sends a
// conditional request. Firefox reports that revalidation to Playwright as the server's 304, while Chromium and WebKit
// report the cached 200, so every `statusOf(page)` assertion after a repeat navigation saw 304
// (evidence/P6-Harness/e2e-304-diagnosis.md). This boundary asserts rendering, and the HTTP home pins caching, so
// Firefox runs with no HTTP cache and every navigation is a plain 200.
const firefoxNoCache: Readonly<{ firefoxUserPrefs: Readonly<Record<string, boolean>> }> = {
  firefoxUserPrefs: {
    "browser.cache.disk.enable": false,
    "browser.cache.memory.enable": false,
  },
};

// A browser names its device, so the table holds readonly values and the descriptor is looked up per project.
interface BrowserSpec {
  readonly name: string;
  readonly deviceName: keyof typeof devices;
  readonly launchOptions: Readonly<{ firefoxUserPrefs?: Readonly<Record<string, boolean>> }>;
}
const browsers: readonly BrowserSpec[] = [
  { name: "chromium", deviceName: "Desktop Chrome", launchOptions: {} },
  { name: "firefox", deviceName: "Desktop Firefox", launchOptions: firefoxNoCache },
  { name: "webkit", deviceName: "Desktop Safari", launchOptions: {} },
];

const isCI = Boolean(process.env.CI);

const { timeout, fullyParallel, workers, forbidOnly, retries, reporter, use, webServer, projects } = defineConfig({
  // Measured basis: the longest test took 2.8 s across three browsers (evidence/P3-E2E/fe-e2e-2.raw.txt). 15 s bounds a hang.
  timeout: 15_000,
  // One worker: progress, storage, and port-stub scenarios share origin state and loopback listeners, so they must not overlap.
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  // Zero retries everywhere: a failure is evidence, never flake to absorb.
  retries: 0,
  reporter: isCI ? [["list"], ["html"]] : "list",
  use: {
    baseURL: baseUrl ?? "http://localhost:3191",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer:
    baseUrl !== undefined && baseUrl !== ""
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
          },
        },
  projects: browsers.flatMap((browser: BrowserSpec) => [
    {
      name: `bdd-${browser.name}`,
      testDir,
      use: {
        ...devices[browser.deviceName],
        launchOptions: { ...browser.launchOptions, env: browserEnv(hostEnv(), __dirname) },
      },
    },
    {
      name: `specs-${browser.name}`,
      testDir: "tests/e2e",
      testMatch: specFilesForTarget,
      use: {
        ...devices[browser.deviceName],
        launchOptions: { ...browser.launchOptions, env: browserEnv(hostEnv(), __dirname) },
      },
    },
  ]),
});
export { timeout, fullyParallel, workers, forbidOnly, retries, reporter, use, webServer, projects };
