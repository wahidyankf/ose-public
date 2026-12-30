// Unit proof for the content-independent smoke suite of the published OSE Platform image: each check reads the site
// through its HTTP answers only, and each failure names the URL and the rule it broke. The site is a fake here, so the
// suite's own logic and its command line are what is tested; the image run proves the rest.
import assert from "node:assert/strict";
import test from "node:test";

import { SECURITY_HEADERS, main, smoke } from "./ose-www-image-smoke.mjs";

const BASE = "http://127.0.0.1:3310";
const MIN_CHECKS = 30;
const USAGE_EXIT = 2;
const SITEMAP_HOST = "https://www.oseplatform.com";
const headers = { ...SECURITY_HEADERS, "content-type": "text/html; charset=utf-8" };

// A fake site: `pages` maps a path to { status, body }. Every answer carries the security headers unless `bare` says so.
/**
 * @typedef {{ status: number, body: string, location?: string }} Page
 */

/**
 * @param {Record<string, Page>} pages
 * @param {{ bare?: Set<string> }} [options]
 * @returns {{ request: (url: string | URL, init?: RequestInit) => Promise<Response>, seen: string[] }}
 */
function site(pages, { bare = new Set() } = {}) {
  /** @type {string[]} */
  const seen = [];
  /**
   * @param {string | URL} url
   * @param {RequestInit} [init]
   * @returns {Promise<Response>}
   */
  const request = async (url, init = {}) => {
    const path = new URL(url).pathname + new URL(url).search;
    seen.push(`${init.method ?? "GET"} ${path}`);
    const page = pages[path] ?? { status: 404, body: "not found" };
    /** @type {Record<string, string>} */
    const answerHeaders = bare.has(path) ? { "content-type": "text/plain" } : { ...headers };
    if (page.location !== undefined) {
      answerHeaders.location = page.location;
    }
    return new Response(page.body, { status: page.status, headers: answerHeaders });
  };
  return { request, seen };
}

const HEALTHY = {
  "/health": { status: 200, body: '{"status":"ok"}' },
  "/readyz": { status: 200, body: "ok" },
  "/": { status: 200, body: "<html><head><title>OSE Platform</title></head><body><nav></nav></body></html>" },
  "/about": { status: 200, body: "<main><h1>About</h1></main>" },
  "/updates": { status: 200, body: "<main><h1>Updates</h1></main>" },
  "/sitemap.xml": {
    status: 200,
    body: `<urlset><url><loc>${SITEMAP_HOST}/about</loc></url><url><loc>${SITEMAP_HOST}/updates/2026-02-04-phase-1</loc></url></urlset>`,
  },
  "/updates/2026-02-04-phase-1": { status: 200, body: "<main><h1>Phase 1</h1></main>" },
  "/feed.xml": {
    status: 200,
    body: `<rss><channel><item><link>${SITEMAP_HOST}/updates/2026-02-04-phase-1/</link></item></channel></rss>`,
  },
  "/updates/2026-02-04-phase-1/": { status: 301, body: "", location: `${BASE}/updates/2026-02-04-phase-1` },
  "/robots.txt": { status: 200, body: "User-agent: *\nAllow: /\n" },
  "/search": { status: 200, body: "<main>search</main>" },
  "/search?q=platform": { status: 200, body: "<main>search</main>" },
  "/api/graphql": { status: 404, body: "" },
  "/no-such-page-for-the-smoke-suite": { status: 404, body: "" },
  "/updates/_index": { status: 404, body: "" },
};

/**
 * The failures of a fake site, read from one smoke run.
 * @param {(url: string | URL, init?: RequestInit) => Promise<Response>} request
 * @returns {Promise<string[]>}
 */
async function failuresOf(request) {
  const { failures } = await smoke(BASE, request);
  return failures;
}

/**
 * Whether a fake site's smoke run names one failure.
 * @param {(url: string | URL, init?: RequestInit) => Promise<Response>} request
 * @param {string} message
 * @returns {Promise<boolean>}
 */
async function reports(request, message) {
  const failures = await failuresOf(request);
  return failures.includes(message);
}

