import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

const SCROLL_DELTA_PX = 150;
const EXPECTED_SCROLL_OFFSET_PX = 150;

// Scenario bindings: each scenario below runs in this file at integration and e2e levels (repo-config.yml).
// @scenario specs/libs/ts-web-ui/behaviours/command/command.feature: A command palette filters items as the user types and runs the chosen item
// @scenario specs/libs/ts-web-ui/behaviours/command/command.feature: A command palette shows its empty message when nothing matches
// @scenario specs/libs/ts-web-ui/behaviours/dropdown-menu/dropdown-menu.feature: A dropdown menu opens from its trigger and moves by keyboard
// @scenario specs/libs/ts-web-ui/behaviours/dropdown-menu/dropdown-menu.feature: Checkbox and radio items show and change their selection
// @scenario specs/libs/ts-web-ui/behaviours/tabs/tabs.feature: Activating a tab shows its panel and hides the others
// @scenario specs/libs/ts-web-ui/behaviours/tooltip/tooltip.feature: A tooltip shows on hover and on keyboard focus
// @scenario specs/libs/ts-web-ui/behaviours/scroll-area/scroll-area.feature: A scroll area scrolls overflowing content
// @scenario specs/libs/ts-web-ui/behaviours/separator/separator.feature: A separator renders horizontal or vertical and decorative by default
// @scenario specs/libs/ts-web-ui/behaviours/table/table.feature: A table exposes header, body, rows, cells, and caption as table semantics
// @scenario specs/libs/ts-web-ui/behaviours/highlight-text/highlight-text.feature: Every case-insensitive match is marked
// @scenario specs/libs/ts-web-ui/behaviours/scroll-to-top/scroll-to-top.feature: The button appears past the threshold and scrolls the page to the top
// @scenario specs/libs/ts-web-ui/behaviours/search-component/search-component.feature: Typing updates the term and URL; Clear search empties both
// @scenario specs/libs/ts-web-ui/behaviours/theme-toggle/theme-toggle.feature: The toggle switches the theme, relabels itself, and remembers the choice

type StepPage = Readonly<
  Pick<
    Page,
    | "addInitScript"
    | "evaluate"
    | "getByPlaceholder"
    | "getByRole"
    | "getByTestId"
    | "getByText"
    | "goto"
    | "locator"
    | "url"
    | "waitForFunction"
  > & {
    keyboard: Readonly<Pick<Page["keyboard"], "press">>;
    mouse: Readonly<Pick<Page["mouse"], "move" | "wheel">>;
  }
>;

interface StepFixtures {
  readonly page: StepPage;
}

const { Given, When, Then } = createBdd();
const STORYBOOK_ROOT = "#storybook-root";
const HARNESS_ID = "verification-bddharness--default";

async function loadHarness(
  page: StepPage,
  caseName: string,
  options: Readonly<Record<string, string>> = {},
): Promise<void> {
  const parameters = new globalThis.URLSearchParams({ id: HARNESS_ID, viewMode: "story", case: caseName, ...options });
  await page.goto(`/iframe.html?${parameters.toString()}`);
  await expect(page.locator(STORYBOOK_ROOT)).toBeAttached();
  await page.waitForFunction(
    () =>
      (globalThis.document.querySelector("#storybook-root")?.childNodes.length ?? 0) > 0 ||
      globalThis.document.querySelector('[role="dialog"]'),
  );
  await page.evaluate(async () => globalThis.document.fonts.ready);
}

/**
 * A Radix menu closes after an item is chosen, so reopen it when a step needs to read it.
 * @param {StepPage} page - The story page used to check the menu and click its trigger when closed.
 */
async function ensureMenuOpen(page: StepPage): Promise<void> {
  if (!(await page.getByRole("menu").isVisible())) {
    await page.locator('[data-testid="menu-trigger"]').click();
  }
}

// Command palette (command.feature)
Given('a command palette lists the items "Home", "Settings", and "Sign out"', async ({ page }: StepFixtures) => {
  await loadHarness(page, "command");
});

When(/^the user types "(?<text>[^"]*)" into the command palette$/u, async ({ page }: StepFixtures, text: string) => {
  await page.getByPlaceholder("Type a command...").fill(text);
});

