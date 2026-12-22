// Computed styles of the items the old pages draw, read in the browser at 1280 px (and 375 px where a mobile card is named),
// in the light theme (P8T-18: DWT-005 course-count badges, DWT-006 calculator, DWT-007 AI benchmark). Each expected value is
// the design's fixed computed value. Colours are compared as sRGB triples read through
// a canvas, so an oklch() value and the old lab() value of the same colour compare equal, within one 8-bit step per channel
// (see expectSameColour). Behaviour: AYB-091 to AYB-094.
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { setStoredValue, THEME_KEY } from "./support/storage";

const DESKTOP_VIEWPORT_WIDTH_PX = 1280;
const PHONE_VIEWPORT_WIDTH_PX = 375;

type DesignPage = Readonly<Pick<Page, "evaluate" | "goto" | "locator" | "reload" | "setViewportSize">>;
interface DesignPageFixtures {
  readonly page: DesignPage;
}

// The design's fixed sRGB values (light theme).
const PRIMARY = "37, 99, 235";
const PRIMARY_FG = "248, 250, 252";
const WHITE = "255, 255, 255";
const MUTED_FG = "99, 93, 82";
const HONEY_WASH = "255, 238, 205";
const HONEY_INK = "120, 70, 0";
const HONEY_LINE = "232, 161, 39";
const SAGE_WASH = "225, 245, 228";
const SAGE_INK = "17, 76, 36";
const SAGE_LINE = "111, 176, 125";
const TEAL_WASH = "216, 245, 246";
const TEAL_INK = "0, 77, 82";
const TIER_ULTRA = "145, 108, 185";
const TIER_PLANNING = "0, 134, 140";
const TIER_EXECUTION = "179, 112, 0";
const TIER_FAST = "99, 93, 82";

async function openLight(page: DesignPage, route: string, width = DESKTOP_VIEWPORT_WIDTH_PX): Promise<void> {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(route);
  await setStoredValue(page, THEME_KEY, "light");
  await page.reload();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
}

// The `visible` helper returns the first visible match, so a desktop table and a mobile card that share text are told apart.
function visible(page: DesignPage, selector: string, text?: string): Locator {
  const base = text === undefined ? page.locator(selector) : page.locator(selector, { hasText: text });
  return base.filter({ visible: true }).first();
}

// The `rgbOf` helper reads a CSS colour through a canvas, so every syntax (oklch, lab, rgb) compares as the same sRGB triple.
async function rgbOf(page: DesignPage, colour: string): Promise<string> {
  return page.evaluate((value) => {
    const RGB_CHANNEL_COUNT = 3;
    const canvas = globalThis.document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("no 2d canvas context");
    }
    context.fillStyle = "#000";
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    return context.getImageData(0, 0, 1, 1).data.slice(0, RGB_CHANNEL_COUNT).join(", ");
  }, colour);
}

// The `expectSameColour` helper compares two sRGB triples to within one 8-bit step per channel. The engines round the oklch-to-sRGB
// conversion one unit apart: WebKit reads the planning tier as 0, 133, 139 where Chromium reads 0, 134, 140. An exact
// match would pin that engine rounding rather than the token, so the old colours are matched to one step.
function expectSameColour(actual: string, expected: string, message: string): void {
  const got = actual.split(",").map(Number);
  const want = expected.split(",").map(Number);
  expect(
    got.every((channel, index) => Math.abs(channel - (want[index] ?? Number.NaN)) <= 1),
    `${message}: ${actual} against ${expected}`,
  ).toBe(true);
}

async function style(
  locator: Readonly<Pick<Locator, "evaluate">>,
  properties: readonly string[],
): Promise<Record<string, string>> {
  return locator.evaluate((element: Element, names) => {
    const computed = globalThis.getComputedStyle(element);
    const out: Record<string, string> = {};
    for (const name of names) {
      out[name] = computed.getPropertyValue(name);
    }
    return out;
  }, properties);
}

