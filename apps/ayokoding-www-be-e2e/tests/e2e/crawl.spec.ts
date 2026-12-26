// Ordinary specs of the URL compatibility crawler, run against a node:http stub on a free loopback port that this file
// starts and closes. The stub counts every request per path, so each spec proves how many attempts an address received.
// No spec sleeps, retries, or skips.

import http from "node:http";
import { expect, test } from "@playwright/test";
import type { FetchOnce, Inventory, Reply, RequestFetch } from "./support/crawl";
import {
  crawlBudgetMs,
  crawlConcurrency,
  crawlFetchOnce,
  crawlInventory,
  crawlPlannedRequestMs,
  crawlRequestTimeoutMs,
  crawlSetupAllowanceMs,
  crawlSitemap,
  crawlTestTimeoutMs,
  inventoryStartCount,
  knownOldSiteDeadEnds,
  liveCrawlConcurrency,
  maxCrawlConcurrency,
  maxRedirectHops,
  parseInventory,
  sitemapStartCount,
} from "./support/crawl";
import { resolveSiteOrigin } from "./support/origin";
import { freePort } from "./support/servers";

const FIRST_ATTEMPT_ADDRESS_COUNT = 3;
const TEMPORARY_REDIRECT_STATUS = 307;
const PATTERN_EXPANDED_ADDRESS_COUNT = 7;
const PATTERN_ROOT_ONLY_ADDRESS_COUNT = 2;
const SMALL_INVENTORY_ADDRESS_COUNT = 4;
const REQUESTED_HIGH_CONCURRENCY = 20;
const EXPECTED_MAX_CONCURRENCY = 8;
const CONCURRENCY_FIXTURE_URL_COUNT = 40;
const EXPECTED_LIVE_CONCURRENCY = 4;
const EXPECTED_SITEMAP_ENTRY_COUNT = 200;
const SITEMAP_FAILURE_FIXTURE_CHECKED_COUNT = 3;
const EXPECTED_FETCH_DEADLINE_MS = 10_000;
const ONE_FULL_BATCH_URL_COUNT = 8;
const TWO_BATCH_URL_COUNT = 9;
const EXPECTED_TWO_BATCH_ROUNDS = 2;
const REFERENCE_LIVE_URL_COUNT = 2543;
const EXPECTED_REFERENCE_MAX_BATCH_ROUNDS = 318;
const CONCURRENCY_CLAMP_URL_COUNT = 64;
const UNREASONABLE_CONCURRENCY = 1000;
const ZERO_CONCURRENCY_URL_COUNT = 5;
const REFERENCE_LOCAL_URL_COUNT = 3291;
const EXPECTED_REFERENCE_LOCAL_TIMEOUT_MS = 133_000;
const EXPECTED_REFERENCE_LIVE_TIMEOUT_MS = 348_000;
const GROWN_LIVE_URL_COUNT = 3469;
const EXPECTED_GROWN_LIVE_TIMEOUT_MS = 464_000;
const CUSTOM_PLANNED_REQUEST_MS = 250;
const TWO_FULL_BATCH_URL_COUNT = 16;
const EXPECTED_CUSTOM_TWO_ROUND_MS = 500;
const EXPECTED_INVENTORY_START_COUNT = 3;
const EXPECTED_SITEMAP_START_COUNT = 2;

type IncomingMessage = http.IncomingMessage;
type ServerResponse = http.ServerResponse;

const HTTP_STATUS_PERMANENT_REDIRECT = 308;
const HTTP_STATUS_NOT_FOUND = 404;
const HTTP_STATUS_INTERNAL_SERVER_ERROR = 500;

// Route is how the stub answers one path. `drop` ends the connection without an answer.
interface Route {
  readonly status: number;
  readonly location?: string;
  readonly drop?: boolean;
}

