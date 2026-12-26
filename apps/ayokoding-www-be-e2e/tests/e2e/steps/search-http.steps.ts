// Locale-scoped search steps over HTTP for the HTTP boundary adapter. Result
// assertions use the real HTTP responses the search endpoint serves.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, bodyOf, fetchText, statusOf } from "#support/http";

const { Given, When, Then } = createBdd();

interface RequestFixtures {
  readonly request: Parameters<typeof fetchText>[0];
}

// Behaviour corpus binding (contract C13). The HTTP home runs the whole search-http feature.
// @scenario specs/apps/ayokoding/www/behaviours/search/search-http.feature: *

Given("matching published content exists in both supported locales", async () => {
  // The parity fixture publishes the lesson in English and Indonesian.
});

When("a reader opens the search page for the matching term in one locale", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/en/search?q=hello");
});

Then("the search page lists the matching results for that locale only", async ({ request }: RequestFixtures) => {
  // The real corpus has no fixture course, so the check reads the result list: it lists results, and each one is an
  // English route. The fixture page is no longer asserted here, because only the fixture serves it.
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  const results = [...bodyOf(request).matchAll(/data-result="(?<result>[^"]*)"/gu)].map(
    (match: readonly string[]) => match[1] ?? "",
  );
  expect(results.length).toBeGreaterThan(0);
  for (const url of results) {
    expect(url.startsWith("/en/")).toBe(true);
  }
});

// The Indonesian witness word occurs in one real-corpus page title and in no English page (evidence/P4-Search).
const indonesianTerm = "gelombang";

Given("the real corpus publishes pages in both supported locales", async () => {
  // The real-corpus start serves the checked-in Indonesian and English pages.
});

When("a reader submits a valid query in one locale", async ({ request }: RequestFixtures) => {
  await fetchText(request, `/id/search?q=${indonesianTerm}`);
});

Then("only that locale's published content and tools appear", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  const results = [...bodyOf(request).matchAll(/data-result="(?<result>[^"]*)"/gu)].map(
    (match: readonly string[]) => match[1] ?? "",
  );
  expect(results.length).toBeGreaterThan(0);
  for (const url of results) {
    expect(url.startsWith("/id/")).toBe(true);
  }
});

Then("the result contains no source path or progress record", async ({ request }: RequestFixtures) => {
  // The page layout carries progress hooks on every page, so the check reads the result list only.
  const body = bodyOf(request);
  const start = body.indexOf("data-search-results");
  expect(start).toBeGreaterThanOrEqual(0);
  const end = body.indexOf("</ul>", start);
  const list = end === -1 ? body.slice(start) : body.slice(start, end);
  expect(list).not.toContain("apps/ayokoding");
  expect(list).not.toContain("data-progress");
});