Then(/^only the item "(?<item>[^"]+)" is listed$/u, async ({ page }: StepFixtures, item: string) => {
  await expect(page.getByRole("option")).toHaveCount(1);
  await expect(page.getByRole("option", { name: item })).toBeVisible();
});

When(/^the user chooses the item "(?<item>[^"]+)"$/u, async ({ page }: StepFixtures, item: string) => {
  await page.getByRole("option", { name: item }).click();
});

Then(/^the chosen item is "(?<item>[^"]+)"$/u, async ({ page }: StepFixtures, item: string) => {
  await expect(page.getByTestId("event-probe")).toHaveText(item);
});

Then(/^the empty message "(?<message>[^"]+)" is shown$/u, async ({ page }: StepFixtures, message: string) => {
  await expect(page.getByText(message)).toBeVisible();
});

// Dropdown menu (dropdown-menu.feature)
Given(/^a dropdown menu with the items "Profile", "Billing", and "Log out"$/u, async ({ page }: StepFixtures) => {
  await loadHarness(page, "dropdown-menu");
});

Given(
  /^a dropdown menu with the checkbox item "Show hidden" and the radio items "Small" and "Large"$/u,
  async ({ page }: StepFixtures) => {
    await loadHarness(page, "dropdown-options");
  },
);

When("the user clicks the menu trigger", async ({ page }: StepFixtures) => {
  await page.locator('[data-testid="menu-trigger"]').click();
});

Then(/^the menu lists the items "Profile", "Billing", and "Log out"$/u, async ({ page }: StepFixtures) => {
  await Promise.all(
    ["Profile", "Billing", "Log out"].map(async (item): Promise<void> => {
      await expect(page.getByRole("menuitem", { name: item })).toBeVisible();
    }),
  );
});

When("the user presses ArrowDown in the menu", async ({ page }: StepFixtures) => {
  await page.keyboard.press("ArrowDown");
});

Then(/^the item "(?<item>[^"]+)" has keyboard focus$/u, async ({ page }: StepFixtures, item: string) => {
  await expect(page.getByRole("menuitem", { name: item })).toBeFocused();
});

When(/^the user clicks the checkbox item "(?<item>[^"]+)"$/u, async ({ page }: StepFixtures, item: string) => {
  await ensureMenuOpen(page);
  await page.getByRole("menuitemcheckbox", { name: item }).click();
});

Then(/^the checkbox item "(?<item>[^"]+)" is checked$/u, async ({ page }: StepFixtures, item: string) => {
  await ensureMenuOpen(page);
  await expect(page.getByRole("menuitemcheckbox", { name: item })).toHaveAttribute("aria-checked", "true");
});

When(/^the user selects the radio item "(?<item>[^"]+)"$/u, async ({ page }: StepFixtures, item: string) => {
  await ensureMenuOpen(page);
  await page.getByRole("menuitemradio", { name: item }).click();
});

Then(
  /^the radio item "(?<checked>[^"]+)" is checked and the radio item "(?<unchecked>[^"]+)" is not checked$/u,
  async ({ page }: StepFixtures, checked: string, unchecked: string) => {
    await ensureMenuOpen(page);
    await expect(page.getByRole("menuitemradio", { name: checked })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("menuitemradio", { name: unchecked })).toHaveAttribute("aria-checked", "false");
  },
);

// Tabs (tabs.feature)
Given(/^tabs "Overview" and "Details" with the "Overview" panel showing$/u, async ({ page }: StepFixtures) => {
  await loadHarness(page, "tabs");
});

When(/^the user activates the "(?<tab>[^"]+)" tab$/u, async ({ page }: StepFixtures, tab: string) => {
  await page.getByRole("tab", { name: tab }).click();
});

Then(/^the "(?<tab>[^"]+)" panel is shown$/u, async ({ page }: StepFixtures, tab: string) => {
  await expect(page.getByText(`${tab} panel`)).toBeVisible();
});

Then(/^the "(?<tab>[^"]+)" panel is hidden$/u, async ({ page }: StepFixtures, tab: string) => {
  await expect(page.getByText(`${tab} panel`)).toHaveCount(0);
});

