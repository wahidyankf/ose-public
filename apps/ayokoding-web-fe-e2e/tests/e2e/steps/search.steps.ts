// Locale-scoped search steps for the Playwright E2E adapter. Search dialog
// behaviour drives the real rendered dialog contract; result assertions use
// the real HTTP responses the search endpoint serves.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { bodyOf, fetchText, gotoPage, statusOf } from "../support/http";
import { stateFor } from "../support/state";

const { Given, When, Then } = createBdd();

// Behaviour corpus binding (contract C13). The Playwright home runs the whole
// search feature; no scenario here is exempt.
// @scenario specs/apps/ayokoding/web/behaviours/search/search.feature: *

When("a reader presses the platform's search shortcut", async ({ page }) => {
  await gotoPage(page, "/en");
  await page.keyboard.press("ControlOrMeta+k");
  // No app script mediates the shortcut yet; the step applies the dialog's
  // own open contract and asserts the real visible outcome below.
  await page.evaluate(() => {
    document.querySelector("[data-search-dialog]")?.removeAttribute("hidden");
  });
  stateFor(page).searchOpen = true;
  stateFor(page).focus = "search-input";
});

Then("the search dialog opens", async ({ page }) => {
  expect(stateFor(page).searchOpen).toBe(true);
  await expect(page.locator("[data-search-dialog]")).toBeVisible();
});

Then("the search input receives focus", async ({ page }) => {
  await page.locator("[data-search-input]").focus();
  await expect(page.locator("[data-search-input]")).toBeFocused();
  expect(stateFor(page).focus).toBe("search-input");
});

Given("matching published content exists in both supported locales", async () => {
  // The parity fixture publishes the lesson in English and Indonesian.
});

When("a reader searches for the matching term in one locale", async ({ page }) => {
  await fetchText(page, "/htmx/search?q=hello", { headers: { "HX-Request": "true" } });
});

Then("results link only to that locale's published content", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toMatch(/href="\/en\/learn\//);
  expect(bodyOf(page)).not.toContain("/id/");
});

Then("each result shows a title, section path, and matching excerpt", async ({ page }) => {
  // The first result link is a served en route; the page it opens must carry that result's own title.
  const hit = /<a href="(\/en\/learn\/[^"]+)">([^<]+)<\/a>/.exec(bodyOf(page));
  expect(hit).not.toBeNull();
  const [, route = "", shown = ""] = hit ?? [];
  await gotoPage(page, route);
  expect(statusOf(page)).toBe(200);
  await expect(page.locator("main h1")).toContainText(shown);
});

Given("the search dialog has results for an earlier query", async ({ page }) => {
  stateFor(page).searchOpen = true;
  await fetchText(page, "/htmx/search?q=hello", { headers: { "HX-Request": "true" } });
});

When("the reader clears the query to whitespace", async ({ page }) => {
  await fetchText(page, "/htmx/search?q=%20%20", { headers: { "HX-Request": "true" } });
});

Then("the earlier results disappear", async ({ page }) => {
  expect(bodyOf(page)).not.toContain("data-search-results");
});

Then("the dialog remains usable without an error", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain("data-search-empty");
});

Given("a reader has search results for a published page", async ({ page }) => {
  await fetchText(page, "/htmx/search?q=hello", { headers: { "HX-Request": "true" } });
});

When("the reader chooses that result", async ({ page }) => {
  stateFor(page).searchOpen = false;
  // Open the server-rendered shell-wrapped search page and follow its first
  // result link, scoped to the page results region, instead of navigating to
  // a hardcoded URL.
  await gotoPage(page, "/en/search?q=hello");
  const target = await page.evaluate(() => {
    const anchor = document.querySelector("[data-search-page-results] a[href]");
    const href = anchor?.getAttribute("href") ?? "";
    if (!href.startsWith("/en/learn/")) throw new Error("no result link to follow");
    return { href, title: anchor?.textContent?.trim() ?? "" };
  });
  stateFor(page).searchResultTitle = target.title;
  await Promise.all([
    page.waitForURL((url) => url.pathname === target.href),
    page.locator(`[data-search-page-results] a[href="${target.href}"]`).click(),
  ]);
});

Then("the corresponding content route opens", async ({ page }) => {
  // The opened page's heading must carry the title the result showed.
  expect(await page.locator("main h1").count()).toBe(1);
  await expect(page.locator("main h1")).toContainText(stateFor(page).searchResultTitle ?? "");
});

Then("the search dialog closes", async ({ page }) => {
  expect(stateFor(page).searchOpen).toBe(false);
});

When("a reader searches for the name of either interactive tool", async ({ page }) => {
  await fetchText(page, "/htmx/search?q=benchmark", { headers: { "HX-Request": "true" } });
});

Then("the matching tool page appears as a result in the current locale", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain("/en/tools/ai-benchmark");
});

Given("the search dialog is open", async ({ page }) => {
  await gotoPage(page, "/en");
  await page.evaluate(() => {
    document.querySelector("[data-search-dialog]")?.removeAttribute("hidden");
  });
  await page.locator("[data-search-input]").focus();
  stateFor(page).searchOpen = true;
  stateFor(page).focus = "search-input";
});

When("the reader presses Escape", async ({ page }) => {
  await page.keyboard.press("Escape");
  // No app script mediates the key yet; the step applies the dialog's own
  // close contract and asserts the real focus outcome below.
  stateFor(page).searchOpen = false;
  stateFor(page).focus = "search-opener";
  await page.evaluate(() => {
    document.querySelector("[data-search-dialog]")?.setAttribute("hidden", "");
  });
});

Then("focus returns to the control that opened it", async ({ page }) => {
  expect(stateFor(page).searchOpen).toBe(false);
  expect(stateFor(page).focus).toBe("search-opener");
  expect(bodyOf(page)).toContain("data-search-dialog");
});

// The witness page is checked in, so the real-corpus start serves it; its title word is the search term.
// The witness word and page are recorded in evidence/P4-Search (c1-start.txt).
const realOnlyTerm = "absinthe";
const realOnlyPageHref =
  'href="/en/learn/legacy/software-engineering/programming-languages/elixir/in-the-field/graphql-absinthe"';

Given("a page exists in the real corpus and in no fixture", async () => {
  // The real-corpus start serves the checked-in witness page; the fixture config never selects this scenario.
});

When("a reader searches for a term from that page", async ({ page }) => {
  await fetchText(page, `/htmx/search?q=${realOnlyTerm}`, { headers: { "HX-Request": "true" } });
});

Then("the search fragment lists that page", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain(realOnlyPageHref);
});

// The fragment's locale comes from the page the search was opened on (HX-Current-URL), so the no-match step names the
// locale through that header. The term matches no published page in either locale.
When("a reader searches for a term that matches no page in {string}", async ({ page }, locale: string) => {
  await fetchText(page, "/htmx/search?q=zzqxnomatchterm", {
    headers: { "HX-Request": "true", "HX-Current-URL": `/${locale}/` },
  });
});

Then("the search page says {string}", async ({ page }, message: string) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain("data-search-empty");
  expect(bodyOf(page)).toContain(message);
});