async function colourOf(
  locator: Readonly<Pick<Locator, "evaluate">>,
  property: "backgroundColor" | "color" | "borderTopColor",
): Promise<string> {
  return locator.evaluate((element: Element, name) => globalThis.getComputedStyle(element)[name], property);
}

// The `settlesToColour` helper waits until a hover transition ends on the expected colour, to within one 8-bit step per channel. A hover
// fades over its transition, so the colour is read until it settles, not at the first frame.
async function settlesToColour(
  page: DesignPage,
  locator: Readonly<Pick<Locator, "evaluate">>,
  property: "backgroundColor" | "color",
  expected: string,
  message: string,
): Promise<void> {
  const expectedRgbText = await rgbOf(page, expected);
  const want = expectedRgbText.split(",").map(Number);
  await expect
    .poll(
      async () => {
        const actualRgbText = await rgbOf(page, await colourOf(locator, property));
        const got = actualRgbText.split(",").map(Number);
        return got.every((channel, index) => Math.abs(channel - (want[index] ?? Number.NaN)) <= 1);
      },
      { message },
    )
    .toBe(true);
}

// DWT-005 and AYB-094: the landing course-count badge is an uppercase tinted pill in its path's hue.
test.describe("landing course-count badges (DWT-005)", () => {
  test("each path badge is uppercase in its hue wash, as the old badge is", async ({ page }: DesignPageFixtures) => {
    await openLight(page, "/en");
    const badges = page.locator("[data-landing-path] .card-badge");
    const count = await badges.count();
    expect(count, "landing path badges").toBeGreaterThan(0);
    const expected: Record<string, { wash: string; ink: string }> = {
      honey: { wash: HONEY_WASH, ink: HONEY_INK },
      teal: { wash: TEAL_WASH, ink: TEAL_INK },
      sage: { wash: SAGE_WASH, ink: SAGE_INK },
    };
    await Promise.all(
      Array.from({ length: count }, async (_, index): Promise<void> => {
        const badge = badges.nth(index);
        const hue = (await badge.getAttribute("data-hue-badge")) ?? "";
        const computed = await style(badge, ["text-transform", "font-size", "font-weight", "border-radius"]);
        expect(computed["text-transform"], `${hue} badge case`).toBe("uppercase");
        expect(computed["font-size"], `${hue} badge size`).toBe("11px");
        expect(computed["font-weight"], `${hue} badge weight`).toBe("700");
        expect(computed["border-radius"], `${hue} badge radius`).toBe("9999px");
        const colours = expected[hue];
        if (colours !== undefined) {
          expectSameColour(
            await rgbOf(page, await colourOf(badge, "backgroundColor")),
            colours.wash,
            `${hue} badge wash`,
          );
          expectSameColour(await rgbOf(page, await colourOf(badge, "color")), colours.ink, `${hue} badge ink`);
        }
      }),
    );
  });
});

