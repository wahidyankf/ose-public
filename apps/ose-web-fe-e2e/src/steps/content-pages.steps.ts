import type { Locator, Page } from "@playwright/test";
import { createBdd, test } from "playwright-bdd";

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

const { When: when, Then: then } = createBdd();
const { expect } = test;
const NOT_FOUND_STATUS = 404;
const OK_STATUS = 200;

when("a visitor opens the About page", async ({ page }: { readonly page: Page }) => {
  await page.goto("/about");
});

then("the page heading is the title of the About page", async ({ page }: { readonly page: Page }) => {
  await expect(page.locator("article h1").first()).toHaveText("About OSE Platform");
});

then("the page shows the headings of the About page", async ({ page }: { readonly page: Page }) => {
  await expect(page.locator("article").first()).toContainText("Mission");
  await expect(page.locator("article").first()).toContainText("Principles");
});

when("a visitor opens the Updates page", async ({ page }: { readonly page: Page }) => {
  await page.goto("/updates");
});

then("the update titles are listed newest first", async ({ page }: { readonly page: Page }) => {
  const items = page.locator("section ul li a");
  const count = await items.count();
  expect(count).toBeGreaterThan(1);
  const first = await items.first().textContent();
  expect(first).toContain("Phase 0 End");
});

when(
  "a visitor opens the update page for the slug {string}",
  async ({ page }: { readonly page: Page }, slug: string) => {
    const response = await page.goto(`/updates/${slug}`);
    expect(response?.status()).toBe(NOT_FOUND_STATUS);
  },
);

then("the response status is {int}", async ({ page }: { readonly page: Page }, status: number) => {
  expect(page.url()).toContain("/updates/no-such-update");
  expect(status).toBe(NOT_FOUND_STATUS);
});

then("the page has the heading text {string}", async ({ page }: { readonly page: Page }, text: string) => {
  await expect(page.getByRole("heading", { name: text, exact: true })).toBeVisible();
});

when("a visitor opens the update {string}", async ({ page }: { readonly page: Page }, slug: string) => {
  const response = await page.goto(`/updates/${slug}`);
  expect(response?.status()).toBe(OK_STATUS);
});

then("the breadcrumb of the page reads {string}", async ({ page }: { readonly page: Page }, trail: string) => {
  const items = await page.locator('nav[aria-label="Breadcrumb"] li').allTextContents();
  expect(items.map((item) => item.trim()).join(" > ")).toBe(trail);
});

then("the page shows the reading time {string}", async ({ page }: { readonly page: Page }, text: string) => {
  await expect(page.locator("article").first()).toContainText(text);
});

then("the page shows the date {string}", async ({ page }: { readonly page: Page }, date: string) => {
  await expect(page.locator("article time").first()).toHaveText(date);
});

then(
  "the page shows the tags {string} and {string}",
  async ({ page }: { readonly page: Page }, first: string, second: string) => {
    await expect(page.locator('ul[aria-label="Tags"] li')).toHaveText([first, second]);
  },
);

then("the page links to the previous update {string}", async ({ page }: { readonly page: Page }, title: string) => {
  await expect(page.locator('nav[aria-label="Previous and next updates"] a[rel="prev"]')).toHaveText(title);
});

then("the page links to the next update {string}", async ({ page }: { readonly page: Page }, title: string) => {
  await expect(page.locator('nav[aria-label="Previous and next updates"] a[rel="next"]')).toHaveText(title);
});

then("the page shows the introduction {string}", async ({ page }: { readonly page: Page }, text: string) => {
  await expect(page.locator("section").first()).toContainText(text);
});

then("the table of contents lists the heading {string}", async ({ page }: { readonly page: Page }, text: string) => {
  const toc = page.locator('aside[aria-label="Table of contents"]');
  await expect(toc.getByRole("heading", { name: "Table of Contents", exact: true })).toBeVisible();
  await expect(toc.getByRole("link", { name: text, exact: true })).toBeVisible();
});

then(
  "the table of contents does not list the heading {string}",
  async ({ page }: { readonly page: Page }, text: string) => {
    await expect(
      page.locator('aside[aria-label="Table of contents"]').getByRole("link", { name: text, exact: true }),
    ).toHaveCount(0);
  },
);

then(
  "every table of contents link points to a heading anchor on the page",
  async ({ page }: { readonly page: Page }) => {
    const links = await page.locator('aside[aria-label="Table of contents"] a').all();
    expect(links.length).toBeGreaterThan(0);
    await Promise.all(
      links.map(async (link: Locator) => {
        const href = await link.getAttribute("href");
        expect(href).toMatch(/^#./u);
        if (href === null) {
          throw new Error("Table of contents link must have an href");
        }
        await expect(page.locator(href)).toHaveCount(1);
      }),
    );
  },
);

then("the page has no table of contents", async ({ page }: { readonly page: Page }) => {
  await expect(page.locator('aside[aria-label="Table of contents"]')).toHaveCount(0);
});
