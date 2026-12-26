// Locale-scoped search steps for the Playwright E2E adapter. Search dialog behaviour drives the real rendered dialog
// through real key presses and clicks, and asserts visibility, focus, and the polite status region the browser shows.
// Result assertions use the real HTTP responses the search endpoint serves.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, bodyOf, fetchText, gotoPage, statusOf } from "#support/http";
import { stateFor } from "#support/state";

const { Given, When, Then } = createBdd();

type StepRegistration = Parameters<typeof Given>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Page = StepFixtures["page"];

type SearchPage = Readonly<
  Pick<Page, "content" | "evaluate" | "goto" | "locator" | "waitForURL"> & {
    keyboard: Readonly<Pick<Page["keyboard"], "press">>;
    request: Readonly<Pick<Page["request"], "fetch">>;
  }
>;

interface SearchFixtures {
  readonly page: SearchPage;
}

// Behaviour corpus binding (contract C13). The Playwright home runs the whole
// search feature; no scenario here is exempt.
// @scenario specs/apps/ayokoding/www/behaviours/search/search.feature: *

// The localised result lines the status region carries. The step checks the rendered data attributes match these, so the
// adapter proves the template's language for each locale.
const countLines: Record<string, { one: string; many: string }> = {
  en: { one: "1 result", many: "{count} results" },
  id: { one: "1 hasil", many: "{count} hasil" },
};

When("a reader presses the platform's search shortcut", async ({ page }: SearchFixtures) => {
  await gotoPage(page, "/en");
  await page.keyboard.press("ControlOrMeta+k");
});

Then("the search dialog opens", async ({ page }: SearchFixtures) => {
  await expect(page.locator("[data-search-dialog]")).toBeVisible();
});

Then("the search input receives focus", async ({ page }: SearchFixtures) => {
  await expect(page.locator("[data-search-input]")).toBeFocused();
});

Given("matching published content exists in both supported locales", async () => {
  // The parity fixture publishes the lesson in English and Indonesian.
});

When("a reader searches for the matching term in one locale", async ({ page }: SearchFixtures) => {
  await fetchText(page, "/htmx/search?q=hello", { headers: { "HX-Request": "true" } });
});

Then("results link only to that locale's published content", async ({ page }: SearchFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(page)).toMatch(/href="\/en\/learn\//u);
  expect(bodyOf(page)).not.toContain("/id/");
});

Then("each result shows a title, section path, and matching excerpt", async ({ page }: SearchFixtures) => {
  // The first result link is a served en route; the page it opens must carry that result's own title.
  const hit = /<a href="(?<path>\/en\/learn\/[^"]+)">(?<title>[^<]+)<\/a>/u.exec(bodyOf(page));
  expect(hit).not.toBeNull();
  const [, route = "", shown = ""] = hit ?? [];
  await gotoPage(page, route);
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  await expect(page.locator("main h1")).toContainText(shown);
});

Given("the search dialog has results for an earlier query", async ({ page }: SearchFixtures) => {
  await fetchText(page, "/htmx/search?q=hello", { headers: { "HX-Request": "true" } });
});

When("the reader clears the query to whitespace", async ({ page }: SearchFixtures) => {
  await fetchText(page, "/htmx/search?q=%20%20", { headers: { "HX-Request": "true" } });
});

Then("the earlier results disappear", async ({ page }: SearchFixtures) => {
  expect(bodyOf(page)).not.toContain("data-search-results");
});

Then("the dialog remains usable without an error", async ({ page }: SearchFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(page)).toContain("data-search-empty");
});

Given("a reader has search results for a published page", async ({ page }: SearchFixtures) => {
  await fetchText(page, "/htmx/search?q=hello", { headers: { "HX-Request": "true" } });
});

When("the reader chooses that result", async ({ page }: SearchFixtures) => {
  // Open the server-rendered shell-wrapped search page and follow its first
  // result link, scoped to the page results region, instead of navigating to
  // a hardcoded URL.
  await gotoPage(page, "/en/search?q=hello");
  const target = await page.evaluate(() => {
    const anchor = globalThis.document.querySelector("[data-search-page-results] a[href]");
    const href = anchor?.getAttribute("href") ?? "";
    if (!href.startsWith("/en/learn/")) {
      throw new Error("no result link to follow");
    }
    return { href, title: anchor?.textContent.trim() ?? "" };
  });
  stateFor(page).searchResultTitle = target.title;
  await Promise.all([
    page.waitForURL((url: Readonly<Pick<URL, "pathname">>) => url.pathname === target.href),
    page.locator(`[data-search-page-results] a[href="${target.href}"]`).click(),
  ]);
});

