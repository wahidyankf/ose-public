// The lesson chrome keeps the design's fixed geometry at 1280px: the course context bar (72px, 16px below the breadcrumb),
// the reserved storage-notice line (20px, 16px below the bar), the last-updated line (20px, 32px below the body), and
// the bordered action row (48px below the last-updated line, 81px tall). The values are the design's fixed measurements of
// /en/learn/courses/accounting-foundations/drilling/overview.
import { expect, test } from "@playwright/test";
import { gotoPage } from "./support/http";

const EXPECTED_BREADCRUMB_BAR_GAP_PX = 16;
const EXPECTED_CONTEXT_BAR_HEIGHT_PX = 72;
const EXPECTED_BAR_STORAGE_GAP_PX = 16;
const EXPECTED_STORAGE_LINE_HEIGHT_PX = 20;
const EXPECTED_BODY_UPDATED_GAP_PX = 32;
const EXPECTED_UPDATED_LINE_HEIGHT_PX = 20;
const EXPECTED_UPDATED_ACTION_GAP_PX = 48;
const EXPECTED_ACTION_ROW_HEIGHT_PX = 81;

type TestBody = Parameters<typeof test> extends [unknown, unknown, infer Body] ? Body : never;
type TestFixtures = Parameters<TestBody>[0];
type LessonChromePage = Readonly<Pick<TestFixtures["page"], "content" | "goto" | "locator" | "setViewportSize">>;
interface LessonChromePageFixtures {
  readonly page: LessonChromePage;
}

const route = "/en/learn/courses/accounting-foundations/drilling/overview";

test("the lesson chrome keeps the old app's element sizes and spacing at 1280px", async ({
  page,
}: LessonChromePageFixtures) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await gotoPage(page, route);
  const box = async (selector: string): Promise<{ x: number; y: number; width: number; height: number }> => {
    const found = await page.locator(selector).first().boundingBox();
    if (found === null) {
      throw new Error(`no box for ${selector}`);
    }
    return found;
  };
  const breadcrumb = await box("nav[data-breadcrumbs]");
  const bar = await box("nav[data-progress-slot='context-bar']");
  const storage = await box("[data-progress-slot='storage-notice']");
  const prose = await box(".prose-body");
  const updated = await box("p.last-updated");
  const row = await box("nav[data-lesson-nav]");

  expect(bar.y - (breadcrumb.y + breadcrumb.height)).toBe(EXPECTED_BREADCRUMB_BAR_GAP_PX);
  expect(bar.height).toBe(EXPECTED_CONTEXT_BAR_HEIGHT_PX);
  expect(storage.y - (bar.y + bar.height)).toBe(EXPECTED_BAR_STORAGE_GAP_PX);
  expect(storage.height).toBe(EXPECTED_STORAGE_LINE_HEIGHT_PX);
  expect(updated.y - (prose.y + prose.height)).toBe(EXPECTED_BODY_UPDATED_GAP_PX);
  expect(updated.height).toBe(EXPECTED_UPDATED_LINE_HEIGHT_PX);
  expect(row.y - (updated.y + updated.height)).toBe(EXPECTED_UPDATED_ACTION_GAP_PX);
  expect(row.height).toBe(EXPECTED_ACTION_ROW_HEIGHT_PX);
});
