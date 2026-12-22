import type { Page } from "@playwright/test";
import { createBdd, test } from "playwright-bdd";

// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The landing page is served at / with the site title
// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: Hero shows the title and mission description
// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: Hero links to About and to GitHub
// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The hero shows the platform tagline
// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The hero describes the platform mission in full
// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The landing page explains why the platform is open source
// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The landing page notes that the platform is in pre-alpha development
// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The header links to Updates, About, Documentation, and GitHub
// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The landing page offers GitHub and RSS feed icon links with accessible names
// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The footer shows the copyright line and the AyoKoding link

const { When: when, Then: then } = createBdd();
const { expect } = test;

when("the landing page is rendered", async ({ page }: { readonly page: Page }) => {
  await page.goto("/");
});

then("the page title is {string}", async ({ page }: { readonly page: Page }, title: string) => {
  await expect(page).toHaveTitle(title);
});

then("the hero section displays the title {string}", async ({ page }: { readonly page: Page }, title: string) => {
  await expect(page.locator("section h1").first()).toHaveText(title);
});

then("the hero section displays a description of the platform mission", async ({ page }: { readonly page: Page }) => {
  await expect(page.locator("section").first()).toContainText("Sharia");
});

then(
  "the hero section contains a {string} link to {string}",
  async ({ page }: { readonly page: Page }, text: string, href: string) => {
    const link = page.locator("section").first().getByRole("link", { name: text });
    await expect(link).toHaveAttribute("href", href);
  },
);

then("the hero section contains a {string} link", async ({ page }: { readonly page: Page }, text: string) => {
  await expect(page.locator("section").first().getByRole("link", { name: text }).first()).toBeVisible();
});

then("the hero section shows the tagline {string}", async ({ page }: { readonly page: Page }, text: string) => {
  await expect(page.locator("section").first()).toContainText(text);
});

then("the hero section shows the paragraph {string}", async ({ page }: { readonly page: Page }, text: string) => {
  await expect(page.locator("section p").filter({ hasText: text }).first()).toBeVisible();
});

then("the home page has the heading {string}", async ({ page }: { readonly page: Page }, text: string) => {
  await expect(page.getByRole("heading", { name: text, exact: true })).toBeVisible();
});

then("the page lists the reason {string}", async ({ page }: { readonly page: Page }, text: string) => {
  await expect(page.locator("section li").filter({ hasText: text }).first()).toBeVisible();
});

then("the page shows the note {string}", async ({ page }: { readonly page: Page }, text: string) => {
  await expect(page.locator("section").first()).toContainText(text);
});

then(
  "the header contains a {string} link to {string}",
  async ({ page }: { readonly page: Page }, text: string, href: string) => {
    const link = page.locator("header").getByRole("link", { name: text, exact: true });
    await expect(link).toHaveAttribute("href", href);
  },
);

then(
  "the page has an icon link named {string} to {string}",
  async ({ page }: { readonly page: Page }, name: string, href: string) => {
    const link = page.locator("section").first().getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", href);
  },
);

then(
  "the footer shows the copyright line for Open Sharia Enterprise Platform under MIT",
  async ({ page }: { readonly page: Page }) => {
    const text = ((await page.locator("footer").textContent()) ?? "").replaceAll(/\s+/gu, " ");
    expect(text).toMatch(/© \d{4} Open Sharia Enterprise Platform · MIT/u);
  },
);

then(
  "the footer contains a {string} link to {string}",
  async ({ page }: { readonly page: Page }, text: string, href: string) => {
    const link = page.locator("footer").getByRole("link", { name: text, exact: true });
    await expect(link).toHaveAttribute("href", href);
  },
);
