// @scenario specs/apps/organiclever/www/behaviours/frontend/home/home.feature: Coming-soon headline visible
// @scenario specs/apps/organiclever/www/behaviours/frontend/home/home.feature: Coming-soon page explains the product is paused
// @scenario specs/apps/organiclever/www/behaviours/frontend/home/home.feature: Coming-soon page has no forms

/**
 * Step definitions for the OrganicLever coming-soon page.
 *
 * Covers: specs/apps/organiclever/www/behaviours/frontend/home/home.feature
 *
 * playwright-bdd treats all keyword registrations (Given/When/Then) as synonyms,
 * so each unique step pattern must be registered exactly once.
 */
import { createBdd, test } from "playwright-bdd";
import type { Page } from "@playwright/test";

const { Given: given, Then: then } = createBdd();
const { expect } = test;

given("I navigate to the coming-soon page", async ({ page }: { readonly page: Page }) => {
  await page.goto("/");
  await page.waitForLoadState("domcontentloaded");
});

then("I see text {string}", async ({ page }: { readonly page: Page }, text: string) => {
  await expect(page.getByText(text).first()).toBeVisible();
});

then("the page has no forms", async ({ page }: { readonly page: Page }) => {
  await expect(page.locator("form")).toHaveCount(0);
  await expect(page.locator("input, select, textarea")).toHaveCount(0);
});