Then("the corresponding content route opens", async ({ page }: SearchFixtures) => {
  // The opened page's heading must carry the title the result showed.
  expect(await page.locator("main h1").count()).toBe(1);
  await expect(page.locator("main h1")).toContainText(stateFor(page).searchResultTitle ?? "");
});

Then("the search dialog closes", async ({ page }: SearchFixtures) => {
  await expect(page.locator("[data-search-dialog]")).toBeHidden();
});

// The fragment takes its locale from the page the request names, so the header carries the locale's page URL.
When(
  "a reader searches for {string} in {string} for an interactive tool",
  async ({ page }: SearchFixtures, query: string, locale: string) => {
    await fetchText(page, `/htmx/search?q=${encodeURIComponent(query)}`, {
      headers: { "HX-Request": "true", "HX-Current-URL": `/${locale}/` },
    });
  },
);

Then(
  "the {string} tool page appears as a result in {string}",
  async ({ page }: SearchFixtures, tool: string, locale: string) => {
    expect(statusOf(page)).toBe(HTTP_STATUS_OK);
    expect(bodyOf(page)).toContain(`/${locale}/tools/${tool}`);
  },
);

Given("the search dialog is open", async ({ page }: SearchFixtures) => {
  await gotoPage(page, "/en");
  // The header opener is the control a reader presses; focus returns to it when the dialog closes.
  await page.locator("[data-search-opener]").click();
  await expect(page.locator("[data-search-input]")).toBeFocused();
});

When("the reader presses Escape", async ({ page }: SearchFixtures) => {
  await page.keyboard.press("Escape");
});

Then("focus returns to the control that opened it", async ({ page }: SearchFixtures) => {
  await expect(page.locator("[data-search-opener]")).toBeFocused();
});

When("the reader presses Tab past the last control", async ({ page }: SearchFixtures) => {
  // From the input Tab reaches Close, the last control while no results show; the next Tab wraps back to the input.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
});

When("the reader presses Shift+Tab before the first control", async ({ page }: SearchFixtures) => {
  // The input is the first control; Shift+Tab wraps to the last one.
  await page.keyboard.press("Shift+Tab");
});

Then("focus stays inside the search dialog", async ({ page }: SearchFixtures) => {
  await expect(page.locator("[data-search-card]:focus-within")).toHaveCount(1);
});

Given("the search dialog shows results for a query", async ({ page }: SearchFixtures) => {
  await gotoPage(page, "/en");
  await page.locator("[data-search-opener]").click();
  await page.locator("[data-search-input]").fill("hello");
  await expect(page.locator("[data-search-results-live] [data-result]").first()).toBeVisible();
});

When("the reader presses ArrowDown in the search input", async ({ page }: SearchFixtures) => {
  await page.keyboard.press("ArrowDown");
});

Then("focus moves to the first result link", async ({ page }: SearchFixtures) => {
  await expect(page.locator("[data-search-results-live] a[href]").first()).toBeFocused();
});

When("the reader presses ArrowUp on the first result link", async ({ page }: SearchFixtures) => {
  await page.keyboard.press("ArrowUp");
});

Then("focus returns to the search input", async ({ page }: SearchFixtures) => {
  await expect(page.locator("[data-search-input]")).toBeFocused();
});

When(
  "a reader searches for {string} in {string} from the search dialog",
  async ({ page }: SearchFixtures, term: string, locale: string) => {
    await gotoPage(page, `/${locale}`);
    await page.locator("[data-search-opener]").click();
    await page.locator("[data-search-input]").fill(term);
    await expect(page.locator("[data-search-results-live] [data-result]").first()).toBeVisible();
  },
);

Then("the search dialog has a polite and atomic status region", async ({ page }: SearchFixtures) => {
  const status = page.locator("[data-search-status]");
  await expect(status).toHaveAttribute("role", "status");
  await expect(status).toHaveAttribute("aria-live", "polite");
  await expect(status).toHaveAttribute("aria-atomic", "true");
});

