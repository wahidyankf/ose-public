// A lesson's previous and next controls follow the course's lesson sequence across its sections, as the old app's
// course navigation does. The drilling overview is the only page of its section, so its previous lesson is the
// learning overview of the same course.
import { expect, test } from "@playwright/test";
import { gotoPage } from "./support/http";

type TestBody = Parameters<typeof test> extends [unknown, unknown, infer Body] ? Body : never;
type TestFixtures = Parameters<TestBody>[0];
type LessonSequencePage = Readonly<Pick<TestFixtures["page"], "content" | "goto" | "locator" | "setViewportSize">>;
interface LessonSequencePageFixtures {
  readonly page: LessonSequencePage;
}

const route = "/en/learn/courses/accounting-foundations/drilling/overview";

test("a drilling lesson links to the previous lesson of the course", async ({ page }: LessonSequencePageFixtures) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await gotoPage(page, route);
  const previous = page.locator("nav[data-lesson-nav] a[data-prev]");
  await expect(previous).toHaveAttribute("href", "/en/learn/courses/accounting-foundations/learning/overview");
  await expect(previous.locator("[data-nav-title]")).toHaveText("Overview");
});
