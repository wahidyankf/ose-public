import type { Page, Locator } from "@playwright/test";
import { createBdd, test } from "playwright-bdd";

// @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/theme-toggle.feature: The header offers a theme toggle
// @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/theme-toggle.feature: A visitor without a saved choice follows the system colour scheme
// @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/theme-toggle.feature: A chosen dark theme persists across reload
// @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/theme-toggle.feature: A chosen light theme overrides a dark system colour scheme and persists across reload
// @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/site-header.feature: Every header link is visible on a phone-width screen
// @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/site-header.feature: The search button and theme toggle stay on screen on a phone-width screen

const { Given: given, When: when, Then: then } = createBdd();
const { expect } = test;
const VIEWPORT_HEIGHT = 800;
const THEME_CHOICES = 3;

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
  if (box === null) {
    throw new Error("Visible header element has no bounding box");
  }
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
}

async function chooseTheme(page: Page, theme: string, remaining: number): Promise<void> {
  const stored = await page.evaluate("window.localStorage.getItem('theme')");
  if (remaining === 0) {
    expect(stored).toBe(theme);
    return;
  }
  if ((stored ?? "system") === theme) {
    return;
  }
  await themeToggle(page).click();
  await chooseTheme(page, theme, remaining - 1);
}

given("the system colour scheme is {string}", async ({ page }: { readonly page: Page }, scheme: string) => {
  await page.emulateMedia({ colorScheme: scheme === "dark" ? "dark" : "light" });
});

given("the visitor's screen is {int} pixels wide", async ({ page }: { readonly page: Page }, width: number) => {
  await page.setViewportSize({ width, height: VIEWPORT_HEIGHT });
});

when("a visitor opens the home page", async ({ page }: { readonly page: Page }) => {
  await page.goto("/");
});

when(
  "the visitor chooses the {string} theme with the theme toggle",
  async ({ page }: { readonly page: Page }, theme: string) => {
    // The toggle cycles light, dark, system; a missing stored value means system.
    await chooseTheme(page, theme, THEME_CHOICES);
  },
);

when("the visitor reloads the page", async ({ page }: { readonly page: Page }) => {
  await page.reload();
});

then("the header contains a {string} button", async ({ page }: { readonly page: Page }, name: string) => {
  await expect(page.locator("header").getByRole("button", { name, exact: true })).toBeVisible();
});

then("the page uses the {string} theme", async ({ page }: { readonly page: Page }, theme: string) => {
  await expect(page.locator("body")).toHaveCSS("background-color", THEME_BACKGROUND[theme] ?? "");
});

then("every header link is visible within the screen width", async ({ page }: { readonly page: Page }) => {
  const links = page.locator("header nav a");
  const count = await links.count();
  expect(count).toBeGreaterThan(0);
  await Promise.all(
    Array.from({ length: count }, async (_, index) => {
      await expectWithinWidth(links.nth(index), page);
    }),
  );
});

then("the header search button is visible within the screen width", async ({ page }: { readonly page: Page }) => {
  await expectWithinWidth(page.locator("header").getByRole("link", { name: "Search", exact: true }), page);
});

then("the header theme toggle is visible within the screen width", async ({ page }: { readonly page: Page }) => {
  await expectWithinWidth(themeToggle(page), page);
});
