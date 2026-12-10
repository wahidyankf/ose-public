// The language menu and the phone navigation sheet (P6-Fix-Shell, AYB-068 to AYB-070), at the real browser. Each step
// asserts the control it needs is present before it acts, so a missing menu or sheet fails the step at once.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { gotoPage } from "../support/http";
import { storedValue } from "../support/storage";
import { stateFor } from "../support/state";
import { primaryPage } from "../support/witness";

const { Given, When, Then } = createBdd();

Given("a reader is on the English browse page with a query string", async ({ page }) => {
  stateFor(page).locale = "en";
  await gotoPage(page, "/en/browse?q=go");
});

When("the reader opens the language menu", async ({ page }) => {
  const trigger = page.locator("[data-locale-trigger]");
  await expect(trigger).toHaveCount(1);
  await trigger.click();
});

Then("the language menu lists English and Indonesia", async ({ page }) => {
  const menu = page.locator('[data-locale-menu][role="menu"]');
  await expect(menu).toBeVisible();
  await expect(menu.locator('[role="menuitem"]')).toHaveCount(2);
  await expect(menu.locator('[role="menuitem"][hreflang="en"]')).toHaveCount(1);
  await expect(menu.locator('[role="menuitem"][hreflang="id"]')).toHaveCount(1);
});

Then("the current language is marked in the language menu", async ({ page }) => {
  await expect(page.locator('[role="menuitem"][data-locale-current]')).toContainText("English");
});

When("the reader chooses Indonesia", async ({ page }) => {
  stateFor(page).locale = "id";
  await page.locator('[role="menuitem"][hreflang="id"]').click();
});

Then("the Indonesian browse page with the same query string opens", async ({ page }) => {
  await expect(page).toHaveURL(/\/id\/browse\?q=go$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
});

Given("a reader is on a course page at {string} pixels wide", async ({ page }, width: string) => {
  await page.setViewportSize({ width: Number(width), height: 800 });
  await gotoPage(page, primaryPage(0).route);
});

When("the reader opens the navigation sheet", async ({ page }) => {
  const opener = page.locator("[data-nav-opener]");
  await expect(opener).toBeVisible();
  await opener.click();
  await expect(page.locator("#mobile-nav")).toBeVisible();
});

Then("the navigation sheet lists the primary links", async ({ page }) => {
  const sheet = page.locator("#mobile-nav");
  // The old sheet's primary links are Learn (/browse) and Tools (/tools), from PRIMARY_NAV_LINKS in the old app.
  await expect(sheet.locator('a[href="/en/browse"]')).toHaveCount(1);
  await expect(sheet.locator('a[href="/en/tools"]')).toHaveCount(1);
});

Then("the navigation sheet lists the content tree of the locale", async ({ page }) => {
  const tree = page.locator("#mobile-nav [data-nav-tree]");
  await expect(tree).toBeVisible();
  await expect(tree.locator("a").first()).toBeVisible();
});

Given("a reader has chosen the wide navigation sheet", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await gotoPage(page, primaryPage(0).route);
  await page.locator("[data-nav-opener]").click();
  await page.locator('#mobile-nav [data-width-preset="360"]').click();
  expect(await storedValue(page, "ayokoding-mobilenav-width")).toBe("360");
});

When("the reader opens the page again", async ({ page }) => {
  await gotoPage(page, primaryPage(0).route);
});

Then("the navigation sheet is wide", async ({ page }) => {
  await page.locator("[data-nav-opener]").click();
  await expect(page.locator("#mobile-nav")).toHaveAttribute("data-width", "360");
});

Then("the navigation sheet offers the default and the wide widths", async ({ page }) => {
  await expect(page.locator('#mobile-nav [data-width-preset="280"]')).toHaveCount(1);
  await expect(page.locator('#mobile-nav [data-width-preset="360"]')).toHaveCount(1);
});

// The phone navigation sheet labels its primary links in the page's language (AYB-068, AYW-034).
Then(
  "the navigation sheet labels its primary links {string} and {string}",
  async ({ page }, learn: string, tools: string) => {
    const lang = (await page.locator("html").getAttribute("lang")) ?? "";
    const sheet = page.locator("#mobile-nav");
    await expect(sheet.locator(`a[href="/${lang}/browse"]`)).toHaveText(learn);
    await expect(sheet.locator(`a[href="/${lang}/tools"]`)).toHaveText(tools);
  },
);
