import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The landing page is served at / with the site title
// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: Hero shows the title and mission description
// @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: Hero links to About and to GitHub

const { When, Then } = createBdd();

When("the landing page is rendered", async ({ page }) => {
  await page.goto("/");
});

Then("the page title is {string}", async ({ page }, title: string) => {
  await expect(page).toHaveTitle(title);
});

Then("the hero section displays the title {string}", async ({ page }, title: string) => {
  await expect(page.locator("section h2").first()).toHaveText(title);
});

Then("the hero section displays a description of the platform mission", async ({ page }) => {
  await expect(page.locator("section").first()).toContainText("Sharia");
});

Then("the hero section contains a {string} link to {string}", async ({ page }, text: string, href: string) => {
  const link = page.locator("section").first().getByRole("link", { name: text });
  await expect(link).toHaveAttribute("href", href);
});

Then("the hero section contains a {string} link", async ({ page }, text: string) => {
  await expect(page.locator("section").first().getByRole("link", { name: text }).first()).toBeVisible();
});