// Tooltip (tooltip.feature)
Given(
  /^a button labelled "(?<label>[^"]+)" with the tooltip "(?<tooltip>[^"]+)"$/u,
  async ({ page }: StepFixtures, label: string, tooltip: string) => {
    await loadHarness(page, "tooltip", { label, tooltip });
    await expect(page.getByRole("button", { name: label })).toBeVisible();
  },
);

When("the user hovers the button", async ({ page }: StepFixtures) => {
  await page.locator(STORYBOOK_ROOT).getByRole("button").hover();
});

When("the user moves the pointer away and focuses the button with the keyboard", async ({ page }: StepFixtures) => {
  await page.mouse.move(0, 0);
  await page.locator(STORYBOOK_ROOT).getByRole("button").focus();
});

Then(/^the tooltip "(?<text>[^"]+)" is shown$/u, async ({ page }: StepFixtures, text: string) => {
  await expect(page.locator('[data-slot="tooltip-content"]').filter({ hasText: text })).toBeVisible();
});

Then(/^the tooltip "(?<text>[^"]+)" is shown on keyboard focus$/u, async ({ page }: StepFixtures, text: string) => {
  await expect(page.locator('[data-slot="tooltip-content"]').filter({ hasText: text })).toBeVisible();
});

// Scroll area (scroll-area.feature)
Given("a scroll area 100 pixels tall holding 400 pixels of content", async ({ page }: StepFixtures) => {
  await loadHarness(page, "scroll-area");
});

When("the user scrolls the area down by 150 pixels", async ({ page }: StepFixtures) => {
  await page.locator('[data-slot="scroll-area-viewport"]').hover();
  await page.mouse.wheel(0, SCROLL_DELTA_PX);
});

Then("the scroll area is scrolled to 150 pixels", async ({ page }: StepFixtures) => {
  await expect
    .poll(async () =>
      page
        .locator('[data-slot="scroll-area-viewport"]')
        .evaluate((element: Readonly<Pick<Element, "scrollTop">>) => element.scrollTop),
    )
    .toBe(EXPECTED_SCROLL_OFFSET_PX);
});

// Separator (separator.feature)
Given(
  /^a separator with orientation "(?<orientation>[^"]+)" and decorative "(?<decorative>[^"]+)"$/u,
  async ({ page }: StepFixtures, orientation: string, decorative: string) => {
    await loadHarness(page, "separator", { orientation, decorative });
  },
);

Then(
  /^the separator has the orientation "(?<orientation>[^"]+)"$/u,
  async ({ page }: StepFixtures, orientation: string) => {
    await expect(page.locator('[data-slot="separator"]')).toHaveAttribute("data-orientation", orientation);
  },
);

Then(/^the separator has the role "(?<role>[^"]+)"$/u, async ({ page }: StepFixtures, role: string) => {
  await expect(page.locator('[data-slot="separator"]')).toHaveAttribute("role", role);
});

// Table (table.feature)
Given(
  /^a table with the caption "(?<caption>[^"]+)", the column header "(?<header>[^"]+)", and the body row cell "(?<cell>[^"]+)"$/u,
  async ({ page }: StepFixtures, caption: string, header: string, cell: string) => {
    await loadHarness(page, "table", { caption, header, cell });
  },
);

Then(/^the table has the caption "(?<caption>[^"]+)"$/u, async ({ page }: StepFixtures, caption: string) => {
  await expect(page.getByRole("table").locator("caption")).toHaveText(caption);
});

Then(/^the table has the column header "(?<header>[^"]+)"$/u, async ({ page }: StepFixtures, header: string) => {
  await expect(page.getByRole("columnheader", { name: header })).toBeVisible();
});

Then(/^the table has a body row with the cell "(?<cell>[^"]+)"$/u, async ({ page }: StepFixtures, cell: string) => {
  await expect(page.locator("tbody tr").getByRole("cell", { name: cell })).toBeVisible();
});

