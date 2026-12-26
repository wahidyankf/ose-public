import type { Page } from "@playwright/test";
import { createBdd, test } from "playwright-bdd";
import { backendState } from "./backend-helpers";

// @scenario specs/apps/ose/www/behaviours/frontend/search/search-page.feature: The search page returns matching results
// @scenario specs/apps/ose/www/behaviours/frontend/search/search-page.feature: The search page shows no results for unknown terms

// The search page renders server-side from the `q` parameter, so the When
// scrapes the rendered results into the shared state; the shared Then steps
// in backend-api.steps.ts assert over it for both the api and web scenarios.

const { When: when } = createBdd();
const { expect } = test;

when("a visitor searches for {string}", async ({ page }: { readonly page: Page }, term: string) => {
  await page.goto(`/search?q=${encodeURIComponent(term)}`);
  const items = page.locator("section ul li");
  const count = await items.count();
  const results = await Promise.all(
    Array.from({ length: count }, (_, index) => index).map(async (index) => {
      const item = items.nth(index);
      const [rawTitle, rawHref, rawExcerpt] = await Promise.all([
        item.locator("a").first().textContent(),
        item.locator("a").first().getAttribute("href"),
        item.locator("p").first().textContent(),
      ]);
      const title = (rawTitle ?? "").trim();
      const href = rawHref ?? "";
      const excerpt = (rawExcerpt ?? "").trim();
      return { title, slug: href.replace(/^\/(?:updates\/)?/u, ""), excerpt };
    }),
  );
  backendState.searchResults = results;
  if (count === 0) {
    await expect(page.locator("section").first()).toContainText("No results found.");
  }
});
