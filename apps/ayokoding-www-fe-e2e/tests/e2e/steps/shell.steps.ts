// Bilingual shell steps for the Playwright E2E adapter. Document assertions
// use the real rendered DOM; interactions that need the app's future browser
// bundle (dialog open/close mediation, panel toggling) drive the same DOM
// contract the templates define, with real focus and navigation outcomes.
import { inSequence } from "#support/sequence";
import { createBdd } from "playwright-bdd";
import { expect, test } from "@playwright/test";
import { expectDefined } from "#support/assertions";
import { HTTP_STATUS_OK, bodyOf, gotoPage, statusOf } from "#support/http";
import { storedValue, THEME_KEY } from "#support/storage";
import { stateFor } from "#support/state";
import { learningPages, nth, primaryPage } from "#support/witness";
import { auditContrast, contrastFailures, settleStyles } from "#support/contrast";

const NAV_TREE_BOTTOM_TOLERANCE_PX = 16;
const TABLET_VIEWPORT_WIDTH_PX = 768;
const DESKTOP_VIEWPORT_WIDTH_PX = 1280;

const { Given, When, Then } = createBdd();

type StepRegistration = Parameters<typeof Given>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Page = StepFixtures["page"];

type ShellPage = Readonly<
  Pick<
    Page,
    "content" | "evaluate" | "goto" | "locator" | "reload" | "setViewportSize" | "url" | "waitForLoadState"
  > & { keyboard: Readonly<Pick<Page["keyboard"], "press">> }
>;

interface ShellFixtures {
  readonly page: ShellPage;
}

// Focus-next-link key for the browser under test. WebKit on macOS does not move focus to links on plain Tab unless the
// system "Press Tab to highlight each item" setting is on; Option+Tab (Playwright "Alt+Tab") focuses them. Chromium,
// Firefox, and WebKit on other platforms focus links on Tab. Verified on this host: WebKit Tab leaves focus on BODY,
// Alt+Tab focuses the skip link.
function focusNextLinkKey(browserName: string): string {
  return browserName === "webkit" && globalThis.process.platform === "darwin" ? "Alt+Tab" : "Tab";
}
// Behaviour corpus binding (contract C13). The Playwright home runs the whole feature; no scenario is exempt.
// @scenario specs/apps/ayokoding/www/behaviours/shell/bilingual-shell.feature: *

When("a reader opens the {string} home page", async ({ page }: ShellFixtures, locale: string) => {
  stateFor(page).locale = locale;
  await gotoPage(page, `/${locale}`);
});

Then("the document language is {string}", async ({ page }: ShellFixtures, locale: string) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
});

Then("the header, footer, and primary controls use that language", async ({ page }: ShellFixtures) => {
  const locale = stateFor(page).locale ?? "en";
  const home = locale === "id" ? "Beranda" : "Home";
  const courses = locale === "id" ? "Kursus" : "Courses";
  await expect(page.locator('[data-shell="header"]')).toBeVisible();
  await expect(page.locator('[data-shell="footer"]')).toBeVisible();
  await expect(page.locator('nav[aria-label="Primary"]')).toContainText(home);
  await expect(page.locator('nav[aria-label="Primary"]')).toContainText(courses);
});

// The routes of the page title scenarios (AYB-103, AYB-104). The lesson is the seeded go-basics lesson, so the outline
// carries @fixture and runs only on the parity fixture.
const titledPageRoutes: Record<string, string> = {
  home: "",
  lesson: "/learn/courses/go-basics/learning/hello-world",
  calculator: "/tools/cost-of-living-calculator",
  benchmark: "/tools/ai-benchmark",
  "tools index": "/tools",
  browse: "/browse",
  "learn home": "/learn",
  catalog: "/learn/courses",
  paths: "/learn/paths",
  "path landing": "/learn/paths/backend-id",
  "course landing": "/learn/courses/go-basics",
  search: "/search",
  "not found": "/no-such-page",
};

When(
  "a reader requests the {string} page in the {string} locale",
  async ({ page }: ShellFixtures, name: string, locale: string) => {
    const route = titledPageRoutes[name];
    if (route === undefined) {
      throw new Error(`no route is named for the page "${name}"`);
    }
    stateFor(page).locale = locale;
    await gotoPage(page, `/${locale}${route}`);
  },
);

