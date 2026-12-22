import type { Page, Route } from "@playwright/test";
import { createBdd, test } from "playwright-bdd";

// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: The header search button opens the search dialog
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: The Cmd K shortcut opens the search dialog
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: Escape closes the search dialog
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: Typing in the dialog lists matching pages as links
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: Arrow keys move through the results and Enter opens the chosen page
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: The dialog says when nothing matches
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: The dialog handles a malformed search response

const { Then: then, When: when } = createBdd();
const { expect } = test;

const DIALOG = "dialog#search-dialog";

when("the visitor clicks the header search button", async ({ page }: { readonly page: Page }) => {
  await page.locator("header").getByRole("link", { name: "Search", exact: true }).click();
});

when("the visitor presses {string}", async ({ page }: { readonly page: Page }, key: string) => {
  await page.keyboard.press(key);
});

when("the visitor types {string} into the search dialog", async ({ page }: { readonly page: Page }, text: string) => {
  await page.locator(`${DIALOG} input[name="q"]`).fill(text);
  // The dialog searches after a short debounce; wait for its answer before the next key.
  const dialog = page.locator(DIALOG);
  await expect(dialog.locator("#search-results a").first().or(dialog.getByText("No results found."))).toBeVisible();
});

when("the search API returns a malformed result", async ({ page }: { readonly page: Page }) => {
  await page.route("**/api/search?*", async (route: Route) => {
    await route.fulfill({ json: [{ href: "/bad", title: 12, excerpt: "bad" }] });
  });
});

when("the visitor submits a search query", async ({ page }: { readonly page: Page }) => {
  await page.locator(`${DIALOG} input[name="q"]`).fill("bad");
});

then("the search dialog is open", async ({ page }: { readonly page: Page }) => {
  await expect(page.locator(DIALOG)).toHaveJSProperty("open", true);
});

then("the search dialog is closed", async ({ page }: { readonly page: Page }) => {
  await expect(page.locator(DIALOG)).toHaveJSProperty("open", false);
});

then(
  "the search dialog lists a link to the update {string}",
  async ({ page }: { readonly page: Page }, title: string) => {
    await expect(page.locator(DIALOG).getByRole("link", { name: title }).first()).toBeVisible();
  },
);

then("the browser shows the update {string}", async ({ page }: { readonly page: Page }, title: string) => {
  await expect(page).toHaveURL(/\/updates\/.+/u);
  // The update title is the first heading; the body repeats it as its own heading.
  await expect(page.getByRole("heading", { name: title, exact: true }).first()).toBeVisible();
});

then("the search dialog reports {string}", async ({ page }: { readonly page: Page }, message: string) => {
  await expect(page.locator(DIALOG).getByRole("status")).toContainText(message);
});