// DWT-006: the calculator controls, the healthcare badges, the results table, the mobile card head, and the salary field.
test.describe("cost-of-living calculator controls (DWT-006)", () => {
  const calculator = "/en/tools/cost-of-living-calculator";

  test("the selected tab is the primary fill with the primary text", async ({ page }: DesignPageFixtures) => {
    await openLight(page, calculator);
    const tab = visible(page, ".calc-tab.is-active");
    await expect(tab).toHaveText("Cost of living");
    const computed = await style(tab, ["font-weight"]);
    expect(computed["font-weight"]).toBe("500");
    expectSameColour(await rgbOf(page, await colourOf(tab, "backgroundColor")), PRIMARY, "selected tab fill");
    expectSameColour(await rgbOf(page, await colourOf(tab, "color")), PRIMARY_FG, "selected tab text");
  });

  test("the filter selects use the custom chevron, 14 px regular text, and a 44 px box", async ({
    page,
  }: DesignPageFixtures) => {
    await openLight(page, calculator);
    const select = visible(page, "[data-geo-filters] select");
    const computed = await style(select, [
      "appearance",
      "font-size",
      "font-weight",
      "height",
      "padding-right",
      "background-image",
    ]);
    expect(computed.appearance).toBe("none");
    expect(computed["font-size"]).toBe("14px");
    expect(computed["font-weight"]).toBe("400");
    expect(computed.height).toBe("44px");
    expect(computed["padding-right"]).toBe("32px");
    expect(computed["background-image"]).toContain("data:image/svg+xml");
  });

  test("a disabled school type shows no option as selected", async ({ page }: DesignPageFixtures) => {
    await openLight(page, calculator);
    const group = page.locator("[data-school-type-row]");
    await expect(group.locator('[role="radiogroup"]')).toHaveAttribute("aria-disabled", "true");
    await expect(group.locator("input:checked")).toHaveCount(0);
    const option = group.locator(".calc-segment-option > span").first();
    expect(await option.evaluate((element: Element) => globalThis.getComputedStyle(element).backgroundColor)).toBe(
      "rgba(0, 0, 0, 0)",
    );
  });

  test("the default calculator shows no reset beside Area", async ({ page }: DesignPageFixtures) => {
    await openLight(page, calculator);
    await expect(page.locator("[data-area-row] [data-filter-reset]")).toHaveCount(0);
  });

  test("the healthcare badges are filled hue pills, bold and tracked", async ({ page }: DesignPageFixtures) => {
    await openLight(page, calculator);
    const honey = visible(page, ".calc-badge", "mandatory payroll insurance");
    const computed = await style(honey, ["font-size", "font-weight", "letter-spacing", "border-top-width"]);
    expect(computed["font-size"]).toBe("11px");
    expect(computed["font-weight"]).toBe("700");
    expect(computed["letter-spacing"]).toBe("0.275px");
    expect(computed["border-top-width"]).toBe("1px");
    expectSameColour(await rgbOf(page, await colourOf(honey, "backgroundColor")), HONEY_WASH, "honey badge fill");
    expectSameColour(await rgbOf(page, await colourOf(honey, "color")), HONEY_INK, "honey badge text");
    expectSameColour(await rgbOf(page, await colourOf(honey, "borderTopColor")), HONEY_LINE, "honey badge border");

    const sage = visible(page, ".calc-badge", "tax-funded");
    expectSameColour(await rgbOf(page, await colourOf(sage, "backgroundColor")), SAGE_WASH, "sage badge fill");
    expectSameColour(await rgbOf(page, await colourOf(sage, "borderTopColor")), SAGE_LINE, "sage badge border");
    expectSameColour(await rgbOf(page, await colourOf(sage, "color")), SAGE_INK, "sage badge text");
  });

  test("the results table has no outer frame and a 14 px regular header on the page background", async ({
    page,
  }: DesignPageFixtures) => {
    await openLight(page, `${calculator}?tab=savings&gross=4000`);
    const table = visible(page, ".calc-cost-desktop");
    const computedStyles = await style(table, ["border-top-width"]);
    expect(computedStyles["border-top-width"]).toBe("0px");
    const header = visible(page, ".calc-table thead th");
    const computed = await style(header, ["font-size", "font-weight", "background-color"]);
    expect(computed["font-size"]).toBe("14px");
    expect(computed["font-weight"]).toBe("500");
    expect(computed["background-color"]).toBe("rgba(0, 0, 0, 0)");
  });

  test("the savings sort is the inline header control, not a boxed button", async ({ page }: DesignPageFixtures) => {
    await openLight(page, `${calculator}?tab=savings&gross=4000`);
    const sort = visible(page, ".calc-table thead [data-sort-toggle]");
    const computed = await style(sort, ["border-top-style", "background-color", "box-shadow"]);
    expect(computed["border-top-style"]).toBe("none");
    expect(computed["background-color"]).toBe("rgba(0, 0, 0, 0)");
    expect(computed["box-shadow"]).toBe("none");
  });

  test("the savings salary field is 14 px regular with 12 px of left padding", async ({ page }: DesignPageFixtures) => {
    await openLight(page, `${calculator}?tab=savings&gross=4000`);
    const salary = visible(page, 'input[name="gross"]');
    const computed = await style(salary, [
      "font-size",
      "font-weight",
      "padding-left",
      "height",
      "border-top-left-radius",
    ]);
    expect(computed["font-size"]).toBe("14px");
    expect(computed["font-weight"]).toBe("400");
    expect(computed["padding-left"]).toBe("12px");
    expect(computed.height).toBe("44px");
    expect(computed["border-top-left-radius"]).toBe("12px");
  });

  test("the mobile city card head is a primary band with a white badge", async ({ page }: DesignPageFixtures) => {
    await openLight(page, calculator, PHONE_VIEWPORT_WIDTH_PX);
    const head = visible(page, ".calc-city-card-head");
    expectSameColour(await rgbOf(page, await colourOf(head, "backgroundColor")), PRIMARY, "city card head fill");
    expectSameColour(await rgbOf(page, await colourOf(head, "color")), PRIMARY_FG, "city card head text");
    const badge = head.locator(".calc-badge").first();
    const badgeComputed = await style(badge, ["font-size", "font-weight"]);
    expect(badgeComputed["font-size"]).toBe("11px");
    expect(badgeComputed["font-weight"]).toBe("700");
    expectSameColour(await rgbOf(page, await colourOf(badge, "color")), WHITE, "city card badge text");
  });
});