test("a healthy site passes every check, and the suite checks each listed page", async () => {
  const { request, seen } = site(HEALTHY);
  const result = await smoke(BASE, request);

  assert.deepEqual(result.failures, []);
  assert.ok(result.checks >= MIN_CHECKS);
  assert.ok(seen.includes("GET /updates/2026-02-04-phase-1"), "the sitemap's update page was not fetched");
  assert.ok(seen.includes("GET /feed.xml"));
  assert.ok(seen.includes("POST /api/graphql"), "the GraphQL route was not probed");
});

test("the base URL is joined to every path", async () => {
  const { request, seen } = site(HEALTHY);
  await smoke(`${BASE}/`, request);

  assert.ok(seen.every((line) => line.startsWith("GET ") || line.startsWith("POST ")));
});

test("a failing liveness or readiness answer is named", async () => {
  const { request } = site({
    ...HEALTHY,
    "/health": { status: 503, body: "down" },
    "/readyz": { status: 503, body: "" },
  });
  const { failures } = await smoke(BASE, request);

  assert.ok(failures.includes("/health: status 503, expected 200"));
  assert.ok(failures.includes("/readyz: status 503, expected 200"));
  assert.ok(failures.includes('/health does not report {"status":"ok"}'));
});

test("a health answer that does not report status ok, or is not JSON, is named", async () => {
  const notOk = site({ ...HEALTHY, "/health": { status: 200, body: '{"status":"down"}' } });
  assert.deepEqual(await failuresOf(notOk.request), ['/health does not report {"status":"ok"}']);

  const notJson = site({ ...HEALTHY, "/health": { status: 200, body: "fine" } });
  assert.deepEqual(await failuresOf(notJson.request), ['/health does not report {"status":"ok"}']);
});

test("a page without its title or navigation, or the about and updates headings, is named", async () => {
  const { request } = site({
    ...HEALTHY,
    "/": { status: 200, body: "<html></html>" },
    "/about": { status: 200, body: "<main>no heading</main>" },
    "/updates": { status: 200, body: "<main>no heading</main>" },
  });
  const { failures } = await smoke(BASE, request);

  assert.ok(failures.includes("/ has no title"));
  assert.ok(failures.includes("/ has no navigation"));
  assert.ok(failures.includes("/about has no heading"));
  assert.ok(failures.includes("/updates has no heading"));
});

test("a sitemap without the about page or any update is named", async () => {
  const { request } = site({
    ...HEALTHY,
    "/sitemap.xml": { status: 200, body: `<urlset><url><loc>${SITEMAP_HOST}/updates</loc></url></urlset>` },
  });
  const { failures } = await smoke(BASE, request);

  assert.ok(failures.includes("sitemap lists no about page"));
  assert.ok(failures.includes("sitemap lists no update"));
});

test("every page the sitemap lists must answer 200", async () => {
  const { request } = site({
    ...HEALTHY,
    "/sitemap.xml": {
      status: 200,
      body: `<urlset><url><loc>${SITEMAP_HOST}/about</loc></url><url><loc>${SITEMAP_HOST}/updates/gone</loc></url></urlset>`,
    },
  });
  const { failures } = await smoke(BASE, request);

  assert.deepEqual(failures, ["/updates/gone: status 404, expected 200"]);
});

test("a feed without items, or with an item whose link does not answer, is named", async () => {
  const empty = site({ ...HEALTHY, "/feed.xml": { status: 200, body: "<rss><channel></channel></rss>" } });
  assert.ok(await reports(empty.request, "feed has no items"));

  const broken = site({
    ...HEALTHY,
    "/feed.xml": { status: 200, body: `<rss><item><link>${SITEMAP_HOST}/updates/x/</link></item></rss>` },
  });
  assert.ok(await reports(broken.request, "/updates/x/: status 404, expected a redirect to /updates/x"));

  const unslashed = site({
    ...HEALTHY,
    "/feed.xml": {
      status: 200,
      body: `<rss><item><link>${SITEMAP_HOST}/updates/2026-02-04-phase-1</link></item></rss>`,
    },
  });
  assert.ok(
    await reports(
      unslashed.request,
      "/updates/2026-02-04-phase-1: status 200, expected a redirect to /updates/2026-02-04-phase-1",
    ),
  );

  const notFeed = site({ ...HEALTHY, "/feed.xml": { status: 200, body: "<html></html>" } });
  assert.ok(await reports(notFeed.request, "/feed.xml is not an RSS feed"));
});