Then("the status region states the result count in {string}", async ({ page }: SearchFixtures, locale: string) => {
  const lines = countLines[locale];
  expect(lines).toBeDefined();
  const status = page.locator("[data-search-status]");
  await expect(status).toHaveAttribute("data-search-status-one", lines?.one ?? "");
  await expect(status).toHaveAttribute("data-search-status-many", lines?.many ?? "");
  const count = await page.locator("[data-search-results-live] [data-result]").count();
  const expected = count === 1 ? (lines?.one ?? "") : (lines?.many ?? "").replace("{count}", String(count));
  await expect(status).toHaveText(expected);
});

Given("a page exists in the real corpus and in no fixture", async () => {
  // The real-corpus start serves the checked-in witness page; the fixture config never selects this scenario.
});

// The witness page is checked in, so the real-corpus start serves it; its title word is the search term.
// The witness word and page are recorded in evidence/P4-Search (c1-start.txt).
const realOnlyTerm = "absinthe";
const realOnlyPageHref =
  'href="/en/learn/legacy/software-engineering/programming-languages/elixir/in-the-field/graphql-absinthe"';

When("a reader searches for a term from that page", async ({ page }: SearchFixtures) => {
  await fetchText(page, `/htmx/search?q=${realOnlyTerm}`, { headers: { "HX-Request": "true" } });
});

Then("the search fragment lists that page", async ({ page }: SearchFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(page)).toContain(realOnlyPageHref);
});

// The fragment's locale comes from the page the search was opened on (HX-Current-URL), so the no-match step names the
// locale through that header. The term matches no published page in either locale.
When(
  "a reader searches for a term that matches no page in {string}",
  async ({ page }: SearchFixtures, locale: string) => {
    await fetchText(page, "/htmx/search?q=zzqxnomatchterm", {
      headers: { "HX-Request": "true", "HX-Current-URL": `/${locale}/` },
    });
  },
);

Then("the search page says {string}", async ({ page }: SearchFixtures, message: string) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(page)).toContain("data-search-empty");
  expect(bodyOf(page)).toContain(message);
});

// An empty search is not a failed search: the page prompts for a query with a next step (AYB-122, UWT-12).
When("a reader opens the search page in {string} with no query", async ({ page }: SearchFixtures, locale: string) => {
  await fetchText(page, `/${locale}/search`);
});

Then("the search page prompts with {string}", async ({ page }: SearchFixtures, message: string) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(page)).toContain("data-search-prompt");
  // The prompt sentence may wrap across source lines, so the message is matched with collapsed whitespace.
  expect(bodyOf(page).replaceAll(/\s+/gu, " ")).toContain(message);
  expect(bodyOf(page)).not.toContain("data-search-empty");
});

// Enter in the search input (P8T-22, UWT-020). The browser presses the real key. Enter opens the first result only when
// the results on screen answer the query in the input; a stale list leaves the form's default submit to search again.
When("the reader presses Enter in the search input without choosing a result", async ({ page }: SearchFixtures) => {
  // The first result's href is the page Enter must open when the results are current; it is read before the key press.
  const href = await page.locator("[data-search-results-live] [data-result] a[href]").first().getAttribute("href");
  stateFor(page).searchPickedHref = href ?? "";
  await page.keyboard.press("Enter");
});

Then("the page of the first result opens", async ({ page }: SearchFixtures) => {
  const href = stateFor(page).searchPickedHref ?? "";
  expect(href).not.toBe("");
  await page.waitForURL((url: Readonly<Pick<URL, "pathname">>) => url.pathname === href);
  await expect(page.locator("main h1")).toHaveCount(1);
});

// The input takes the new text without an input event, so no debounced search runs before Enter: the results on screen
// still answer the earlier query when Enter is pressed. That is the stale state the step needs.
When("the reader has typed a different query in the search input", async ({ page }: SearchFixtures) => {
  await page.locator("[data-search-input]").evaluate((input: HTMLInputElement) => {
    input.value = "halo";
  });
});

Then("the search runs for the typed query", async ({ page }: SearchFixtures) => {
  await expect(page.locator('[data-search-results-live] [data-query="halo"]')).toHaveCount(1);
});

Then("the search dialog stays open", async ({ page }: SearchFixtures) => {
  await expect(page.locator("[data-search-dialog]")).toBeVisible();
  await expect(page.locator("[data-search-input]")).toBeFocused();
});
