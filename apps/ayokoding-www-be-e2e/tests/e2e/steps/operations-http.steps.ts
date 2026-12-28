// Operational endpoint steps over HTTP for the HTTP boundary adapter: the liveness and readiness probes and the shutdown
// contract of operational-readiness.feature. A scenario that stops the app starts its own copy of the built binary, so
// the shared server on port 3191 is never signalled.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, HTTP_STATUS_SERVICE_UNAVAILABLE, bodyOf, headerOf, statusOf } from "#support/http";
import { siteOrigin } from "#support/origin";
import { beginSlowRequest, startOwnedBinary } from "#support/servers";
import { stateFor, trackOwned } from "#support/state";

type SpawnedBinary = Awaited<ReturnType<typeof startOwnedBinary>>;
type SlowRequest = Awaited<ReturnType<typeof beginSlowRequest>>;

const { Given, When, Then } = createBdd();

interface RequestFixtures {
  readonly request: object;
}

// Behaviour corpus binding (contract C13). The HTTP home runs the operations readiness feature against the real corpus.
// @scenario specs/apps/ayokoding/www/behaviours/operations/operational-readiness.feature: Liveness answers while the app serves
// @scenario specs/apps/ayokoding/www/behaviours/operations/operational-readiness.feature: Readiness answers when the content is loaded
// @scenario specs/apps/ayokoding/www/behaviours/operations/operational-readiness.feature: The readiness route answers 503 from the moment shutdown starts
// @scenario specs/apps/ayokoding/www/behaviours/operations/operational-readiness.feature: A request in progress when SIGTERM arrives completes before the process exits
// @scenario specs/apps/ayokoding/www/behaviours/operations/operational-readiness.feature: The process exits with status 0 within the 25-second shutdown budget
// @scenario specs/apps/ayokoding/www/behaviours/operations/operational-readiness.feature: The liveness and readiness routes carry the headers too and expose no extra information

// The large vendored script the app serves in full, so a request for it is still being written when a shutdown starts.
const LARGE_ASSET_ROUTE = "/assets/vendor/mermaid/mermaid.min.js";
const DEADLINE_MS = 10_000;
const POLL_MS = 10;
const MS_PER_SECOND = 1000;
const SERVER_SOFTWARE_HEADERS = ["server", "x-powered-by"];
const CRLF = "\r\n";
const HEADER_END = CRLF + CRLF;
const HEX_RADIX = 16;
const NOT_FOUND = -1;
const NO_ANSWER = 0;

// The app process each scenario starts for its shutdown, and the request in progress against it.
const appRuns = new WeakMap<object, SpawnedBinary>();
const inFlight = new WeakMap<object, SlowRequest>();

async function appFor(request: object): Promise<SpawnedBinary> {
  const existing = appRuns.get(request);
  if (existing !== undefined) {
    return existing;
  }
  const app = await startOwnedBinary({ AYOKODING_WEB_SITE_URL: siteOrigin });
  appRuns.set(request, app);
  trackOwned(request, { port: app.port, close: app.close });
  return app;
}

// The `dechunk` helper returns the payload of a chunked body, or null when the body ends before its last chunk.
function dechunk(raw: string): string | null {
  const parts: string[] = [];
  let offset = 0;
  while (offset < raw.length) {
    const lineEnd = raw.indexOf(CRLF, offset);
    if (lineEnd === NOT_FOUND) {
      return null;
    }
    const size = Number.parseInt(raw.slice(offset, lineEnd).split(";")[0] ?? "", HEX_RADIX);
    if (!Number.isInteger(size) || size < 0) {
      return null;
    }
    offset = lineEnd + CRLF.length;
    if (size === 0) {
      return raw.slice(offset) === CRLF ? parts.join("") : null;
    }
    const next = offset + size;
    if (raw.slice(next, next + CRLF.length) !== CRLF) {
      return null;
    }
    parts.push(raw.slice(offset, next));
    offset = next + CRLF.length;
  }
  return null;
}