interface Stub {
  readonly port: number;
  readonly hits: ReadonlyMap<string, number>;
  readonly stats: Readonly<{ inFlight: number; maxInFlight: number }>;
  readonly close: () => Promise<void>;
}

type StubRequest = Readonly<Pick<IncomingMessage, "url">> & {
  readonly socket: Readonly<Pick<IncomingMessage["socket"], "destroy">>;
};
type StubResponse = Readonly<Pick<ServerResponse, "writeHead" | "end">>;
type CrawlResponse = Readonly<Pick<IncomingMessage, "resume" | "statusCode">> & {
  readonly headers: Readonly<Pick<IncomingMessage["headers"], "location">>;
};

// The `startStub` helper listens on a free loopback port. With holdUntilInFlight set, each response waits until that many requests
// are in flight at once, then every held response is released and later requests answer at once.
async function startStub(routes: Readonly<Record<string, Route>>, holdUntilInFlight?: number): Promise<Stub> {
  const port = await freePort();
  const hits = new Map<string, number>();
  const stats = { inFlight: 0, maxInFlight: 0 };
  const held: (() => void)[] = [];
  let released = false;
  const server = http.createServer((req: StubRequest, res: StubResponse) => {
    const address = req.url ?? "/";
    hits.set(address, (hits.get(address) ?? 0) + 1);
    stats.inFlight += 1;
    stats.maxInFlight = Math.max(stats.maxInFlight, stats.inFlight);
    const send = (): void => {
      stats.inFlight -= 1;
      const route = routes[address] ?? { status: 404 };
      if (route.drop === true) {
        req.socket.destroy();
        return;
      }
      res.writeHead(
        route.status,
        route.location !== undefined && route.location !== "" ? { location: route.location } : {},
      );
      res.end();
    };
    if (holdUntilInFlight === undefined || released) {
      send();
      return;
    }
    held.push(send);
    if (stats.inFlight >= holdUntilInFlight) {
      released = true;
      for (const release of held.splice(0)) {
        release();
      }
    }
  });
  await new Promise<void>((resolve) => {
    server.listen(port, "127.0.0.1", resolve);
  });
  return {
    port,
    hits,
    stats,
    close: async () => {
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) => {
        server.close((error: Readonly<Error> | undefined) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    },
  };
}

// The `fetchOnceAt` helper performs one GET over a fresh connection per call, with redirects not followed.
function fetchOnceAt(port: number): FetchOnce {
  return async (address) =>
    new Promise<Reply>((resolve, reject) => {
      const request = http.get({ host: "127.0.0.1", port, path: address, agent: false }, (response: CrawlResponse) => {
        response.resume();
        resolve({ status: response.statusCode ?? 0, location: response.headers.location ?? "" });
      });
      request.on("error", reject);
    });
}

// The `inventoryOf` helper builds an inventory through parseInventory, so every spec also runs the real parser.
function inventoryOf(part: Partial<Inventory>): Inventory {
  return parseInventory(JSON.stringify({ sourceRevision: "spec", urls: [], redirects: [], ...part }));
}

// The `hitsOf` helper returns how many requests a path received, zero when none.
function hitsOf(stub: Readonly<{ hits: Readonly<Pick<Stub["hits"], "get">> }>, address: string): number {
  return stub.hits.get(address) ?? 0;
}

// The `chainRoutes` helper answers `from`, `from+1`, ... with permanent redirects for `hops` hops, then 200 at the last address.
function chainRoutes(prefix: string, hops: number): Record<string, Route> {
  const routes: Record<string, Route> = {};
  for (let hop = 0; hop < hops; hop += 1) {
    routes[`${prefix}${hop}`] = { status: 308, location: `${prefix}${hop + 1}` };
  }
  routes[`${prefix}${hops}`] = { status: 200 };
  return routes;
}

test("parseInventory reads the three fields and rejects a file without them", () => {
  expect(parseInventory(JSON.stringify({ sourceRevision: "r", urls: ["/en"], redirects: [] }))).toEqual({
    sourceRevision: "r",
    urls: ["/en"],
    redirects: [],
  });
  expect(() => parseInventory(JSON.stringify({ sourceRevision: "r", urls: [] }))).toThrow();
});

test("each address gets one attempt: a 500 and a dropped connection are requested once and reported", async () => {
  const stub = await startStub({
    "/ok": { status: 200 },
    "/boom": { status: 500 },
    "/drop": { status: 200, drop: true },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({ urls: ["/ok", "/boom", "/drop"] }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    expect(report.checked).toBe(FIRST_ATTEMPT_ADDRESS_COUNT);
    expect(report.failures.map((failure) => failure.url).toSorted()).toEqual(["/boom", "/drop"]);
    expect(report.failures.find((failure) => failure.url === "/boom")?.status).toBe(HTTP_STATUS_INTERNAL_SERVER_ERROR);
    expect(hitsOf(stub, "/ok")).toBe(1);
    expect(hitsOf(stub, "/boom")).toBe(1);
    expect(hitsOf(stub, "/drop")).toBe(1);
  } finally {
    await stub.close();
  }
});

test("a 404 fails the address", async () => {
  const stub = await startStub({ "/missing": { status: 404 } });
  try {
    const report = await crawlInventory(
      inventoryOf({ urls: ["/missing"] }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    expect(report.failures.map((failure) => [failure.url, failure.status])).toEqual([
      ["/missing", HTTP_STATUS_NOT_FOUND],
    ]);
  } finally {
    await stub.close();
  }
});

test("a redirect loop fails and no request follows the loop", async () => {
  const stub = await startStub({
    "/loop-a": { status: 308, location: "/loop-b" },
    "/loop-b": { status: 308, location: "/loop-a" },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({ urls: ["/loop-a"] }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    expect(report.failures.map((failure) => failure.url)).toEqual(["/loop-a"]);
    expect(hitsOf(stub, "/loop-a")).toBe(1);
    expect(hitsOf(stub, "/loop-b")).toBe(1);
  } finally {
    await stub.close();
  }
});

test("a chain of six permanent redirects fails and its sixth target is never requested", async () => {
  const stub = await startStub(chainRoutes("/hop", maxRedirectHops + 1));
  try {
    const report = await crawlInventory(inventoryOf({ urls: ["/hop0"] }), fetchOnceAt(stub.port), maxCrawlConcurrency);
    expect(report.failures.map((failure) => failure.url)).toEqual(["/hop0"]);
    for (let hop = 0; hop <= maxRedirectHops; hop += 1) {
      expect(hitsOf(stub, `/hop${hop}`)).toBe(1);
    }
    expect(hitsOf(stub, `/hop${maxRedirectHops + 1}`)).toBe(0);
  } finally {
    await stub.close();
  }
});

test("a temporary 307 first hop from a literal source fails", async () => {
  const stub = await startStub({
    "/old": { status: 307, location: "/new" },
    "/new": { status: 200 },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({ urls: [], redirects: [{ source: "/old", status: 308, location: "/new" }] }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    const failure = report.failures.find((item) => item.url === "/old");
    expect(failure?.firstStatus).toBe(TEMPORARY_REDIRECT_STATUS);
  } finally {
    await stub.close();
  }
});

test("a literal source whose first hop names another Location fails", async () => {
  const stub = await startStub({
    "/old": { status: 308, location: "/elsewhere" },
    "/elsewhere": { status: 200 },
    "/new": { status: 200 },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({ urls: [], redirects: [{ source: "/old", status: 308, location: "/new" }] }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    expect(report.failures.map((failure) => failure.url)).toEqual(["/old"]);
  } finally {
    await stub.close();
  }
});

test("a pattern source requests its bare root and two sample sub-paths, and no more", async () => {
  const stub = await startStub({
    "/blog": { status: 308, location: "/posts" },
    "/blog/a": { status: 308, location: "/posts/a" },
    "/blog/b": { status: 308, location: "/posts/b" },
    "/blog/c": { status: 308, location: "/posts/c" },
    "/posts": { status: 200 },
    "/posts/a": { status: 200 },
    "/posts/b": { status: 200 },
    "/posts/c": { status: 200 },
    "/other": { status: 200 },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({
        urls: ["/other", "/posts/a", "/posts/b", "/posts/c"],
        redirects: [{ source: "/blog/:path*", status: 308, location: "/posts/:path*" }],
      }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    // Four urls, the bare root, and the two sample sub-paths.
    expect(report.checked).toBe(PATTERN_EXPANDED_ADDRESS_COUNT);
    expect(report.failures).toEqual([]);
    const blogHits = [...stub.hits.keys()].filter((address) => address.startsWith("/blog")).toSorted();
    expect(blogHits).toEqual(["/blog", "/blog/a", "/blog/b"]);
  } finally {
    await stub.close();
  }
});

test("a pattern source with no sample urls requests only its bare root", async () => {
  const stub = await startStub({
    "/blog": { status: 308, location: "/posts" },
    "/posts": { status: 200 },
    "/other": { status: 200 },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({
        urls: ["/other"],
        redirects: [{ source: "/blog/:path*", status: 308, location: "/posts/:path*" }],
      }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    expect(report.checked).toBe(PATTERN_ROOT_ONLY_ADDRESS_COUNT);
    expect(report.failures).toEqual([]);
    const blogHits = [...stub.hits.keys()].filter((address) => address.startsWith("/blog")).toSorted();
    expect(blogHits).toEqual(["/blog"]);
  } finally {
    await stub.close();
  }
});

test("a clean run over a small inventory passes with the exact checked count", async () => {
  const stub = await startStub({
    ...chainRoutes("/c", maxRedirectHops),
    "/en": { status: 200 },
    "/en/a": { status: 200 },
    "/old": { status: 308, location: "/en/a" },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({
        urls: ["/en", "/en/a", "/c0"],
        redirects: [{ source: "/old", status: 308, location: "/en/a" }],
      }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    // Starts: /en, /en/a, /c0 (a chain of exactly maxRedirectHops permanent redirects), and /old.
    expect(report.checked).toBe(SMALL_INVENTORY_ADDRESS_COUNT);
    expect(report.failures).toEqual([]);
  } finally {
    await stub.close();
  }
});

test("concurrency never exceeds 8 in flight, even when 20 is requested", async () => {
  const urls = Array.from({ length: 40 }, (_, index) => `/u${index}`);
  const routes: Record<string, Route> = {};
  for (const url of urls) {
    routes[url] = { status: 200 };
  }
  const stub = await startStub(routes, maxCrawlConcurrency);
  try {
    const report = await crawlInventory(inventoryOf({ urls }), fetchOnceAt(stub.port), REQUESTED_HIGH_CONCURRENCY);
    expect(maxCrawlConcurrency).toBe(EXPECTED_MAX_CONCURRENCY);
    expect(report.checked).toBe(CONCURRENCY_FIXTURE_URL_COUNT);
    expect(report.failures).toEqual([]);
    expect(stub.stats.maxInFlight).toBe(maxCrawlConcurrency);
  } finally {
    await stub.close();
  }
});

test("liveCrawlConcurrency is 4, a BASE_URL run requests it, and a local run keeps the maximum of 8", () => {
  expect(liveCrawlConcurrency).toBe(EXPECTED_LIVE_CONCURRENCY);
  expect(crawlConcurrency("https://www.ayokoding.com")).toBe(liveCrawlConcurrency);
  expect(crawlConcurrency()).toBe(maxCrawlConcurrency);
  expect(crawlConcurrency("")).toBe(maxCrawlConcurrency);
});

test("a BASE_URL crawl keeps exactly four requests in flight", async () => {
  const urls = Array.from({ length: 40 }, (_, index) => `/u${index}`);
  const routes: Record<string, Route> = {};
  for (const url of urls) {
    routes[url] = { status: 200 };
  }
  const stub = await startStub(routes, liveCrawlConcurrency);
  try {
    const report = await crawlInventory(
      inventoryOf({ urls }),
      fetchOnceAt(stub.port),
      crawlConcurrency("https://www.ayokoding.com"),
    );
    expect(report.checked).toBe(CONCURRENCY_FIXTURE_URL_COUNT);
    expect(report.failures).toEqual([]);
    expect(stub.stats.maxInFlight).toBe(liveCrawlConcurrency);
  } finally {
    await stub.close();
  }
});

test("a local crawl keeps exactly eight requests in flight", async () => {
  const urls = Array.from({ length: 40 }, (_, index) => `/u${index}`);
  const routes: Record<string, Route> = {};
  for (const url of urls) {
    routes[url] = { status: 200 };
  }
  const stub = await startStub(routes, maxCrawlConcurrency);
  try {
    const report = await crawlInventory(inventoryOf({ urls }), fetchOnceAt(stub.port), crawlConcurrency());
    expect(report.checked).toBe(CONCURRENCY_FIXTURE_URL_COUNT);
    expect(report.failures).toEqual([]);
    expect(stub.stats.maxInFlight).toBe(maxCrawlConcurrency);
  } finally {
    await stub.close();
  }
});

test("the sitemap check passes 200 entries, each requested once", async () => {
  const paths = Array.from({ length: 200 }, (_, index) => `/en/page-${index}`);
  const routes: Record<string, Route> = {};
  for (const path of paths) {
    routes[path] = { status: 200 };
  }
  const stub = await startStub(routes);
  try {
    const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset>${paths
      .map((path) => `<url><loc>https://example.test${path}</loc></url>`)
      .join("")}</urlset>`;
    const report = await crawlSitemap(xml, fetchOnceAt(stub.port), maxCrawlConcurrency);
    expect(report.checked).toBe(EXPECTED_SITEMAP_ENTRY_COUNT);
    expect(report.failures).toEqual([]);
    expect([...stub.hits.values()].reduce((sum, count) => sum + count, 0)).toBe(EXPECTED_SITEMAP_ENTRY_COUNT);
  } finally {
    await stub.close();
  }
});

test("the sitemap check fails a 308 entry and a 404 entry, and does not follow the redirect", async () => {
  const stub = await startStub({
    "/en/ok": { status: 200 },
    "/en/moved": { status: 308, location: "/en/target" },
    "/en/target": { status: 200 },
  });
  try {
    const xml = `<urlset>
      <url><loc>https://example.test/en/ok</loc></url>
      <url><loc>https://example.test/en/moved</loc></url>
      <url><loc>https://example.test/en/gone</loc></url>
    </urlset>`;
    const report = await crawlSitemap(xml, fetchOnceAt(stub.port), maxCrawlConcurrency);
    expect(report.checked).toBe(SITEMAP_FAILURE_FIXTURE_CHECKED_COUNT);
    expect(
      report.failures
        .map((failure) => [failure.url, failure.status] as const)
        .toSorted((left, right) => String(left).localeCompare(String(right))),
    ).toEqual([
      ["/en/gone", HTTP_STATUS_NOT_FOUND],
      ["/en/moved", HTTP_STATUS_PERMANENT_REDIRECT],
    ]);
    expect(hitsOf(stub, "/en/target")).toBe(0);
  } finally {
    await stub.close();
  }
});

// The two known previous-site dead ends are bare roots of `/:path*` rows. Each chain takes a correct first hop, then ends 404
// at the address the allowlist records.
const conceptsRoot = "/en/learn/software-engineering/infrastructure/concepts";
const conceptsTarget = "/en/learn/software-engineering/infrastructure/by-concept";
const legacyConceptsTarget = "/en/learn/legacy/software-engineering/infrastructure/by-concept";
const conceptsPattern = { source: `${conceptsRoot}/:path*`, status: 308, location: `${conceptsTarget}/:path*` };

test("a known dead end passes when its first hop is correct and its chain ends 404 at the recorded address", async () => {
  const stub = await startStub({
    [conceptsRoot]: { status: 308, location: conceptsTarget },
    [conceptsTarget]: { status: 308, location: legacyConceptsTarget },
    [legacyConceptsTarget]: { status: 404 },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({ redirects: [conceptsPattern] }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    expect(report.checked).toBe(1);
    expect(report.failures).toEqual([]);
  } finally {
    await stub.close();
  }
});

test("a known dead end that ends 404 at another address fails", async () => {
  const elsewhere = "/en/learn/legacy/elsewhere";
  const stub = await startStub({
    [conceptsRoot]: { status: 308, location: conceptsTarget },
    [conceptsTarget]: { status: 308, location: elsewhere },
    [elsewhere]: { status: 404 },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({ redirects: [conceptsPattern] }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    expect(report.failures.map((failure) => [failure.url, failure.status])).toEqual([
      [conceptsRoot, HTTP_STATUS_NOT_FOUND],
    ]);
  } finally {
    await stub.close();
  }
});

test("a known dead end whose first hop is wrong fails even when it ends 404", async () => {
  const stub = await startStub({
    [conceptsRoot]: { status: 308, location: "/en/learn/elsewhere" },
    "/en/learn/elsewhere": { status: 308, location: legacyConceptsTarget },
    [legacyConceptsTarget]: { status: 404 },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({ redirects: [conceptsPattern] }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    expect(report.failures.map((failure) => failure.url)).toEqual([conceptsRoot]);
  } finally {
    await stub.close();
  }
});

test("a known dead end that now answers 200 fails as a stale entry", async () => {
  const stub = await startStub({
    [conceptsRoot]: { status: 308, location: conceptsTarget },
    [conceptsTarget]: { status: 200 },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({ redirects: [conceptsPattern] }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    expect(report.failures.map((failure) => failure.url)).toEqual([conceptsRoot]);
    expect(report.failures[0]?.reason).toContain("stale");
  } finally {
    await stub.close();
  }
});

test("a known dead end that ends in a 500 fails", async () => {
  const stub = await startStub({
    [conceptsRoot]: { status: 308, location: conceptsTarget },
    [conceptsTarget]: { status: 308, location: legacyConceptsTarget },
    [legacyConceptsTarget]: { status: 500 },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({ redirects: [conceptsPattern] }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    expect(report.failures.map((failure) => [failure.url, failure.status])).toEqual([
      [conceptsRoot, HTTP_STATUS_INTERNAL_SERVER_ERROR],
    ]);
  } finally {
    await stub.close();
  }
});

test("a 404 that is not on the allowlist fails", async () => {
  const stub = await startStub({
    "/en/learn/unlisted": { status: 308, location: "/en/learn/legacy/unlisted" },
    "/en/learn/legacy/unlisted": { status: 404 },
  });
  try {
    const report = await crawlInventory(
      inventoryOf({
        redirects: [{ source: "/en/learn/unlisted/:path*", status: 308, location: "/en/learn/legacy/unlisted/:path*" }],
      }),
      fetchOnceAt(stub.port),
      maxCrawlConcurrency,
    );
    expect(report.failures.map((failure) => [failure.url, failure.status])).toEqual([
      ["/en/learn/unlisted", HTTP_STATUS_NOT_FOUND],
    ]);
  } finally {
    await stub.close();
  }
});

test("the allowlist holds the two real known dead ends, each with its recorded final address", () => {
  expect(knownOldSiteDeadEnds).toEqual({
    [conceptsRoot]: legacyConceptsTarget,
    "/en/learn/software-engineering/infrastructure/concepts/how-to":
      "/en/learn/legacy/software-engineering/infrastructure/by-example",
  });
});

test("an empty sitemap is an error and makes no request", async () => {
  const calls: string[] = [];
  const never: FetchOnce = async (address) => {
    calls.push(address);
    throw new Error("no request expected");
  };
  await expect(crawlSitemap("<urlset></urlset>", never, maxCrawlConcurrency)).rejects.toThrow();
  expect(calls).toEqual([]);
});

test("an unparseable sitemap is an error and makes no request", async () => {
  const calls: string[] = [];
  const never: FetchOnce = async (address) => {
    calls.push(address);
    throw new Error("no request expected");
  };
  await expect(crawlSitemap("<html><body>not a sitemap</body></html>", never, maxCrawlConcurrency)).rejects.toThrow();
  expect(calls).toEqual([]);
});

// BASE_URL-mode budget and origin. Each spec is pure or uses a stub fetch, so none needs the network.

test("crawlFetchOnce makes one GET per call with redirects off and the per-request bound", async () => {
  const calls: { url: string; options: { method: string; maxRedirects: number; timeout: number } }[] = [];
  const fetchOne: RequestFetch = async (url, options) => {
    calls.push({ url, options });
    return {
      status: () => HTTP_STATUS_PERMANENT_REDIRECT,
      headers: () => ({ location: "/en/next" }),
      dispose: async () => {
        /* The in-memory response does not own a network resource. */
      },
    };
  };
  const once = crawlFetchOnce(fetchOne);
  expect(await once("/en/old")).toEqual({ status: 308, location: "/en/next" });
  expect(calls).toEqual([
    { url: "/en/old", options: { method: "GET", maxRedirects: 0, timeout: crawlRequestTimeoutMs } },
  ]);
  expect(crawlRequestTimeoutMs).toBe(EXPECTED_FETCH_DEADLINE_MS);
});

test("crawlFetchOnce hands a rejected fetch to the caller with no second attempt", async () => {
  let attempts = 0;
  const once = crawlFetchOnce(async () => {
    attempts += 1;
    throw new Error("socket hang up");
  });
  await expect(once("/en")).rejects.toThrow("socket hang up");
  expect(attempts).toBe(1);
});

test("crawlBudgetMs is the setup allowance plus one planned request per round of the clamped concurrency", () => {
  expect(crawlBudgetMs(0, EXPECTED_MAX_CONCURRENCY)).toBe(crawlSetupAllowanceMs);
  expect(crawlBudgetMs(1, EXPECTED_MAX_CONCURRENCY)).toBe(crawlSetupAllowanceMs + crawlPlannedRequestMs);
  expect(crawlBudgetMs(ONE_FULL_BATCH_URL_COUNT, EXPECTED_MAX_CONCURRENCY)).toBe(
    crawlSetupAllowanceMs + crawlPlannedRequestMs,
  );
  expect(crawlBudgetMs(TWO_BATCH_URL_COUNT, EXPECTED_MAX_CONCURRENCY)).toBe(
    crawlSetupAllowanceMs + EXPECTED_TWO_BATCH_ROUNDS * crawlPlannedRequestMs,
  );
  expect(crawlBudgetMs(REFERENCE_LIVE_URL_COUNT, maxCrawlConcurrency)).toBe(
    crawlSetupAllowanceMs + EXPECTED_REFERENCE_MAX_BATCH_ROUNDS * crawlPlannedRequestMs,
  );
  expect(crawlBudgetMs(CONCURRENCY_CLAMP_URL_COUNT, UNREASONABLE_CONCURRENCY)).toBe(
    crawlBudgetMs(CONCURRENCY_CLAMP_URL_COUNT, maxCrawlConcurrency),
  );
  expect(crawlBudgetMs(ZERO_CONCURRENCY_URL_COUNT, 0)).toBe(
    crawlSetupAllowanceMs + ZERO_CONCURRENCY_URL_COUNT * crawlPlannedRequestMs,
  );
});

test("crawlTestTimeoutMs budgets a local and a BASE_URL run by its URL count, each at its own planned request time", () => {
  // Local: 30 s setup + ceil(3291 / 8) = 412 rounds x 250 ms.
  expect(crawlTestTimeoutMs(REFERENCE_LOCAL_URL_COUNT)).toBe(EXPECTED_REFERENCE_LOCAL_TIMEOUT_MS);
  expect(crawlTestTimeoutMs(REFERENCE_LOCAL_URL_COUNT, "")).toBe(EXPECTED_REFERENCE_LOCAL_TIMEOUT_MS);
  // BASE_URL: 30 s setup + ceil(2543 / 4) = 636 rounds x 500 ms at the live concurrency of 4.
  expect(crawlTestTimeoutMs(REFERENCE_LIVE_URL_COUNT, "https://www.ayokoding.com")).toBe(
    EXPECTED_REFERENCE_LIVE_TIMEOUT_MS,
  );
  // BASE_URL inventory: 30 s setup + ceil(3469 / 4) = 868 rounds x 500 ms.
  expect(crawlTestTimeoutMs(GROWN_LIVE_URL_COUNT, "https://www.ayokoding.com")).toBe(EXPECTED_GROWN_LIVE_TIMEOUT_MS);
  expect(crawlTestTimeoutMs(REFERENCE_LIVE_URL_COUNT, "https://www.ayokoding.com")).toBe(
    crawlBudgetMs(REFERENCE_LIVE_URL_COUNT, liveCrawlConcurrency),
  );
});

test("crawlBudgetMs takes the planned request time as its third argument", () => {
  expect(crawlBudgetMs(ONE_FULL_BATCH_URL_COUNT, EXPECTED_MAX_CONCURRENCY, CUSTOM_PLANNED_REQUEST_MS)).toBe(
    crawlSetupAllowanceMs + CUSTOM_PLANNED_REQUEST_MS,
  );
  expect(crawlBudgetMs(TWO_FULL_BATCH_URL_COUNT, EXPECTED_MAX_CONCURRENCY, CUSTOM_PLANNED_REQUEST_MS)).toBe(
    crawlSetupAllowanceMs + EXPECTED_CUSTOM_TWO_ROUND_MS,
  );
});

test("the inventory and sitemap start counts match the addresses each crawl requests", () => {
  const inventory = inventoryOf({
    urls: ["/en", "/en/browse"],
    redirects: [{ source: "/old", status: 308, location: "/en" }],
  });
  expect(inventoryStartCount(inventory)).toBe(EXPECTED_INVENTORY_START_COUNT);
  const xml =
    "<urlset><url><loc>https://www.ayokoding.com/en</loc></url><url><loc>https://www.ayokoding.com/en/browse</loc></url></urlset>";
  expect(sitemapStartCount(xml)).toBe(EXPECTED_SITEMAP_START_COUNT);
});

test("resolveSiteOrigin names the BASE_URL origin when no site URL is set, without a trailing slash", () => {
  expect(resolveSiteOrigin({ BASE_URL: "https://www.ayokoding.com/" })).toBe("https://www.ayokoding.com");
  expect(resolveSiteOrigin({ BASE_URL: "https://www.ayokoding.com" })).toBe("https://www.ayokoding.com");
  expect(
    resolveSiteOrigin({ BASE_URL: "https://www.ayokoding.com", AYOKODING_WEB_SITE_URL: "http://localhost:3191" }),
  ).toBe("http://localhost:3191");
  expect(resolveSiteOrigin({})).toBe("http://localhost:3191");
  expect(resolveSiteOrigin({ BASE_URL: "" })).toBe("http://localhost:3191");
});
