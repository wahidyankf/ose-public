// Computed contrast for the text and controls the design owner named (WCAG 1.4.3 for text, 1.4.11 for control boundaries),
// read in the light and the dark theme over a sample of routes in both locales (AYB-041, P8T-05). Every visible text
// element on the sampled routes must reach 4.5:1 on its surface, and every visible bordered control that is unlabelled or
// a form field 3:1 on each of its surfaces. The highlighted tokens of a code block (AYB-088) must reach 4.5:1 on the code
// surface too. Each text colour is measured on the background the reader sees: the translucent layers up the ancestor
// chain are composited over the page background (support/contrast.ts).
//
// Decision: why WCAG 1.4.11 applies only to unlabelled controls and form fields. A button or link whose visible text names
// it is identified by that text, so 1.4.11 does not ask its border to reach 3:1; its text must reach 4.5:1 under 1.4.3
// instead. The 3:1 boundary check therefore covers icon-only controls, which have no text to identify them, and form
// fields (inputs, selects, textareas, checkbox and radio indicators), whose boundary is their only visible cue. Measuring
// the border of a text-labelled button as well reported the browser's default chrome and the translucent cards as
// failures, where the finding (EWT-05) is about text contrast and unstyled controls. Elements under a background image
// are skipped and counted, and the count is reported as a test annotation.
//
// Colours pass through a canvas, so the browser's computed value reads the same whether it is rgb, hex, or oklch.
import type { Page, Route } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { auditContrast, contrastFailures, settleStyles } from "./support/contrast";
import { setStoredValue, THEME_KEY } from "./support/storage";
import { fenceLanguages, learningPageWhere, servedPageInLocaleWhere } from "./support/witness";

const noopCallback = (): void => undefined;

const EXPECTED_PRIMARY_NAV_ALPHA = 0.8;
const ALPHA_DECIMAL_PRECISION = 2;
const EXPECTED_TOKEN_TEXT_CONTRAST = 4.5;

type ContrastPage = Readonly<
  Pick<Page, "evaluate" | "goto" | "locator" | "reload" | "route" | "setViewportSize" | "waitForLoadState">
>;
interface ContrastPageFixtures {
  readonly page: ContrastPage;
}

type Theme = "light" | "dark";

// The routes the design owner's evidence names: a lesson with code, the learn home, the savings tab at gross 4000, the
// calculator default, and a search. Each entry lists the controls that must be visible on it, so the check cannot pass
// on a page that has lost the control it is meant to test.
async function englishLessonRoute(): Promise<string> {
  const lesson = await learningPageWhere((text) => fenceLanguages(text).includes("go"), "a Go fence");
  return lesson.route;
}

// The real corpus has no published Indonesian page with a fenced block. Resolve the
// first published Indonesian article without code during the test, with the same rule.
async function indonesianArticleRoute(): Promise<string> {
  const article = await servedPageInLocaleWhere(
    "id",
    (text) => fenceLanguages(text).length === 0,
    "a published page without a fence",
  );
  return article.route;
}

function sampledRoutes(): { name: string; route: string | (() => Promise<string>); required: string[] }[] {
  const sortControls = "[data-sort-toggle], .calc-sort-mobile";
  return [
    { name: "en lesson with code", route: englishLessonRoute, required: ["[data-copy]"] },
    { name: "id article", route: indonesianArticleRoute, required: ["[data-search-opener]"] },
    { name: "en learn", route: "/en/learn", required: ["#reset-control"] },
    { name: "id learn", route: "/id/learn", required: ["#reset-control"] },
    {
      name: "en savings tab",
      route: "/en/tools/cost-of-living-calculator?tab=savings&gross=4000",
      required: [sortControls, ".calc-negative"],
    },
    {
      name: "id savings tab",
      route: "/id/tools/cost-of-living-calculator?tab=savings&gross=4000",
      required: [sortControls, ".calc-negative"],
    },
    { name: "en calculator default", route: "/en/tools/cost-of-living-calculator", required: [".calc-badge"] },
    { name: "id calculator default", route: "/id/tools/cost-of-living-calculator", required: [".calc-badge"] },
    {
      name: "en search",
      route: "/en/search?q=python",
      required: ['form[data-search-page-form] > button[type="submit"]'],
    },
    {
      name: "id search",
      route: "/id/search?q=python",
      required: ['form[data-search-page-form] > button[type="submit"]'],
    },
  ];
}