// The `answerOf` helper returns the status a fresh request to url receives, or 0 when nothing answers.
async function answerOf(url: string): Promise<number> {
  try {
    const response = await globalThis.fetch(url, { headers: { connection: "close" }, redirect: "manual" });
    await response.text().catch(() => {
      // Only the status is read, so a body that fails to finish has no bearing on the answer.
    });
    return response.status;
  } catch {
    return NO_ANSWER;
  }
}

// The `waitUntilRefused` helper polls until nothing accepts connections at url, which means the listener has closed.
async function waitUntilRefused(url: string, deadline = Date.now() + DEADLINE_MS): Promise<void> {
  if ((await answerOf(url)) === NO_ANSWER) {
    return;
  }
  if (Date.now() > deadline) {
    throw new Error(`the listener at ${url} is still open after SIGTERM`);
  }
  await new Promise<void>((resolve) => {
    globalThis.setTimeout(resolve, POLL_MS);
  });
  return waitUntilRefused(url, deadline);
}

Then("the response status is 200", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
});

Then("the response status is 503", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_SERVICE_UNAVAILABLE);
});

Then("the response body is {string}", async ({ request }: RequestFixtures, want: string) => {
  expect(bodyOf(request)).toBe(want);
});

Then("the response names no server software", async ({ request }: RequestFixtures) => {
  for (const name of SERVER_SOFTWARE_HEADERS) {
    expect(headerOf(request, name), `response header ${name}`).toBe("");
  }
});

Given(
  "a visitor has begun a request for a large asset that is still in progress",
  async ({ request }: RequestFixtures) => {
    const app = await appFor(request);
    inFlight.set(request, await beginSlowRequest(app.port, LARGE_ASSET_ROUTE));
  },
);

When("SIGTERM arrives", async ({ request }: RequestFixtures) => {
  const app = await appFor(request);
  app.terminate();
  await waitUntilRefused(app.url);
});

When("the visitor finishes the request", async ({ request }: RequestFixtures) => {
  const run = inFlight.get(request);
  if (run === undefined) {
    throw new Error("no request is in progress");
  }
  inFlight.delete(request);
  const raw = await run.finish();
  const split = raw.indexOf(HEADER_END);
  expect(split, "the answer has a header block").toBeGreaterThan(NOT_FOUND);
  const [statusLine = "", ...headerLines] = raw.slice(0, split).split(CRLF);
  const headers: Record<string, string> = {};
  for (const line of headerLines) {
    const colon = line.indexOf(":");
    headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
  }
  const framed = raw.slice(split + HEADER_END.length);
  const chunked = /\bchunked\b/iu.test(headers["transfer-encoding"] ?? "");
  const payload = chunked ? dechunk(framed) : framed;
  // The body must be whole: a short body is an answer cut off by the shutdown.
  expect(payload, "the body is whole").not.toBeNull();
  if (!chunked && headers["content-length"] !== undefined) {
    expect(framed.length, "body length").toBe(Number(headers["content-length"]));
  }
  const state = stateFor(request);
  state.status = Number(statusLine.split(" ")[1]);
  state.headers = headers;
  state.body = payload ?? framed;
});

Then(
  "a visitor requesting {string} does not receive status 200",
  async ({ request }: RequestFixtures, target: string) => {
    const app = appRuns.get(request);
    const base = app === undefined ? siteOrigin : app.url;
    expect(await answerOf(base + target), `${target} after SIGTERM`).not.toBe(HTTP_STATUS_OK);
  },
);

Then("the app exits with status 0 within {int} seconds", async ({ request }: RequestFixtures, seconds: number) => {
  const app = appRuns.get(request);
  if (app === undefined) {
    throw new Error("no app process ran");
  }
  let timer: ReturnType<typeof globalThis.setTimeout> | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = globalThis.setTimeout(() => {
      resolve("timeout");
    }, seconds * MS_PER_SECOND);
  });
  const outcome = await Promise.race([app.exited, timeout]);
  globalThis.clearTimeout(timer);
  expect(outcome, `app exit within ${seconds} seconds`).toBe(0);
});
