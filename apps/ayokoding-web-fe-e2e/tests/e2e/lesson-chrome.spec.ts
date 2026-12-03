// The lesson chrome keeps the old app's geometry at 1280px: the course context bar (72px, 16px below the breadcrumb),
// the reserved storage-notice line (20px, 16px below the bar), the last-updated line (20px, 32px below the body), and
// the bordered action row (48px below the last-updated line, 81px tall). The values are the old app's measurements of
// /en/learn/courses/accounting-foundations/drilling/overview (evidence/P6-Content/round5-chrome-probe.raw.txt).
import { expect, test } from "@playwright/test";
import { gotoPage } from "./support/http";

const route = "/en/learn/courses/accounting-foundations/drilling/overview";

test("the lesson chrome keeps the old app's element sizes and spacing at 1280px", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await gotoPage(page, route);
  const box = async (selector: string) => {
    const found = await page.locator(selector).first().boundingBox();
    if (found === null) throw new Error(`no box for ${selector}`);
    return found;
  };
  const breadcrumb = await box("nav[data-breadcrumbs]");
  const bar = await box("nav[data-progress-slot='context-bar']");
  const storage = await box("[data-progress-slot='storage-notice']");
  const prose = await box(".prose-body");
  const updated = await box("p.last-updated");
  const row = await box("nav[data-lesson-nav]");

  expect(bar.y - (breadcrumb.y + breadcrumb.height)).toBe(16);
  expect(bar.height).toBe(72);
  expect(storage.y - (bar.y + bar.height)).toBe(16);
  expect(storage.height).toBe(20);
  expect(updated.y - (prose.y + prose.height)).toBe(32);
  expect(updated.height).toBe(20);
  expect(row.y - (updated.y + updated.height)).toBe(48);
  expect(row.height).toBe(81);
});
