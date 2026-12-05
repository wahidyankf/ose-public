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
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";

const { Given, Then } = createBdd();

Given("I navigate to the coming-soon page", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("domcontentloaded");
});

Then("I see text {string}", async ({ page }, text: string) => {
  await expect(page.getByText(text).first()).toBeVisible();
});

Then("the page has no forms", async ({ page }) => {
  await expect(page.locator("form")).toHaveCount(0);
  await expect(page.locator("input, select, textarea")).toHaveCount(0);
});
