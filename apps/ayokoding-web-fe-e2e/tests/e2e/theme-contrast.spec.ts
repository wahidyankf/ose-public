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
import { expect, test, type Page } from "@playwright/test";
import { auditContrast, contrastFailures, settleStyles } from "./support/contrast";
import { setStoredValue, THEME_KEY } from "./support/storage";
import { fenceLanguages, learningPageWhere, servedPageInLocaleWhere } from "./support/witness";

type Theme = "light" | "dark";

// The routes the design owner's evidence names: a lesson with code, the learn home, the savings tab at gross 4000, the
// calculator default, and a search. Each entry lists the controls that must be visible on it, so the check cannot pass
// on a page that has lost the control it is meant to test.
function sampledRoutes(): Array<{ name: string; route: string; required: string[] }> {
  const enLesson = learningPageWhere((text) => fenceLanguages(text).includes("go"), "a Go fence").route;
  // The real corpus has no published Indonesian page with a fenced block (its one Indonesian fence is a draft fixture),
  // so the Indonesian sample is the first published Indonesian page with no code block: an article route kind, which
  // carries the header controls the contrast audit checks.
  const idArticle = servedPageInLocaleWhere(
    "id",
    (text) => fenceLanguages(text).length === 0,
    "a published page without a fence",
  ).route;
  const sortControls = "[data-sort-toggle], .calc-sort-mobile";
  return [
    { name: "en lesson with code", route: enLesson, required: ["[data-copy]"] },
    { name: "id article", route: idArticle, required: ["[data-search-opener]"] },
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

async function openInTheme(page: Page, route: string, theme: Theme): Promise<void> {
  await page.goto(route);
  await setStoredValue(page, THEME_KEY, theme);
  await page.reload();
  if (theme === "dark") {
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  } else {
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  }
}

const themes: Theme[] = ["light", "dark"];

for (const theme of themes) {
  for (const sample of sampledRoutes()) {
    test(`${sample.name} keeps text at 4.5:1 and controls at 3:1 in the ${theme} theme`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await openInTheme(page, sample.route, theme);
      for (const selector of sample.required) {
        expect(
          await page.locator(selector).filter({ visible: true }).count(),
          `${selector} is visible`,
        ).toBeGreaterThan(0);
      }
      const audit = await auditContrast(page, controlSelectors);
      test
        .info()
        .annotations.push({ type: "contrast-skipped", description: `${audit.skipped} under a background image` });
      expect(contrastFailures(audit.findings), `contrast failures on ${sample.route}`).toEqual([]);
    });
  }
}

// AYB-041 (reload): a stylesheet that arrives after the page's first style computation starts a 150 ms colour transition on
// the header links, from the browser's default link blue. The audit must read the resting colour (80 percent foreground,
// no transition still running), so it waits for the page to settle. The held stylesheet reproduces the reload scenario's
// commit-only reload, where the page can be styled before its stylesheet has applied.
test("the header links are read at rest when their stylesheet arrives after the first style", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/en");
  await setStoredValue(page, THEME_KEY, "dark");
  let release: () => void = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/assets/css/site.css*", async (route) => {
    await held;
    await route.continue();
  });
  await page.reload({ waitUntil: "commit" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const home = page.locator('[data-shell="header"] nav[aria-label="Primary"] a', { hasText: /^Home$/ });
  await home.evaluate((element) => getComputedStyle(element).color);
  release();
  await settleStyles(page);
  const alpha = await home.evaluate((element) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null) throw new Error("no 2d canvas for colour conversion");
    context.fillStyle = getComputedStyle(element).color;
    context.fillRect(0, 0, 1, 1);
    return (context.getImageData(0, 0, 1, 1).data[3] ?? 0) / 255;
  });
  expect(alpha, "the resting primary-nav colour is 80 percent foreground").toBeCloseTo(0.8, 2);
  expect(await home.evaluate((element) => element.getAnimations().length), "no transition runs on the link").toBe(0);
});

// AYB-088: the token colours of a highlighted block clear 4.5:1 on the code surface in both themes.
for (const theme of themes) {
  test(`the highlighted tokens of a code block keep 4.5:1 in the ${theme} theme`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const route = learningPageWhere((text) => fenceLanguages(text).includes("go"), "a Go fence").route;
    await openInTheme(page, route, theme);
    const { findings: tokens } = await auditContrast(page, ["pre span[class^='tok-']"]);
    expect(tokens.length, "the Go block has token spans").toBeGreaterThan(0);
    expect(
      tokens.filter((finding) => finding.ratio < 4.5),
      "token colours below 4.5:1",
    ).toEqual([]);
    const weight = await page
      .locator("[data-code-block] pre code")
      .first()
      .evaluate((code) => {
        return getComputedStyle(code).fontWeight;
      });
    expect(weight, "code block text weight").toBe("400");
  });
}
