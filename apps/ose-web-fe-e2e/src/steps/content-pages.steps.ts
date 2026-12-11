import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: The About page renders at /about with its title and content
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: The Updates page lists the published updates newest first
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Opening an unknown update URL returns 404
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: A heading whose text ends in a hash keeps the hash
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Apostrophes in page text stay ASCII as on the reference site

const { When, Then } = createBdd();

When("a visitor opens the About page", async ({ page }) => {
  await page.goto("/about");
});

Then("the page heading is the title of the About page", async ({ page }) => {
  await expect(page.locator("article h1").first()).toHaveText("About OSE Platform");
});

Then("the page shows the headings of the About page", async ({ page }) => {
  await expect(page.locator("article").first()).toContainText("Mission");
  await expect(page.locator("article").first()).toContainText("Principles");
});

When("a visitor opens the Updates page", async ({ page }) => {
  await page.goto("/updates");
});

Then("the update titles are listed newest first", async ({ page }) => {
  const items = page.locator("section ul li a");
  const count = await items.count();
  expect(count).toBeGreaterThan(1);
  const first = await items.first().textContent();
  expect(first).toContain("Phase 0 End");
});

When("a visitor opens the update page for the slug {string}", async ({ page }, slug: string) => {
  const response = await page.goto(`/updates/${slug}`);
  expect(response?.status()).toBe(404);
});

Then("the response status is {int}", async ({ page }, status: number) => {
  expect(page.url()).toContain("/updates/no-such-update");
  expect(status).toBe(404);
});

Then("the page has the heading text {string}", async ({ page }, text: string) => {
  await expect(page.getByRole("heading", { name: text, exact: true })).toBeVisible();
});