// DWT-007: the AI benchmark labels, selects, reset, tier colours, and chips.
test.describe("AI benchmark controls (DWT-007)", () => {
  const benchmark = "/en/tools/ai-benchmark";

  test("the filter labels sit left-aligned over their selects", async ({ page }: DesignPageFixtures) => {
    await openLight(page, benchmark);
    const label = visible(page, ".bench-filters .bench-controls label");
    const offset = await label.evaluate((element: Element) => {
      const select = element.querySelector("select");
      const text = [...element.childNodes].find(
        (node: Readonly<Pick<Node, "nodeType" | "textContent">>) =>
          node.nodeType === globalThis.Node.TEXT_NODE && (node.textContent?.trim() ?? "") !== "",
      );
      if (!select || !text) {
        throw new Error("label has no text or no select");
      }
      const range = globalThis.document.createRange();
      range.selectNodeContents(text);
      return range.getBoundingClientRect().left - select.getBoundingClientRect().left;
    });
    expect(Math.abs(offset), "label text offset from its select").toBeLessThan(1);
  });

  test("the benchmark selects use the shared chevron select chrome", async ({ page }: DesignPageFixtures) => {
    await openLight(page, benchmark);
    const select = visible(page, ".bench-filters select");
    const computed = await style(select, ["appearance", "font-size", "font-weight", "height"]);
    expect(computed.appearance).toBe("none");
    expect(computed["font-size"]).toBe("14px");
    expect(computed["font-weight"]).toBe("400");
    expect(computed.height).toBe("44px");
  });

  test("the reset is visibly disabled while no filter is set", async ({ page }: DesignPageFixtures) => {
    await openLight(page, benchmark);
    const reset = visible(page, ".bench-filters [data-filter-reset]");
    await expect(reset).toHaveAttribute("aria-disabled", "true");
    const computed = await style(reset, ["opacity", "border-top-left-radius"]);
    expect(computed.opacity).toBe("0.5");
    expect(computed["border-top-left-radius"]).toBe("12px");
  });

  test("the tier bars and colour dots take the old tier colours", async ({ page }: DesignPageFixtures) => {
    // Terminal-Bench supplies a rated model in each tier even when consensus tiers change.
    await openLight(page, `${benchmark}?benchmark=terminal-bench`);
    const expected: [string, string][] = [
      ["ultra", TIER_ULTRA],
      ["planning", TIER_PLANNING],
      ["execution", TIER_EXECUTION],
      ["fast", TIER_FAST],
    ];
    await Promise.all(
      expected.map(async ([tier, rgb]: readonly [string, string]): Promise<void> => {
        const section = page.locator(`[data-tier-section="${tier}"]`).first();
        const dot = section.locator("h3 > .bench-swatch").first();
        expectSameColour(await rgbOf(page, await colourOf(dot, "backgroundColor")), rgb, `${tier} dot`);
        const bar = section.locator(".bench-bar-fill").first();
        expectSameColour(await rgbOf(page, await colourOf(bar, "backgroundColor")), rgb, `${tier} bar`);
      }),
    );
  });

  test("the tier card keeps its 4 px left accent", async ({ page }: DesignPageFixtures) => {
    await openLight(page, benchmark);
    const section = visible(page, '[data-tier-section="ultra"]');
    const computedStyles = await style(section, ["border-left-width"]);
    expect(computedStyles["border-left-width"]).toBe("4px");
  });

  test("the limited-access chip is dashed and muted", async ({ page }: DesignPageFixtures) => {
    await openLight(page, benchmark);
    const chip = visible(page, ".bench-chip-limited");
    const computed = await style(chip, ["border-top-style"]);
    expect(computed["border-top-style"]).toBe("dashed");
    expectSameColour(await rgbOf(page, await colourOf(chip, "color")), MUTED_FG, "limited chip text");
  });
});