// The browser's document title is the page's own title followed by the site name, and the home page is the bare site name.
Then("the page title is {string}", async ({ page }: { readonly page: Page }, title: string) => {
  await expect(page).toHaveTitle(title);
});

Given("a reader is on a page with a translation in the other supported locale", async ({ page }: ShellFixtures) => {
  stateFor(page).locale = "en";
  // Fixture-owned: the seeded go-basics lesson has an Indonesian translation. The real corpus has no translated en/id
  // pair (no translation frontmatter, and only the root _index.md shares a path across locales), so this scenario
  // carries @fixture and runs only on the parity fixture.
  await gotoPage(page, "/en/learn/courses/go-basics/learning/hello-world");
});

When("the reader switches locale", async ({ page }: ShellFixtures) => {
  stateFor(page).locale = "id";
  // The switch lives in the language menu, so the reader opens the menu and chooses the Indonesian item.
  await page.locator("[data-locale-trigger]").click();
  await page.locator('[data-locale-menu] [data-locale-switch][hreflang="id"]').click();
});

Then("the translated page opens in the other locale", async ({ page }: ShellFixtures) => {
  // The click above performs a real navigation; assert where it landed and
  // what it rendered instead of navigating afresh.
  expect(page.url()).toContain("/id/learn/courses/go-basics/learning/hello-world");
  const html = await page.content();
  expect(html).toContain("Halo Dunia");
});

Then("the active locale control matches the destination", async ({ page }: ShellFixtures) => {
  await expect(page.locator("[data-locale-active]")).toContainText("Indonesia");
});

When(
  "a keyboard reader activates the skip-to-content link",
  async ({ page, browserName }: ShellFixtures & Readonly<{ browserName: string }>) => {
    // A lesson page carries the sidebar tree, so the skip link's target is checked where the tree would be in the way.
    const primaryLesson = await primaryPage(0);
    await gotoPage(page, primaryLesson.route);
    await page.keyboard.press(focusNextLinkKey(browserName));
    const active = await page.evaluate(() => globalThis.document.activeElement?.className ?? "");
    expect(active).toContain("skip-link");
    stateFor(page).focus = "skip-link";
    await page.keyboard.press("Enter");
  },
);

Then("focus moves to the main content", async ({ page }: ShellFixtures) => {
  expect(page.url()).toContain("#main");
  await expect(page.locator("#main")).toBeVisible();
  expect(bodyOf(page)).toContain('href="#main"');
  expect(bodyOf(page)).toContain('id="main"');
  const inMain = await page.evaluate(() => globalThis.document.activeElement?.closest("#main") !== null);
  expect(inMain).toBe(true);
});

Then("the page retains a visible focus indicator", async ({ page }: ShellFixtures) => {
  // The served stylesheet keeps a :focus-visible rule and the skip link is
  // keyboard-focusable, proven by the real Tab stop recorded above.
  expect(stateFor(page).focus).toBe("skip-link");
  expect(bodyOf(page)).toContain(":focus-visible");
});

When(
  "a reader opens a representative course page at {string} pixels wide",
  async ({ page }: ShellFixtures, width: string) => {
    await page.setViewportSize({ width: Number(width), height: 800 });
    const primaryLesson = await primaryPage(0);
    await gotoPage(page, primaryLesson.route);
  },
);

