// The keyboard and dialog behaviour of the shell (AYB-038, AYB-041, AYB-083 to AYB-087), at the real browser. Each step
// presses the key a reader presses and reads the focused control, so a check proves the behaviour in a real browser.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { gotoPage } from "#support/http";
import { stateFor } from "#support/state";
import { primaryPage, servedPageInLocaleWhere } from "#support/witness";

const noopCallback = (): void => undefined;

const { Given, When, Then } = createBdd();

type StepRegistration = Parameters<typeof Given>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Page = StepFixtures["page"];
type Locator = ReturnType<Page["locator"]>;
type Route = Parameters<Parameters<Page["route"]>[1]>[0];

type ShellKeyboardPage = Readonly<
  Pick<Page, "content" | "evaluate" | "goto" | "locator" | "reload" | "route" | "setViewportSize"> & {
    keyboard: Readonly<Pick<Page["keyboard"], "press">>;
  }
>;

interface ShellKeyboardFixtures {
  readonly page: ShellKeyboardPage;
}

// The `focusNextLinkKey` helper is the key that moves focus to the next control; WebKit on macOS reserves plain Tab for the page.
function focusNextLinkKey(browserName: string): string {
  return browserName === "webkit" && globalThis.process.platform === "darwin" ? "Alt+Tab" : "Tab";
}

// The `sheetControls` helper lists the controls a reader can Tab to in the open phone sheet, in page order. A control inside a closed
// disclosure is not rendered, so it is not listed.
function sheetControls(page: Readonly<Pick<Page, "locator">>): Locator {
  return page.locator("#mobile-nav a[href]:visible, #mobile-nav button:visible, #mobile-nav summary:visible");
}

function languageMenuItem(page: Readonly<Pick<Page, "locator">>, hreflang: string): Locator {
  return page.locator(`[role="menuitem"][hreflang="${hreflang}"]`);
}

Given(
  "a reader is on the {string} course page at {string} pixels wide",
  async ({ page }: ShellKeyboardFixtures, locale: string, width: string) => {
    await page.setViewportSize({ width: Number(width), height: 800 });
    stateFor(page).locale = locale;
    const witness = locale === "en" ? await primaryPage(0) : await servedPageInLocaleWhere("id", () => true, "a page");
    const { route } = witness;
    await gotoPage(page, route);
  },
);

Then(
  "the next Tab press moves focus to the first control of the content, not the sidebar tree",
  async ({ page, browserName }: ShellKeyboardFixtures & Readonly<{ browserName: string }>) => {
    await page.keyboard.press(focusNextLinkKey(browserName));
    const where = await page.evaluate(() => {
      const active = globalThis.document.activeElement;
      return {
        inContent: active?.closest("#content") !== null,
        inSidebar: active?.closest("[data-sidebar-nav]") !== null,
      };
    });
    expect(where).toEqual({ inContent: true, inSidebar: false });
  },
);

Then("the page uses the dark theme before the deferred scripts have run", async ({ page }: ShellKeyboardFixtures) => {
  // The deferred progress script is held back, so only the blocking head script can have set the theme.
  let release: () => void = noopCallback;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/assets/js/progress.js*", async (route: Readonly<Pick<Route, "continue">>) => {
    await held;
    await route.continue();
  });
  await page.reload({ waitUntil: "commit" });
  try {
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  } finally {
    release();
  }
});

Then("the navigation sheet is a modal dialog named {string}", async ({ page }: ShellKeyboardFixtures, name: string) => {
  const sheet = page.locator("#mobile-nav");
  await expect(sheet).toHaveAttribute("role", "dialog");
  await expect(sheet).toHaveAttribute("aria-modal", "true");
  await expect(sheet).toHaveAccessibleName(name);
});

Then("the page behind the navigation sheet is inert", async ({ page }: ShellKeyboardFixtures) => {
  await expect(page.locator("header[data-shell]")).toHaveAttribute("inert", "");
  await expect(page.locator("#main")).toHaveAttribute("inert", "");
});

Then("focus moves to the first control in the navigation sheet", async ({ page }: ShellKeyboardFixtures) => {
  await expect(sheetControls(page).first()).toBeFocused();
});

When("the reader presses Tab on the last control in the navigation sheet", async ({ page }: ShellKeyboardFixtures) => {
  await sheetControls(page).last().focus();
  await page.keyboard.press("Tab");
});