// P8T-23 (AYB-111 to AYB-115): the header hover, the landing hover fills, and the catalog title, each checked against
// the design's fixed computed values. The Mermaid box (AYB-116) is covered by content-rendering.feature.
test.describe("P8T-23 design fidelity (AYB-111 to AYB-115)", () => {
  const home = "/en";
  const catalog = "/en/learn/courses";

  // The design's fixed hovered header link colour and hovered landing card fill.
  const OLD_NAV_HOVER = "lab(5.26078 1.68304 3.85763)";
  const OLD_CARD_HOVER_FILL = "lab(93.8639 11.7722 7.83559)";

  test("a primary navigation link hovers to the full foreground colour", async ({ page }: DesignPageFixtures) => {
    await openLight(page, home);
    // "Courses" is the link that is not the current page on the home page; the hover transition settles on the full colour.
    const link = visible(
      page,
      '[data-shell="header"] nav[aria-label="Primary"] a:not([aria-current="page"])',
      "Courses",
    );
    await link.hover();
    await settlesToColour(page, link, "color", OLD_NAV_HOVER, "hovered header link text");
    await expect(link).toHaveCSS("text-decoration-line", "none");
  });

  test("a landing path card hovers to the accent fill and the old medium shadow", async ({
    page,
  }: DesignPageFixtures) => {
    await openLight(page, home);
    const card = visible(page, "[data-landing-path] a.card");
    await card.hover();
    await settlesToColour(page, card, "backgroundColor", OLD_CARD_HOVER_FILL, "hovered landing card fill");
    // The shadow's colour is serialised by the engine (oklab in Chromium); its offset, blur, and spread are the old values.
    const computedStyles = await style(card, ["box-shadow"]);
    expect(computedStyles["box-shadow"]).toContain("0px 4px 8px -2px");
  });

  test("the catalog course title sets in the old 16 px, 600, tight-tracked type", async ({
    page,
  }: DesignPageFixtures) => {
    await openLight(page, catalog);
    const title = visible(page, ".course-card-title");
    const computed = await style(title, ["font-size", "font-weight", "line-height", "letter-spacing"]);
    expect(computed["font-size"]).toBe("16px");
    expect(computed["font-weight"]).toBe("600");
    expect(computed["line-height"]).toBe("16px");
    expect(computed["letter-spacing"]).toBe("-0.4px");
  });
});
