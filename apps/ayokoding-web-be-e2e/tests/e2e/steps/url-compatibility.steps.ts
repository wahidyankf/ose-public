// URL compatibility steps over HTTP for the HTTP boundary adapter. The crawl and the redirect chain both use crawl.ts,
// so every address is one GET with redirects turned off, and the suite sees each Location the server sends. The
// temporary-to-permanent step is shared with routes-and-navigation-http.steps.ts.
import { readFileSync } from "node:fs";
import path from "node:path";
import { createBdd } from "playwright-bdd";
import type { APIRequestContext } from "@playwright/test";
import { expect } from "@playwright/test";
import {
  crawlConcurrency,
  crawlFetchOnce,
  crawlInventory,
  crawlSitemap,
  crawlTestTimeoutMs,
  followChain,
  inventoryStartCount,
  sitemapStartCount,
  maxRedirectHops,
  parseInventory,
  type Chain,
  type CrawlFailure,
  type CrawlReport,
  type FetchOnce,
  type Inventory,
} from "../support/crawl";
import { bodyOf, fetchText, statusOf } from "../support/http";

const { Given, When, Then } = createBdd();

// Behaviour corpus binding (contract C13). The HTTP home runs the whole url-compatibility feature on the real corpus.
// @scenario specs/apps/ayokoding/web/behaviours/navigation/url-compatibility.feature: *

// inventoryFile is the committed inventory of the previous site's URLs and redirect sources.
const inventoryFile = path.resolve(__dirname, "../../../fixtures/www-url-inventory.json");

// inventories and reports hold each scenario's crawl input and output. The crawl uses its own fetch, which writes no
// shared exchange state.
const inventories = new WeakMap<APIRequestContext, Inventory>();
const reports = new WeakMap<APIRequestContext, CrawlReport>();

// fetchOnceOf returns one GET through the request context, with the per-request bound and redirects turned off, and no
// state recorded.
function fetchOnceOf(request: APIRequestContext): FetchOnce {
  return crawlFetchOnce((address, options) => request.fetch(address, options));
}

// describeFailure is one failure as a line of an assertion message.
function describeFailure(failure: CrawlFailure): string {
  const hops = failure.hops.length > 0 ? failure.hops.join(" -> ") : "none";
  return `${failure.url} hops=[${hops}] first=${failure.firstStatus} status=${failure.status} ${failure.reason}`;
}

// expectClean asserts that a crawl checked at least one address and that no address failed. The message lists the
// first twenty failures.
function expectClean(report: CrawlReport, what: string): void {
  expect(report.checked, `${what}: no address was checked`).toBeGreaterThan(0);
  const first = report.failures.slice(0, 20).map(describeFailure);
  const message = `${what}: ${report.failures.length} failed, first ${first.length}:\n${first.join("\n")}`;
  expect(report.failures.length, message).toBe(0);
}

// reportOf returns the crawl report of the scenario, which a When step must have kept.
function reportOf(request: APIRequestContext): CrawlReport {
  const report = reports.get(request);
  expect(report, "no crawl report was kept").toBeDefined();
  return report as CrawlReport;
}

// inventoryOf returns the inventory of the scenario, which a Given step must have read.
function inventoryOf(request: APIRequestContext): Inventory {
  const inventory = inventories.get(request);
  expect(inventory, "no inventory was read").toBeDefined();
  return inventory as Inventory;
}

// oldAddressChain is an address of the previous site whose page sits three permanent redirects away.
const oldAddressChain = "/en/c/learn/human";

// chainStarts and chains hold each scenario's chain start and the chain that followChain returned for it.
const chainStarts = new WeakMap<APIRequestContext, string>();
const chains = new WeakMap<APIRequestContext, Chain>();

// chainOf returns the chain of the scenario, which a When step must have followed.
function chainOf(request: APIRequestContext): Chain {
  const chain = chains.get(request);
  expect(chain, "no redirect chain was followed").toBeDefined();
  return chain as Chain;
}

Given("an old address of the previous site leads through a chain of redirects", async ({ request }) => {
  chainStarts.set(request, oldAddressChain);
});

When("a reader follows that chain from the old address", async ({ request }) => {
  const start = chainStarts.get(request);
  expect(start, "no old address was set").toBeDefined();
  chains.set(request, await followChain(fetchOnceOf(request), start as string));
});

Then("the reader reaches a page that answers 200", async ({ request }) => {
  const chain = chainOf(request);
  expect(chain.status, chain.reason).toBe(200);
});

Then("the chain takes no more than five hops", async ({ request }) => {
  expect(chainOf(request).hops.length).toBeLessThanOrEqual(maxRedirectHops);
});

Given("the inventory of the previous site's URLs and redirect sources", async ({ request }) => {
  inventories.set(request, parseInventory(readFileSync(inventoryFile, "utf8")));
});

// The test timeout is set by crawlTestTimeoutMs (crawl.ts) from the number of addresses the crawl requests. The config's
// 15 s hang bound does not hold a crawl, so both local and BASE_URL runs budget their count. A BASE_URL run also
// sends fewer requests at once (crawlConcurrency).
When("a crawler requests each one", async ({ request, $test }) => {
  const inventory = inventoryOf(request);
  $test.setTimeout(crawlTestTimeoutMs(inventoryStartCount(inventory), process.env.BASE_URL));
  const report = await crawlInventory(inventory, fetchOnceOf(request), crawlConcurrency(process.env.BASE_URL));
  reports.set(request, report);
});

Then("each answers 200, or a chain of at most five permanent 308 responses that ends in 200", async ({ request }) => {
  expectClean(reportOf(request), "previous-site URLs");
});

Then("none answers 404", async ({ request }) => {
  const notFound = reportOf(request).failures.filter(
    (failure) => failure.status === 404 || failure.firstStatus === 404,
  );
  expect(notFound.slice(0, 20).map(describeFailure), `${notFound.length} answer 404`).toEqual([]);
});

Given("the new site's sitemap lists its canonical URLs", async ({ request }) => {
  await fetchText(request, "/sitemap.xml", { maxRedirects: 0 });
  expect(statusOf(request)).toBe(200);
});

// The same test timeout rule as the previous-site crawl above, from the sitemap's own entry count (2543 on 2026-12-13).
When("a crawler requests each listed URL", async ({ request, $test }) => {
  const xml = bodyOf(request);
  $test.setTimeout(crawlTestTimeoutMs(sitemapStartCount(xml), process.env.BASE_URL));
  const report = await crawlSitemap(xml, fetchOnceOf(request), crawlConcurrency(process.env.BASE_URL));
  reports.set(request, report);
});

Then("each answers 200 without a redirect", async ({ request }) => {
  expectClean(reportOf(request), "sitemap entries");
});

Then("the response is the ordinary not-found page without internals", async ({ request }) => {
  expect(statusOf(request)).toBe(404);
  const body = bodyOf(request);
  expect(body).toMatch(/<html/i);
  expect(body).not.toMatch(/panic|\.go:|stack trace/i);
});