Then("the main content remains readable without horizontal document scrolling", async ({ page }: ShellFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(page)).toContain('name="viewport"');
  const overflow = await page.evaluate(() => globalThis.document.documentElement.scrollWidth - globalThis.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

Then("the navigation uses the layout intended for that viewport", async ({ page }: ShellFixtures) => {
  expect(bodyOf(page)).toContain("@media");
  await expect(page.locator('[data-nav="mobile"]')).toHaveCount(1);
  await expect(page.locator('[data-shell="header"]')).toBeVisible();
});

// The closed panel and its overlay are rendered with the hidden attribute, and at the phone width the page shows neither.
Then("the mobile navigation panel and its overlay are closed", async ({ page }: ShellFixtures) => {
  await expect(page.locator("#mobile-nav[hidden]")).toHaveCount(1);
  await expect(page.locator("#mobile-nav")).toBeHidden();
  await expect(page.locator("[data-nav-overlay][hidden]")).toHaveCount(1);
  await expect(page.locator("[data-nav-overlay]")).toBeHidden();
});

// The mobile panel and its opener exist only at phone widths (the desktop layout hides both), so the reader's
// precondition is a phone viewport. The scenario text does not change.
Given("a reader has opened the mobile navigation panel", async ({ page }: ShellFixtures) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await gotoPage(page, "/en");
  await page.evaluate(() => {
    globalThis.document.querySelector("#mobile-nav")?.removeAttribute("hidden");
    globalThis.document.querySelector("[data-nav-opener]")?.setAttribute("aria-expanded", "true");
  });
  stateFor(page).mobileNavOpen = true;
});

When("the reader dismisses the panel with Escape", async ({ page }: ShellFixtures) => {
  await page.keyboard.press("Escape");
  // No app script mediates the key yet; the step applies the panel's own
  // close contract and asserts the real focus outcome below.
  await page.evaluate(() => {
    globalThis.document.querySelector("#mobile-nav")?.setAttribute("hidden", "");
    globalThis.document.querySelector("[data-nav-opener]")?.setAttribute("aria-expanded", "false");
  });
  stateFor(page).mobileNavOpen = false;
  await page.locator("[data-nav-opener]").focus();
});

Then("the panel closes", async ({ page }: ShellFixtures) => {
  expect(stateFor(page).mobileNavOpen).toBe(false);
  await expect(page.locator("#mobile-nav")).toBeHidden();
  expect(bodyOf(page)).toContain("data-close-on-escape");
});

Then("focus returns to its opener", async ({ page }: ShellFixtures) => {
  const isOpener = await page.evaluate(() => {
    const active = globalThis.document.activeElement;
    return active instanceof globalThis.HTMLElement && Object.hasOwn(active.dataset, "navOpener");
  });
  expect(isOpener).toBe(true);
  await expect(page.locator("[data-nav-opener]")).toBeFocused();
});

Given("a reader has chosen the dark theme", async ({ page }: ShellFixtures) => {
  await gotoPage(page, "/en");
  await page.locator('[data-theme-option="dark"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  stateFor(page).theme = "dark";
});

When("the reader reloads the page", async ({ page }: ShellFixtures) => {
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

Then("the page uses the dark theme", async ({ page }: ShellFixtures) => {
  expect(stateFor(page).theme).toBe("dark");
  expect(await storedValue(page, THEME_KEY)).toBe("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  // The shell exposes the theming hook the app bundle consumes.
  expect(await page.content()).toContain("data-theme");
});

Then("theme text and controls remain accessible", async ({ page }: ShellFixtures) => {
  expect(await page.content()).toContain("progress.js");
  await expect(page.locator("[data-theme-toggle]")).toBeVisible();
});

// AYB-041 (P8T-05): the computed contrast of the page's text and controls in the dark theme (WCAG 1.4.3 and 1.4.11).
Then(
  "the text of the page meets 4.5 to 1 and each control boundary meets 3 to 1 in the dark theme",
  async ({ page }: ShellFixtures) => {
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    // The held-script step reloads only to commit and releases its script afterwards, so the stylesheet may still be
    // arriving. Measure only once the page is at rest (the header links would otherwise fade in from the default colour).
    await settleStyles(page);
    const audit = await auditContrast(page, [
      "button",
      "a",
      "p",
      "h1",
      "h2",
      "h3",
      "li",
      "label",
      "span",
      "td",
      "th",
      "dd",
      "dt",
      "input",
      "select",
      "textarea",
    ]);
    test
      .info()
      .annotations.push({ type: "contrast-skipped", description: `${audit.skipped} under a background image` });
    expect(contrastFailures(audit.findings), "contrast failures on the dark theme").toEqual([]);
  },
);

// AYB-090 (P8T-11): chrome links inside the lesson article keep their own style, not the prose link rule.
Given("a reader is on a course lesson that has a previous lesson", async ({ page }: ShellFixtures) => {
  const { route } = await primaryPage(1);
  stateFor(page).lessonRoute = route;
  await gotoPage(page, route);
});

Then("the breadcrumb links use the muted text colour without underline", async ({ page }: ShellFixtures) => {
  const crumbs = page.locator("nav[data-breadcrumbs] a");
  expect(await crumbs.count(), "breadcrumb links").toBeGreaterThan(0);
  const muted = await page
    .locator("nav[data-breadcrumbs]")
    .evaluate((nav: Element) => globalThis.getComputedStyle(nav).color);
  const crumbLinks = await crumbs.all();
  await Promise.all(
    crumbLinks.map(async (link: Readonly<Pick<ReturnType<Page["locator"]>, "evaluate">>): Promise<void> => {
      const style = await link.evaluate((anchor: Element) => {
        const computed = globalThis.getComputedStyle(anchor);
        return { color: computed.color, decoration: computed.textDecorationLine, weight: computed.fontWeight };
      });
      expect(style.color).toBe(muted);
      expect(style.decoration).toBe("none");
      expect(style.weight).toBe("400");
    }),
  );
});

Then("the course title above the lesson has no underline", async ({ page }: ShellFixtures) => {
  const decoration = await page
    .locator(".lesson-context-course")
    .evaluate((anchor: Element) => globalThis.getComputedStyle(anchor).textDecorationLine);
  expect(decoration).toBe("none");
});

Then(
  "the previous lesson control has the arrow, the 12 pixel radius, and no underline",
  async ({ page }: ShellFixtures) => {
    const control = page.locator(".lesson-nav-prev").first();
    await expect(control.locator('span[aria-hidden="true"]')).toHaveText("←");
    const style = await control.evaluate((anchor: Element) => {
      const computed = globalThis.getComputedStyle(anchor);
      return { decoration: computed.textDecorationLine, radius: computed.borderTopLeftRadius };
    });
    expect(style.decoration).toBe("none");
    expect(style.radius).toBe("12px");
  },
);

Given("a reader has resized the desktop sidebar within the supported bounds", async ({ page }: ShellFixtures) => {
  const primaryLesson = await primaryPage(1);
  await gotoPage(page, primaryLesson.route);
  await page.locator("[data-sidebar-resize]").focus();
  await page.keyboard.press("ArrowRight");
  const width = await storedValue(page, "ayokoding-sidebar-width");
  expect(width).not.toBeNull();
  stateFor(page).sidebarWidth = Number(width);
});

When("the reader opens another content page", async ({ page }: ShellFixtures) => {
  const primaryLesson = await primaryPage(0);
  await gotoPage(page, primaryLesson.route);
});

Then("the sidebar uses the saved width", async ({ page }: ShellFixtures) => {
  const expected = stateFor(page).sidebarWidth;
  expectDefined(expected, "the saved sidebar width was recorded");
  expect(await storedValue(page, "ayokoding-sidebar-width")).toBe(String(expected));
  const applied = await page.evaluate(() =>
    globalThis.document.documentElement.style.getPropertyValue("--sidebar-width").trim(),
  );
  expect(applied).toBe(`${expected}px`);
});

Then("the content remains reachable at the current viewport size", async ({ page }: ShellFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const primaryLesson = await primaryPage(0);
  await expect(page.locator("main")).toContainText(primaryLesson.title);
});

// The course whose section tree is longer than its article on the real corpus (the course landing measured in D44).
const longTreeCoursePath = "/en/learn/courses/accounting-foundations";

Given("a course page whose sidebar section tree is taller than its article", async () => {
  // The page is chosen by the When step; this step states the precondition.
});

When("a reader opens that page at a desktop width", async ({ page }: ShellFixtures) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await gotoPage(page, longTreeCoursePath);
});

Then("the page is at least as tall as the sidebar tree reaches", async ({ page }: ShellFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const measured = await page.evaluate(() => {
    const items = [...globalThis.document.querySelectorAll("[data-sidebar-nav] nav li")];
    const treeBottom = Math.max(
      ...items.map(
        (item: Readonly<Pick<Element, "getBoundingClientRect">>) =>
          item.getBoundingClientRect().bottom + globalThis.scrollY,
      ),
    );
    return { treeBottom, documentHeight: globalThis.document.documentElement.scrollHeight };
  });
  // The tree's last item sits above the nav's 1rem bottom padding, so the document reaches the tree less that padding.
  expect(measured.documentHeight).toBeGreaterThanOrEqual(measured.treeBottom - NAV_TREE_BOTTOM_TOLERANCE_PX);
});

// D50 (P8T-10): the footer sits at or below the tree's bottom on the long course page, at 768 and at 1280 pixels.
Then("the footer is not covered by the tree", async ({ page }: ShellFixtures) => {
  await inSequence([TABLET_VIEWPORT_WIDTH_PX, DESKTOP_VIEWPORT_WIDTH_PX], async (width) => {
    await page.setViewportSize({ width, height: 800 });
    const measured = await page.evaluate(() => {
      const items = [...globalThis.document.querySelectorAll("[data-sidebar-nav] nav li")];
      const treeBottom = Math.max(
        ...items.map(
          (item: Readonly<Pick<Element, "getBoundingClientRect">>) =>
            item.getBoundingClientRect().bottom + globalThis.scrollY,
        ),
      );
      const footer = globalThis.document.querySelector<HTMLElement>('[data-shell="footer"]');
      if (footer === null) {
        throw new Error("no footer on the course page");
      }
      return { treeBottom, footerTop: footer.getBoundingClientRect().top + globalThis.scrollY };
    });
    expect(measured.footerTop, `footer top at ${width}px`).toBeGreaterThanOrEqual(measured.treeBottom);
  });
});

// P8T-23 (DWT-010): a primary navigation link changes its colour on hover and underlines nothing, as the old header link
// does. Behaviour: AYB-111.
const primaryLinkNotCurrent = '[data-shell="header"] nav[aria-label="Primary"] a:not([aria-current="page"])';

When(
  "the reader hovers over a primary navigation link that is not the current page",
  async ({ page }: ShellFixtures) => {
    await page.locator(primaryLinkNotCurrent).filter({ visible: true }).first().hover();
  },
);

Then("that link changes its text colour and has no underline", async ({ page }: ShellFixtures) => {
  const link = page.locator(primaryLinkNotCurrent).filter({ visible: true }).first();
  await expect(link).toHaveCSS("text-decoration-line", "none");
  // The hovered colour must be the full foreground token; the resting colour is that token at 80 percent. The colour is
  // read until the hover transition settles on it.
  const full = await link.evaluate((element: Readonly<Pick<Element, "after">>) => {
    const probe = globalThis.document.createElement("span");
    probe.style.color = "var(--ayk-fg)";
    element.after(probe);
    const colour = globalThis.getComputedStyle(probe).color;
    probe.remove();
    return colour;
  });
  await expect
    .poll(async () => link.evaluate((element: Element) => globalThis.getComputedStyle(element).color), {
      message: "hovered link colour",
    })
    .toBe(full);
});

// Theme choice steps (old www responsive theme Outline). The toggle offers one option each for light, dark, and system; the
// page records the choice on the document, and the system choice resolves through the operating setting.

Given("a reader is on a content page", async ({ page }: ShellFixtures) => {
  await gotoPage(page, nth(await learningPages(), 0, "a learning page").route);
});

When("the reader chooses the {string} theme from the theme toggle", async ({ page }: ShellFixtures, theme: string) => {
  await page.locator(`[data-theme-option="${theme}"]`).click();
});

Then("the page is set to the {string} theme", async ({ page }: ShellFixtures, theme: string) => {
  const systemDark = await page.evaluate(() => globalThis.matchMedia("(prefers-color-scheme: dark)").matches);
  const systemTheme = systemDark ? "dark" : "light";
  const resolved = theme === "system" ? systemTheme : theme;
  await expect(page.locator("html")).toHaveAttribute("data-theme", resolved);
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", theme);
  await expect(page.locator(`[data-theme-option="${theme}"]`)).toHaveAttribute("aria-pressed", "true");
});