// The controls and text the owner's evidence lists, plus every other button on the page.
const controlSelectors = [
  "button",
  "[data-copy]",
  "#reset-control",
  "[data-sort-toggle]",
  ".calc-sort-mobile",
  "[data-clear-region]",
  'form[data-search-page-form] > button[type="submit"]',
  ".calc-badge",
  ".calc-negative",
  "input",
  "select",
  "textarea",
];

async function openInTheme(page: ContrastPage, route: string, theme: Theme): Promise<void> {
  await page.goto(route);
  await setStoredValue(page, THEME_KEY, theme);
  await page.reload();
  await (theme === "dark"
    ? expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
    : expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark"));
}

const themes: Theme[] = ["light", "dark"];

for (const theme of themes) {
  for (const sample of sampledRoutes()) {
    test(`${sample.name} keeps text at 4.5:1 and controls at 3:1 in the ${theme} theme`, async ({
      page,
    }: ContrastPageFixtures) => {
      const route = typeof sample.route === "string" ? sample.route : await sample.route();
      await page.setViewportSize({ width: 1280, height: 800 });
      await openInTheme(page, route, theme);
      await Promise.all(
        sample.required.map(async (selector): Promise<void> => {
          expect(
            await page.locator(selector).filter({ visible: true }).count(),
            `${selector} is visible`,
          ).toBeGreaterThan(0);
        }),
      );
      const audit = await auditContrast(page, controlSelectors);
      test
        .info()
        .annotations.push({ type: "contrast-skipped", description: `${audit.skipped} under a background image` });
      expect(contrastFailures(audit.findings), `contrast failures on ${route}`).toEqual([]);
    });
  }
}

// AYB-041 (reload): a stylesheet that arrives after the page's first style computation starts a 150 ms colour transition on
// the header links, from the browser's default link blue. The audit must read the resting colour (80 percent foreground,
// no transition still running), so it waits for the page to settle. The held stylesheet reproduces the reload scenario's
// commit-only reload, where the page can be styled before its stylesheet has applied.
test("the header links are read at rest when their stylesheet arrives after the first style", async ({
  page,
}: ContrastPageFixtures) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/en");
  await setStoredValue(page, THEME_KEY, "dark");
  let release: () => void = noopCallback;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/assets/css/site.css*", async (route: Readonly<Pick<Route, "continue">>) => {
    await held;
    await route.continue();
  });
  await page.reload({ waitUntil: "commit" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const home = page.locator('[data-shell="header"] nav[aria-label="Primary"] a', { hasText: /^Home$/u });
  await home.evaluate((element: Element) => globalThis.getComputedStyle(element).color);
  release();
  await settleStyles(page);
  const alpha = await home.evaluate((element: Element) => {
    const COLOR_CHANNEL_MAX = 255;

    const canvas = globalThis.document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null) {
      throw new Error("no 2d canvas for colour conversion");
    }
    context.fillStyle = globalThis.getComputedStyle(element).color;
    context.fillRect(0, 0, 1, 1);
    return (context.getImageData(0, 0, 1, 1).data[3] ?? 0) / COLOR_CHANNEL_MAX;
  });
  expect(alpha, "the resting primary-nav colour is 80 percent foreground").toBeCloseTo(
    EXPECTED_PRIMARY_NAV_ALPHA,
    ALPHA_DECIMAL_PRECISION,
  );
  expect(
    await home.evaluate((element: Readonly<Pick<Element, "getAnimations">>) => element.getAnimations().length),
    "no transition runs on the link",
  ).toBe(0);
});

// AYB-088: the token colours of a highlighted block clear 4.5:1 on the code surface in both themes.
for (const theme of themes) {
  test(`the highlighted tokens of a code block keep 4.5:1 in the ${theme} theme`, async ({
    page,
  }: ContrastPageFixtures) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const { route } = await learningPageWhere((text) => fenceLanguages(text).includes("go"), "a Go fence");
    await openInTheme(page, route, theme);
    const { findings: tokens } = await auditContrast(page, ["pre span[class^='tok-']"]);
    expect(tokens.length, "the Go block has token spans").toBeGreaterThan(0);
    expect(
      tokens.filter((finding) => finding.ratio < EXPECTED_TOKEN_TEXT_CONTRAST),
      "token colours below 4.5:1",
    ).toEqual([]);
    const weight = await page
      .locator("[data-code-block] pre code")
      .first()
      .evaluate((code: Element) => globalThis.getComputedStyle(code).fontWeight);
    expect(weight, "code block text weight").toBe("400");
  });
}