// Highlight text (highlight-text.feature)
Given(
  /^the text "(?<text>[^"]+)" is highlighted for the search "(?<term>[^"]+)"$/u,
  async ({ page }: StepFixtures, text: string, term: string) => {
    await loadHarness(page, "highlight", { text, term });
  },
);

Then(
  /^the marked parts are "(?<first>[^"]+)" and "(?<second>[^"]+)"$/u,
  async ({ page }: StepFixtures, first: string, second: string) => {
    await expect(page.locator("mark")).toHaveText([first, second]);
  },
);

// Scroll to top (scroll-to-top.feature)
Given(
  /^the page is scrolled to (?<cap29>\d+) pixels with a threshold of (?<cap62>\d+) pixels$/u,
  async ({ page }: StepFixtures, y: string, threshold: string) => {
    await loadHarness(page, "scroll-to-top", { threshold });
    await page.evaluate((top) => {
      globalThis.scrollTo(0, top);
    }, Number(y));
    await expect.poll(async () => page.evaluate(() => globalThis.scrollY)).toBe(Number(y));
  },
);

Then("the scroll to top button is hidden", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("button", { name: "Scroll to top" })).toHaveCount(0);
});

When(/^the user scrolls the page to (?<cap37>\d+) pixels$/u, async ({ page }: StepFixtures, y: string) => {
  await page.evaluate((top) => {
    globalThis.scrollTo(0, top);
  }, Number(y));
  await expect.poll(async () => page.evaluate(() => globalThis.scrollY)).toBe(Number(y));
});

Then("the scroll to top button is shown", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("button", { name: "Scroll to top" })).toBeVisible();
});

When("the user clicks the scroll to top button", async ({ page }: StepFixtures) => {
  await page.getByRole("button", { name: "Scroll to top" }).click();
});

Then(/^the page is scrolled to (?<cap32>\d+) pixels$/u, async ({ page }: StepFixtures, y: string) => {
  await expect.poll(async () => page.evaluate(() => globalThis.scrollY)).toBe(Number(y));
});

// Search component (search-component.feature)
Given("the search box is empty", async ({ page }: StepFixtures) => {
  await loadHarness(page, "search");
  await expect(page.getByPlaceholder("Search posts")).toHaveValue("");
});

When(/^the user types "(?<text>[^"]+)" into the search box$/u, async ({ page }: StepFixtures, text: string) => {
  await page.getByPlaceholder("Search posts").fill(text);
});

Then(
  /^the search term is "(?<term>[^"]*)" and the page URL has the query "q" set to "(?<query>[^"]*)"$/u,
  async ({ page }: StepFixtures, term: string, query: string) => {
    await expect(page.getByPlaceholder("Search posts")).toHaveValue(term);
    expect(new globalThis.URL(page.url()).searchParams.get("q")).toBe(query);
  },
);

When("the user clicks Clear search", async ({ page }: StepFixtures) => {
  await page.getByRole("button", { name: "Clear search" }).click();
});

Then('the search term is empty and the page URL has no query "q"', async ({ page }: StepFixtures) => {
  await expect(page.getByPlaceholder("Search posts")).toHaveValue("");
  expect(new globalThis.URL(page.url()).searchParams.has("q")).toBe(false);
});

// Theme toggle (theme-toggle.feature)
Given(/^the theme is "(?<theme>[^"]+)"$/u, async ({ page }: StepFixtures, theme: string) => {
  await page.addInitScript((stored) => {
    globalThis.localStorage.setItem("theme", stored);
  }, theme);
  await loadHarness(page, "theme-toggle");
});

When("the user clicks the theme toggle", async ({ page }: StepFixtures) => {
  await page.getByRole("button", { name: /Switch to (?<theme>light|dark) theme/u }).click();
});

Then(
  /^the page theme is "(?<theme>[^"]+)" and the toggle is labelled "(?<label>[^"]+)"$/u,
  async ({ page }: StepFixtures, theme: string, label: string) => {
    await expect(page.getByRole("button", { name: label })).toBeVisible();
    const isLight = await page.evaluate(() => globalThis.document.documentElement.classList.contains("light-theme"));
    expect(isLight).toBe(theme === "light");
  },
);

Then(/^the stored theme is "(?<theme>[^"]+)"$/u, async ({ page }: StepFixtures, theme: string) => {
  await expect.poll(async () => page.evaluate(() => globalThis.localStorage.getItem("theme"))).toBe(theme);
});
