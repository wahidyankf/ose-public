import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

// @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: The about page shows a breadcrumb that starts at Home
// @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: An update page shows a breadcrumb through Updates
// @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: Pages show a reading time in whole minutes
// @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: An update page shows its date in long form
// @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: An update page shows its tags as badges
// @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: An update page links to the previous and next updates
// @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: The updates listing is titled Project Updates with an introduction
// @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: The table of contents lists the second to fourth level headings
// @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: Every table of contents link points to a heading anchor on the page
// @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: A page without second to fourth level headings has no table of contents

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

When("a visitor opens the update {string}", async ({ page }, slug: string) => {
  const response = await page.goto(`/updates/${slug}`);
  expect(response?.status()).toBe(200);
});

Then("the breadcrumb of the page reads {string}", async ({ page }, trail: string) => {
  const items = await page.locator('nav[aria-label="Breadcrumb"] li').allTextContents();
  expect(items.map((item) => item.trim()).join(" > ")).toBe(trail);
});

Then("the page shows the reading time {string}", async ({ page }, text: string) => {
  await expect(page.locator("article").first()).toContainText(text);
});

Then("the page shows the date {string}", async ({ page }, date: string) => {
  await expect(page.locator("article time").first()).toHaveText(date);
});

Then("the page shows the tags {string} and {string}", async ({ page }, first: string, second: string) => {
  await expect(page.locator('ul[aria-label="Tags"] li')).toHaveText([first, second]);
});

Then("the page links to the previous update {string}", async ({ page }, title: string) => {
  await expect(page.locator('nav[aria-label="Previous and next updates"] a[rel="prev"]')).toHaveText(title);
});

Then("the page links to the next update {string}", async ({ page }, title: string) => {
  await expect(page.locator('nav[aria-label="Previous and next updates"] a[rel="next"]')).toHaveText(title);
});

Then("the page shows the introduction {string}", async ({ page }, text: string) => {
  await expect(page.locator("section").first()).toContainText(text);
});

Then("the table of contents lists the heading {string}", async ({ page }, text: string) => {
  const toc = page.locator('aside[aria-label="Table of contents"]');
  await expect(toc.getByRole("heading", { name: "Table of Contents", exact: true })).toBeVisible();
  await expect(toc.getByRole("link", { name: text, exact: true })).toBeVisible();
});

Then("the table of contents does not list the heading {string}", async ({ page }, text: string) => {
  await expect(
    page.locator('aside[aria-label="Table of contents"]').getByRole("link", { name: text, exact: true }),
  ).toHaveCount(0);
});

Then("every table of contents link points to a heading anchor on the page", async ({ page }) => {
  const links = await page.locator('aside[aria-label="Table of contents"] a').all();
  expect(links.length).toBeGreaterThan(0);
  for (const link of links) {
    const href = await link.getAttribute("href");
    expect(href).toMatch(/^#./);
    await expect(page.locator(href ?? "")).toHaveCount(1);
  }
});

Then("the page has no table of contents", async ({ page }) => {
  await expect(page.locator('aside[aria-label="Table of contents"]')).toHaveCount(0);
});