test("robots, search, and the 404 paths are checked by status", async () => {
  const { request } = site({
    ...HEALTHY,
    "/robots.txt": { status: 200, body: "Disallow: /" },
    "/search?q=platform": { status: 500, body: "" },
    "/no-such-page-for-the-smoke-suite": { status: 200, body: "<main>a page</main>" },
    "/updates/_index": { status: 200, body: "<main>an index</main>" },
  });
  const { failures } = await smoke(BASE, request);

  assert.ok(failures.includes("/robots.txt has no user-agent rule"));
  assert.ok(failures.includes("/search?q=platform: status 500, expected 200"));
  assert.ok(failures.includes("/no-such-page-for-the-smoke-suite: status 200, expected 404"));
  assert.ok(failures.includes("/updates/_index: status 200, expected 404"));
});

test("a GraphQL route that answers is named: the published release serves none", async () => {
  const { request } = site({ ...HEALTHY, "/api/graphql": { status: 200, body: "{}" } });
  const { failures } = await smoke(BASE, request);

  assert.deepEqual(failures, ["/api/graphql: status 200, expected 404"]);
});

test("a response without one of the security headers, or with another value, is named on its path", async () => {
  const { request } = site(HEALTHY, { bare: new Set(["/about"]) });
  const { failures } = await smoke(BASE, request);

  assert.ok(failures.includes("/about: header referrer-policy is not strict-origin-when-cross-origin"));
  assert.ok(failures.includes("/about: header x-frame-options is not SAMEORIGIN"));
});

// The command line the image workflow runs. It refuses to run without a site, reports an unreachable site, and exits
// non-zero on any failed check, so a dead or unchecked image cannot pass.
/**
 * @returns {{ out: string[], err: string[], io: { out: (line: string) => void, err: (line: string) => void } }}
 */
function captured() {
  /** @type {string[]} */
  const out = [];
  /** @type {string[]} */
  const err = [];
  return { out, err, io: { out: (line) => out.push(line), err: (line) => err.push(line) } };
}

test("the command line without a site URL is a usage error, and it checks nothing", async () => {
  const { err, io } = captured();
  let asked = 0;
  const code = await main([], {
    ...io,
    request: async () => {
      asked += 1;
      throw new Error("no request must be made");
    },
  });

  assert.equal(code, USAGE_EXIT);
  assert.match(err.join("\n"), /usage: ose-www-image-smoke\.mjs <base-url>/u);
  assert.equal(asked, 0);
});

test("the command line passes a healthy site and reports its checks", async () => {
  const { out, err, io } = captured();
  const { request } = site(HEALTHY);
  const code = await main([BASE], { ...io, request });

  assert.equal(code, 0);
  assert.deepEqual(err, []);
  assert.match(out.join("\n"), /^\d+ checks passed, 0 failed$/mu);
});

test("the command line fails and names each failed check", async () => {
  const { err, io } = captured();
  const { request } = site({ ...HEALTHY, "/readyz": { status: 503, body: "" } });
  const code = await main([BASE], { ...io, request });

  assert.equal(code, 1);
  assert.match(err.join("\n"), /\/readyz: status 503, expected 200/u);
  assert.match(err.join("\n"), /1 of \d+ checks failed/u);
});

test("the command line names an unreachable site when the client throws something other than an error", async () => {
  const { err, io } = captured();
  const code = await main([BASE], {
    ...io,
    request: async () => {
      /** @type {unknown} */
      const thrown = "connection refused";
      throw thrown;
    },
  });

  assert.equal(code, 1);
  assert.match(err.join("\n"), /cannot reach http:\/\/127\.0\.0\.1:3310: connection refused/u);
});

test("the command line fails when the site cannot be reached", async () => {
  const { err, io } = captured();
  const code = await main([BASE], {
    ...io,
    request: async () => {
      throw new Error("fetch failed");
    },
  });

  assert.equal(code, 1);
  assert.match(err.join("\n"), /cannot reach http:\/\/127\.0\.0\.1:3310: fetch failed/u);
});