Then("focus wraps to the first control in the navigation sheet", async ({ page }: ShellKeyboardFixtures) => {
  await expect(sheetControls(page).first()).toBeFocused();
});

When(
  "the reader presses Shift+Tab on the first control in the navigation sheet",
  async ({ page }: ShellKeyboardFixtures) => {
    await sheetControls(page).first().focus();
    await page.keyboard.press("Shift+Tab");
  },
);

Then("focus wraps to the last control in the navigation sheet", async ({ page }: ShellKeyboardFixtures) => {
  await expect(sheetControls(page).last()).toBeFocused();
});

When("the reader opens the language menu with the keyboard", async ({ page }: ShellKeyboardFixtures) => {
  await page.locator("[data-locale-trigger]").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[role="menu"][data-locale-menu]')).toBeVisible();
});

Then("focus moves to the current language in the language menu", async ({ page }: ShellKeyboardFixtures) => {
  await expect(page.locator('[role="menuitem"][data-locale-current]')).toBeFocused();
});

When("the reader presses ArrowDown in the language menu", async ({ page }: ShellKeyboardFixtures) => {
  await page.keyboard.press("ArrowDown");
});

Then("focus moves to the Indonesian entry of the language menu", async ({ page }: ShellKeyboardFixtures) => {
  await expect(languageMenuItem(page, "id")).toBeFocused();
});

Then("focus wraps to the English entry of the language menu", async ({ page }: ShellKeyboardFixtures) => {
  await expect(languageMenuItem(page, "en")).toBeFocused();
});

When("the reader presses End in the language menu", async ({ page }: ShellKeyboardFixtures) => {
  await page.keyboard.press("End");
});

When("the reader presses Enter in the language menu", async ({ page }: ShellKeyboardFixtures) => {
  await page.keyboard.press("Enter");
});

When("the reader presses Tab in the language menu", async ({ page }: ShellKeyboardFixtures) => {
  await page.keyboard.press("Tab");
});

Then("the language menu closes", async ({ page }: ShellKeyboardFixtures) => {
  await expect(page.locator("[data-locale-menu]")).toBeHidden();
});

// The control Tab reaches after the trigger differs by engine (WebKit on macOS skips buttons), so the check is the order:
// focus is outside the menu, is not the trigger, and comes after the menu in the document.
Then(
  "focus leaves the language menu and moves forward in the page order, not back to its trigger",
  async ({ page }: ShellKeyboardFixtures) => {
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const menu = globalThis.document.querySelector("[data-locale-menu]");
          const trigger = globalThis.document.querySelector("[data-locale-trigger]");
          const active = globalThis.document.activeElement;
          if (menu === null || trigger === null || active === null) {
            return null;
          }
          const binaryBase = 2;
          return {
            outsideMenu: !menu.contains(active),
            notTrigger: active !== trigger,
            afterMenu:
              Math.floor(menu.compareDocumentPosition(active) / globalThis.Node.DOCUMENT_POSITION_FOLLOWING) %
                binaryBase ===
              1,
          };
        }),
      )
      .toEqual({ outsideMenu: true, notTrigger: true, afterMenu: true });
  },
);

// The `openLocaleHomeAtWidth` helper loads a locale's home page at a width. playwright-bdd matches a step by its text, so the one When
// definition also serves the Given form the P8T-23 hover scenario (AYB-111) uses.
async function openLocaleHomeAtWidth({ page }: ShellKeyboardFixtures, locale: string, width: string): Promise<void> {
  await page.setViewportSize({ width: Number(width), height: 800 });
  stateFor(page).locale = locale;
  await gotoPage(page, `/${locale}`);
}

When("a reader opens the {string} home page at {string} pixels wide", openLocaleHomeAtWidth);

Then("the search button's accessible name is {string}", async ({ page }: ShellKeyboardFixtures, name: string) => {
  await expect(page.locator("[data-search-opener]")).toHaveAccessibleName(name);
});

// The language control keeps the old app's English name in both locales (AYB-101).
Then("the language control's accessible name is {string}", async ({ page }: ShellKeyboardFixtures, name: string) => {
  await expect(page.locator("[data-locale-trigger]")).toHaveAccessibleName(name);
});
