import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { oldSitePort } from "./tests/e2e/support/parity-ports";

// The design-parity config. It is not part of `test:quick` or CI: `ayokoding-web-fe-e2e:test:e2e:design-parity`
// runs it under HIPPO. Playwright owns both servers, starts them one after the other, never reuses a listener, and
// stops them at the end. The old app runs its dev server with no generator pass; the new app runs the built binary
// on the real corpus.
const workspaceRoot = path.resolve(__dirname, "../..");
// The old app's port: DESIGN_PARITY_OLD_PORT, default 3101. The harness reads the same value for its origin.
const oldPort = oldSitePort(process.env.DESIGN_PARITY_OLD_PORT);
// The error mode (P6P-04, D28) starts the old app with a content directory that does not exist, and the new app with
// the unavailable-catalog fixture, so both answer their error page. Every other mode starts both sites as usual.
const errorMode = process.env.DESIGN_PARITY_MODE === "error";
const missingContentDir = path.join(workspaceRoot, "local-tmp", "design-parity-missing-content");

export default defineConfig({
  testDir: "tests/e2e/design",
  // Each capture is a full-page render of a dev server page on first request, so one comparison can take many seconds.
  timeout: 300000,
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: "list",
  use: {
    trace: "off",
  },
  webServer: [
    {
      // Next.js exits with code 1 on some starts to show its upgrade reminder, and the plan's recipe retries the same
      // start. The retry repeats the start command up to three times; it is not a test retry.
      command: `for attempt in 1 2 3; do node ../../scripts/next-with-port.mjs dev --env AYOKODING_WWW_PORT --default ${oldPort} && exit 0; done; exit 1`,
      // Error mode has no content, so /en answers 404, which Playwright never accepts as ready. The root path answers
      // a redirect without reading content, and Playwright accepts it. A port check here was ready on the first start,
      // which exits on the upgrade reminder before it serves, so the first error cell hit ERR_EMPTY_RESPONSE.
      ...(errorMode ? { url: `http://localhost:${oldPort}/` } : { url: `http://localhost:${oldPort}/en` }),
      cwd: path.join(workspaceRoot, "apps/ayokoding-www"),
      reuseExistingServer: false,
      timeout: 300000,
      env: {
        AYOKODING_WWW_PORT: String(oldPort),
        ...(errorMode ? { AYOKODING_WEB_CONTENT_DIR: missingContentDir } : {}),
      },
    },
    {
      command: errorMode
        ? "apps/ayokoding-web/dist/ayokoding-web --fixture unavailable-catalog"
        : "apps/ayokoding-web/dist/ayokoding-web",
      // The error mode's servers answer 500 on /en, so readiness is the listening port there.
      ...(errorMode ? { port: 3191 } : { url: "http://localhost:3191/en" }),
      cwd: workspaceRoot,
      reuseExistingServer: false,
      timeout: 30000,
      env: { AYOKODING_WEB_PORT: "3191" },
    },
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
