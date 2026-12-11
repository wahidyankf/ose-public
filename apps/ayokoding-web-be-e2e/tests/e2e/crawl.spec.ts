// Ordinary specs of the URL compatibility crawler, run against a node:http stub on a free loopback port that this file
// starts and closes. The stub counts every request per path, so each spec proves how many attempts an address received.
// No spec sleeps, retries, or skips.
import http, { type IncomingMessage, type ServerResponse } from "node:http";
import { expect, test } from "@playwright/test";
import {
  crawlInventory,
  crawlSitemap,
  knownOldSiteDeadEnds,
  maxCrawlConcurrency,
  maxRedirectHops,
  parseInventory,
  type FetchOnce,
  type Inventory,
  type Reply,
} from "./support/crawl";
import { freePort } from "./support/servers";

// Route is how the stub answers one path. `drop` ends the connection without an answer.
type Route = { status: number; location?: string; drop?: boolean };

type Stub = {
  port: number;
  hits: Map<string, number>;
  stats: { inFlight: number; maxInFlight: number };
  close: () => Promise<void>;
};

// startStub listens on a free loopback port. With holdUntilInFlight set, each response waits until that many requests
// are in flight at once, then every held response is released and later requests answer at once.
async function startStub(routes: Record<string, Route>, holdUntilInFlight?: number): Promise<Stub> {
  const port = await freePort();
  const hits = new Map<string, number>();
  const stats = { inFlight: 0, maxInFlight: 0 };
  const held: Array<() => void> = [];
  let released = false;
  const server = http.createServer((req: IncomingMessage, res: ServerResponse) => {
    const address = req.url ?? "/";
    hits.set(address, (hits.get(address) ?? 0) + 1);
    stats.inFlight += 1;
    stats.maxInFlight = Math.max(stats.maxInFlight, stats.inFlight);
    const send = () => {
      stats.inFlight -= 1;
      const route = routes[address] ?? { status: 404 };
      if (route.drop) {
        req.socket.destroy();
        return;
      }
      res.writeHead(route.status, route.location ? { location: route.location } : {});
      res.end();
    };
    if (holdUntilInFlight === undefined || released) {
      send();
      return;
    }
    held.push(send);
    if (stats.inFlight >= holdUntilInFlight) {
      released = true;
      for (const release of held.splice(0)) release();
    }
  });
  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  return {
    port,
    hits,
    stats,
    close: async () => {
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    },
  };
}

// fetchOnceAt performs one GET over a fresh connection per call, with redirects not followed.
function fetchOnceAt(port: number): FetchOnce {
  return (address) =>
    new Promise<Reply>((resolve, reject) => {
      const request = http.get({ host: "127.0.0.1", port, path: address, agent: false }, (response) => {
        response.resume();
        resolve({ status: response.statusCode ?? 0, location: response.headers.location ?? "" });
      });
      request.on("error", reject);
    });
}

// inventoryOf builds an inventory through parseInventory, so every spec also runs the real parser.
function inventoryOf(part: Partial<Inventory>): Inventory {
  return parseInventory(JSON.stringify({ sourceRevision: "spec", urls: [], redirects: [], ...part }));
}

// hitsOf returns how many requests a path received, zero when none.
function hitsOf(stub: Stub, address: string): number {
  return stub.hits.get(address) ?? 0;
}

// chainRoutes answers `from`, `from+1`, ... with permanent redirects for `hops` hops, then 200 at the last address.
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
    expect(report.checked).toBe(3);
    expect(report.failures.map((failure) => failure.url).sort()).toEqual(["/boom", "/drop"]);
    expect(report.failures.find((failure) => failure.url === "/boom")?.status).toBe(500);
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
    expect(report.failures.map((failure) => [failure.url, failure.status])).toEqual([["/missing", 404]]);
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
    expect(failure?.firstStatus).toBe(307);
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
    expect(report.checked).toBe(7);
    expect(report.failures).toEqual([]);
    const blogHits = [...stub.hits.keys()].filter((address) => address.startsWith("/blog")).sort();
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
    expect(report.checked).toBe(2);
    expect(report.failures).toEqual([]);
    const blogHits = [...stub.hits.keys()].filter((address) => address.startsWith("/blog")).sort();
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
    expect(report.checked).toBe(4);
    expect(report.failures).toEqual([]);
  } finally {
    await stub.close();
  }
});

test("concurrency never exceeds 8 in flight, even when 20 is requested", async () => {
  const urls = Array.from({ length: 40 }, (_, index) => `/u${index}`);
  const routes: Record<string, Route> = {};
  for (const url of urls) routes[url] = { status: 200 };
  const stub = await startStub(routes, maxCrawlConcurrency);
  try {
    const report = await crawlInventory(inventoryOf({ urls }), fetchOnceAt(stub.port), 20);
    expect(maxCrawlConcurrency).toBe(8);
    expect(report.checked).toBe(40);
    expect(report.failures).toEqual([]);
    expect(stub.stats.maxInFlight).toBe(maxCrawlConcurrency);
  } finally {
    await stub.close();
  }
});

test("the sitemap check passes 200 entries, each requested once", async () => {
  const paths = Array.from({ length: 200 }, (_, index) => `/en/page-${index}`);
  const routes: Record<string, Route> = {};
  for (const path of paths) routes[path] = { status: 200 };
  const stub = await startStub(routes);
  try {
    const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset>${paths
      .map((path) => `<url><loc>https://example.test${path}</loc></url>`)
      .join("")}</urlset>`;
    const report = await crawlSitemap(xml, fetchOnceAt(stub.port), maxCrawlConcurrency);
    expect(report.checked).toBe(200);
    expect(report.failures).toEqual([]);
    expect([...stub.hits.values()].reduce((sum, count) => sum + count, 0)).toBe(200);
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
    expect(report.checked).toBe(3);
    expect(report.failures.map((failure) => [failure.url, failure.status]).sort()).toEqual([
      ["/en/gone", 404],
      ["/en/moved", 308],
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
    expect(report.failures.map((failure) => [failure.url, failure.status])).toEqual([[conceptsRoot, 404]]);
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
    expect(report.failures.map((failure) => [failure.url, failure.status])).toEqual([[conceptsRoot, 500]]);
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
    expect(report.failures.map((failure) => [failure.url, failure.status])).toEqual([["/en/learn/unlisted", 404]]);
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
