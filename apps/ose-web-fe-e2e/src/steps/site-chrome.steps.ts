import { expect, type Page, type Locator } from "@playwright/test";
import { createBdd } from "playwright-bdd";

// @scenario specs/apps/ose/web/behaviours/frontend/site-chrome/theme-toggle.feature: The header offers a theme toggle
// @scenario specs/apps/ose/web/behaviours/frontend/site-chrome/theme-toggle.feature: A visitor without a saved choice follows the system colour scheme
// @scenario specs/apps/ose/web/behaviours/frontend/site-chrome/theme-toggle.feature: A chosen dark theme persists across reload
// @scenario specs/apps/ose/web/behaviours/frontend/site-chrome/theme-toggle.feature: A chosen light theme overrides a dark system colour scheme and persists across reload
// @scenario specs/apps/ose/web/behaviours/frontend/site-chrome/site-header.feature: Every header link is visible on a phone-width screen
// @scenario specs/apps/ose/web/behaviours/frontend/site-chrome/site-header.feature: The search button and theme toggle stay on screen on a phone-width screen

const { Given, When, Then } = createBdd();

// The computed body backgrounds of the light and dark palettes in site.css.
const THEME_BACKGROUND: Record<string, string> = {
  dark: "rgb(2, 8, 23)",
  light: "rgb(252, 252, 253)",
};

function themeToggle(page: Page): Locator {
  return page.locator("header").getByRole("button", { name: "Toggle theme", exact: true });
}

async function expectWithinWidth(locator: Locator, page: Page): Promise<void> {
  const width = page.viewportSize()?.width ?? 0;
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(width);
}

Given("the system colour scheme is {string}", async ({ page }, scheme: string) => {
  await page.emulateMedia({ colorScheme: scheme === "dark" ? "dark" : "light" });
});

Given("the visitor's screen is {int} pixels wide", async ({ page }, width: number) => {
  await page.setViewportSize({ width, height: 800 });
});

When("a visitor opens the home page", async ({ page }) => {
  await page.goto("/");
});

When("the visitor chooses the {string} theme with the theme toggle", async ({ page }, theme: string) => {
  // The toggle cycles light, dark, system; a missing stored value means system.
  for (let attempt = 0; attempt < 3; attempt++) {
    const stored = await page.evaluate("window.localStorage.getItem('theme')");
    if ((stored ?? "system") === theme) return;
    await themeToggle(page).click();
  }
  expect(await page.evaluate("window.localStorage.getItem('theme')")).toBe(theme);
});

When("the visitor reloads the page", async ({ page }) => {
  await page.reload();
});

Then("the header contains a {string} button", async ({ page }, name: string) => {
  await expect(page.locator("header").getByRole("button", { name, exact: true })).toBeVisible();
});

Then("the page uses the {string} theme", async ({ page }, theme: string) => {
  await expect(page.locator("body")).toHaveCSS("background-color", THEME_BACKGROUND[theme] ?? "");
});

Then("every header link is visible within the screen width", async ({ page }) => {
  const links = page.locator("header nav a");
  const count = await links.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    await expectWithinWidth(links.nth(index), page);
  }
});

Then("the header search button is visible within the screen width", async ({ page }) => {
  await expectWithinWidth(page.locator("header").getByRole("link", { name: "Search", exact: true }), page);
});

Then("the header theme toggle is visible within the screen width", async ({ page }) => {
  await expectWithinWidth(themeToggle(page), page);
});
