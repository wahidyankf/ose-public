// The document height of each page kind matches the old app's measured height at 375, 768, and 1280px. The values are
// the old app's Chromium measurements in evidence/P6-Content/round7-probe-height-2.raw.txt, taken from the same corpus pages.
//
// A lesson and a section at 768px and 1280px follow the old app's sidebar tree, which is not clipped, so the document runs
// to the bottom of the tree (D44, coordinator decision, reversible). The rail itself stays sticky at the old 736px height.
import { expect, test, type Page } from "@playwright/test";
import { gotoPage } from "./support/http";

const lesson = "/en/learn/courses/accounting-foundations/drilling/overview";
const section = "/en/learn/courses/accounting-foundations/drilling";
const about = "/en/about-ayokoding";
const belajar = "/id/belajar";

async function openAt(page: Page, route: string, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 800 });
  await gotoPage(page, route);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
}

// `firefox` pins the height Firefox renders when it breaks the article text differently. The about page at 375px wraps
// one paragraph one line (28px at the prose's 1.75 line-height) shorter in Firefox than in Chromium, while the footer,
// header, and page navigation are the same size in both. The old app's reference heights were measured in Chromium only,
// so the Firefox value is the new app's own measured height, not an old-app reference (round7-page-height-green-2.raw.txt).
const heights: Array<{ route: string; width: number; old: number; firefox?: number }> = [
  { route: lesson, width: 375, old: 1356 },
  { route: section, width: 375, old: 800 },
  { route: about, width: 375, old: 4132, firefox: 4104 },
  { route: belajar, width: 375, old: 835 },
  { route: about, width: 768, old: 3196 },
  { route: belajar, width: 768, old: 1147 },
  { route: about, width: 1280, old: 2516 },
  { route: belajar, width: 1280, old: 1055 },
];

for (const row of heights) {
  test(`${row.route} is ${row.old}px tall at ${row.width}px, as the old app is`, async ({ page, browserName }) => {
    await openAt(page, row.route, row.width);
    const expected = browserName === "firefox" && row.firefox !== undefined ? row.firefox : row.old;
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(expected);
  });
}

for (const width of [768, 1280]) {
  for (const [name, route] of [
    ["lesson", lesson],
    ["section", section],
  ] as const) {
    test(`the ${name} sidebar tree extends the document and sits above the footer at ${width}px`, async ({ page }) => {
      await openAt(page, route, width);
      const rail = page.locator("main aside").first();
      const railStyle = await rail.evaluate((el) => {
        const style = window.getComputedStyle(el);
        return { position: style.position, height: el.getBoundingClientRect().height, top: style.top };
      });
      // The rail is sticky at top-16 and at least the old h-[calc(100vh-4rem)] height (736 px at 800 px). A tree taller
      // than that grows the rail, so the tree is in flow and never paints over the footer (D50, refining D44).
      expect(railStyle.position).toBe("sticky");
      expect(railStyle.height).toBeGreaterThanOrEqual(736);
      expect(railStyle.top).toBe("64px");
      const geometry = await page.evaluate(() => {
        const items = Array.from(document.querySelectorAll("[data-sidebar-nav] li"));
        const footer = document.querySelector<HTMLElement>('[data-shell="footer"]');
        return {
          treeBottom: Math.max(...items.map((item) => item.getBoundingClientRect().bottom + window.scrollY)),
          footerTop: (footer?.getBoundingClientRect().top ?? 0) + window.scrollY,
          scrollHeight: document.documentElement.scrollHeight,
        };
      });
      expect(geometry.scrollHeight).toBeGreaterThanOrEqual(geometry.treeBottom);
      expect(geometry.footerTop).toBeGreaterThanOrEqual(geometry.treeBottom);
    });
  }
}
