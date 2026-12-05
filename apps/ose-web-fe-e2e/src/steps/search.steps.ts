import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { backendState } from "./backend-helpers";

// @scenario specs/apps/ose/web/behaviours/frontend/search/search-page.feature: The search page returns matching results
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-page.feature: The search page shows no results for unknown terms

// The search page renders server-side from the `q` parameter, so the When
// scrapes the rendered results into the shared state; the shared Then steps
// in backend-api.steps.ts assert over it for both the api and web scenarios.

const { When } = createBdd();

When("a visitor searches for {string}", async ({ page }, term: string) => {
  await page.goto(`/search?q=${encodeURIComponent(term)}`);
  const items = page.locator("section ul li");
  const count = await items.count();
  const results: Array<{ title: string; slug: string; excerpt: string }> = [];
  for (let index = 0; index < count; index++) {
    const item = items.nth(index);
    const title = ((await item.locator("a").first().textContent()) ?? "").trim();
    const href = (await item.locator("a").first().getAttribute("href")) ?? "";
    const excerpt = ((await item.locator("p").first().textContent()) ?? "").trim();
    results.push({ title, slug: href.replace(/^\/(updates\/)?/, ""), excerpt });
  }
  backendState.searchResults = results;
  if (count === 0) {
    await expect(page.locator("section").first()).toContainText("No results found.");
  }
});
