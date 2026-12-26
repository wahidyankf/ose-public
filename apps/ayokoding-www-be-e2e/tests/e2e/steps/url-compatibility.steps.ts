// URL compatibility steps over HTTP for the HTTP boundary adapter. The crawl and the redirect chain both use crawl.ts,
// so every address is one GET with redirects turned off, and the suite sees each Location the server sends. The
// temporary-to-permanent step is shared with routes-and-navigation-http.steps.ts.
import { promises } from "node:fs";
import path from "node:path";
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { expectDefined } from "#support/assertions";
import type { Chain, CrawlFailure, CrawlReport, FetchOnce, Inventory } from "#support/crawl";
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
} from "#support/crawl";
import { HTTP_STATUS_OK, HTTP_STATUS_NOT_FOUND, bodyOf, fetchText, statusOf } from "#support/http";
import { hostEnv } from "#support/env";

const REPORTED_FAILURE_LIMIT = 20;

const { Given, When, Then } = createBdd();

type StepRegistration = Parameters<typeof Given>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];

interface RequestFixtures {
  readonly request: Parameters<typeof fetchText>[0];
}

interface CrawlRequestFixtures extends RequestFixtures {
  readonly $test: Readonly<Pick<StepFixtures["$test"], "setTimeout">>;
}

// Behaviour corpus binding (contract C13). The HTTP home runs the whole url-compatibility feature on the real corpus.
// @scenario specs/apps/ayokoding/www/behaviours/navigation/url-compatibility.feature: *

// inventoryFile is the committed inventory of the previous site's URLs and redirect sources.
const inventoryFile = path.resolve(__dirname, "../../../fixtures/www-url-inventory.json");

// The `inventories` constant and reports hold each scenario's crawl input and output. The crawl uses its own fetch, which writes no
// shared exchange state.
const inventories = new WeakMap<object, Inventory>();
const reports = new WeakMap<object, CrawlReport>();

// The `fetchOnceOf` helper returns one GET through the request context, with the per-request bound and redirects turned off, and no
// state recorded.
function fetchOnceOf(request: Parameters<typeof fetchText>[0]): FetchOnce {
  return crawlFetchOnce(async (address, options) => request.fetch(address, options));
}

// The `describeFailure` helper is one failure as a line of an assertion message.
function describeFailure(failure: CrawlFailure): string {
  const hops = failure.hops.length > 0 ? failure.hops.join(" -> ") : "none";
  return `${failure.url} hops=[${hops}] first=${failure.firstStatus} status=${failure.status} ${failure.reason}`;
}

// The `expectClean` helper asserts that a crawl checked at least one address and that no address failed. The message lists the
// first twenty failures.
function expectClean(report: CrawlReport, what: string): void {
  expect(report.checked, `${what}: no address was checked`).toBeGreaterThan(0);
  const first = report.failures.slice(0, REPORTED_FAILURE_LIMIT).map((failure) => describeFailure(failure));
  const message = `${what}: ${report.failures.length} failed, first ${first.length}:\n${first.join("\n")}`;
  expect(report.failures.length, message).toBe(0);
}

// The `reportOf` helper returns the crawl report of the scenario, which a When step must have kept.
function reportOf(request: object): CrawlReport {
  const report = reports.get(request);
  expectDefined(report, "no crawl report was kept");
  return report;
}

// The `inventoryOf` helper returns the inventory of the scenario, which a Given step must have read.
function inventoryOf(request: object): Inventory {
  const inventory = inventories.get(request);
  expectDefined(inventory, "no inventory was read");
  return inventory;
}

// The `oldAddressChain` constant is an address of the previous site whose page sits three permanent redirects away.
const oldAddressChain = "/en/c/learn/human";

// The `chainStarts` constant and chains hold each scenario's chain start and the chain that followChain returned for it.
const chainStarts = new WeakMap<object, string>();
const chains = new WeakMap<object, Chain>();

// The `chainOf` helper returns the chain of the scenario, which a When step must have followed.
function chainOf(request: object): Chain {
  const chain = chains.get(request);
  expectDefined(chain, "no redirect chain was followed");
  return chain;
}

Given(
  "an old address of the previous site leads through a chain of redirects",
  async ({ request }: RequestFixtures) => {
    chainStarts.set(request, oldAddressChain);
  },
);

When("a reader follows that chain from the old address", async ({ request }: RequestFixtures) => {
  const start = chainStarts.get(request);
  expectDefined(start, "no old address was set");
  chains.set(request, await followChain(fetchOnceOf(request), start));
});

Then("the reader reaches a page that answers 200", async ({ request }: RequestFixtures) => {
  const chain = chainOf(request);
  expect(chain.status, chain.reason).toBe(HTTP_STATUS_OK);
});

Then("the chain takes no more than five hops", async ({ request }: RequestFixtures) => {
  expect(chainOf(request).hops.length).toBeLessThanOrEqual(maxRedirectHops);
});

Given("the inventory of the previous site's URLs and redirect sources", async ({ request }: RequestFixtures) => {
  inventories.set(request, parseInventory(await promises.readFile(inventoryFile, "utf8")));
});

// The test timeout is set by crawlTestTimeoutMs (crawl.ts) from the number of addresses the crawl requests. The config's
// 15 s hang bound does not hold a crawl, so both local and BASE_URL runs budget their count. A BASE_URL run also
// sends fewer requests at once (crawlConcurrency).
When("a crawler requests each one", async ({ request, $test }: CrawlRequestFixtures) => {
  const inventory = inventoryOf(request);
  $test.setTimeout(crawlTestTimeoutMs(inventoryStartCount(inventory), hostEnv().BASE_URL));
  const report = await crawlInventory(inventory, fetchOnceOf(request), crawlConcurrency(hostEnv().BASE_URL));
  reports.set(request, report);
});

Then(
  "each answers 200, or a chain of at most five permanent 308 responses that ends in 200",
  async ({ request }: RequestFixtures) => {
    expectClean(reportOf(request), "previous-site URLs");
  },
);

Then("none answers 404", async ({ request }: RequestFixtures) => {
  const notFound = reportOf(request).failures.filter(
    (failure) => failure.status === HTTP_STATUS_NOT_FOUND || failure.firstStatus === HTTP_STATUS_NOT_FOUND,
  );
  expect(
    notFound.slice(0, REPORTED_FAILURE_LIMIT).map((failure) => describeFailure(failure)),
    `${notFound.length} answer 404`,
  ).toEqual([]);
});

Given("the new site's sitemap lists its canonical URLs", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/sitemap.xml", { maxRedirects: 0 });
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
});

// The same test timeout rule as the previous-site crawl above, from the sitemap's own entry count (2543 on 2026-12-13).
When("a crawler requests each listed URL", async ({ request, $test }: CrawlRequestFixtures) => {
  const xml = bodyOf(request);
  $test.setTimeout(crawlTestTimeoutMs(sitemapStartCount(xml), hostEnv().BASE_URL));
  const report = await crawlSitemap(xml, fetchOnceOf(request), crawlConcurrency(hostEnv().BASE_URL));
  reports.set(request, report);
});

Then("each answers 200 without a redirect", async ({ request }: RequestFixtures) => {
  expectClean(reportOf(request), "sitemap entries");
});

Then("the response is the ordinary not-found page without internals", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_NOT_FOUND);
  const body = bodyOf(request);
  expect(body).toMatch(/<html/iu);
  expect(body).not.toMatch(/panic|\.go:|stack trace/iu);
});
