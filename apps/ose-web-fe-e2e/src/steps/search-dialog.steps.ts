import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: The header search button opens the search dialog
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: The Cmd K shortcut opens the search dialog
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: Escape closes the search dialog
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: Typing in the dialog lists matching pages as links
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: Arrow keys move through the results and Enter opens the chosen page
// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: The dialog says when nothing matches

const { Then, When } = createBdd();

const DIALOG = "dialog#search-dialog";

When("the visitor clicks the header search button", async ({ page }) => {
  await page.locator("header").getByRole("link", { name: "Search", exact: true }).click();
});

When("the visitor presses {string}", async ({ page }, key: string) => {
  await page.keyboard.press(key);
});

When("the visitor types {string} into the search dialog", async ({ page }, text: string) => {
  await page.locator(`${DIALOG} input[name="q"]`).fill(text);
  // The dialog searches after a short debounce; wait for its answer before the next key.
  const dialog = page.locator(DIALOG);
  await expect(dialog.locator("#search-results a").first().or(dialog.getByText("No results found."))).toBeVisible();
});

Then("the search dialog is open", async ({ page }) => {
  await expect(page.locator(DIALOG)).toHaveJSProperty("open", true);
});

Then("the search dialog is closed", async ({ page }) => {
  await expect(page.locator(DIALOG)).toHaveJSProperty("open", false);
});

Then("the search dialog lists a link to the update {string}", async ({ page }, title: string) => {
  await expect(page.locator(DIALOG).getByRole("link", { name: title }).first()).toBeVisible();
});

Then("the browser shows the update {string}", async ({ page }, title: string) => {
  await expect(page).toHaveURL(/\/updates\/.+/);
  // The update title is the first heading; the body repeats it as its own heading.
  await expect(page.getByRole("heading", { name: title, exact: true }).first()).toBeVisible();
});

Then("the search dialog reports {string}", async ({ page }, message: string) => {
  await expect(page.locator(DIALOG).getByRole("status")).toContainText(message);
});
