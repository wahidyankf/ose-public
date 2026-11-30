// The document height of each page kind matches the old app's measured height at 375, 768, and 1280px. The values are
// the old app's Chromium measurements in evidence/P6-Content/round7-probe-height-2.raw.txt, taken from the same corpus pages.
//
// A lesson and a section at 768px and 1280px are the exception. The old app's sidebar tree is not clipped, so the old
// document runs past its footer (1530px). The new sidebar is clipped to the viewport, so its document ends at the footer.
// That difference is recorded as a judgment in design-parity-exceptions.md and is not asserted to match.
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
    test(`the ${name} sidebar is clipped to the viewport and the document ends at the footer at ${width}px`, async ({
      page,
    }) => {
      await openAt(page, route, width);
      const rail = page.locator("main aside").first();
      const railStyle = await rail.evaluate((el) => {
        const style = window.getComputedStyle(el);
        return { position: style.position, height: el.getBoundingClientRect().height, top: style.top };
      });
      // The old rail's rule is h-[calc(100vh-4rem)] and sticky top-16: the viewport less the 4rem header, pinned below it.
      expect(railStyle.position).toBe("sticky");
      expect(railStyle.height).toBe(736);
      expect(railStyle.top).toBe("64px");
      const footerBottom = await page.evaluate(() => {
        const footer = document.querySelector("footer");
        return footer ? footer.getBoundingClientRect().bottom + window.scrollY : 0;
      });
      const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      expect(Math.abs(scrollHeight - footerBottom)).toBeLessThanOrEqual(1);
    });
  }
}
