// A section lists each of its children once in its content. The authored body of /id/belajar already links every
// visible child, so the page shows that list and adds no second list of the same children.
import { expect, test } from "@playwright/test";
import { gotoPage } from "./support/http";

type TestBody = Parameters<typeof test> extends [unknown, unknown, infer Body] ? Body : never;
type TestFixtures = Parameters<TestBody>[0];
type SectionChildrenPage = Readonly<Pick<TestFixtures["page"], "content" | "goto" | "locator" | "setViewportSize">>;
interface SectionChildrenPageFixtures {
  readonly page: SectionChildrenPage;
}

const children = ["/id/belajar/ikhtisar", "/id/belajar/manusia", "/id/belajar/perkenalan"];

test("a section whose body links its children shows each child once", async ({ page }: SectionChildrenPageFixtures) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await gotoPage(page, "/id/belajar");
  const article = page.locator("article.article-body");
  await Promise.all(children.map(async (child) => expect(article.locator(`a[href="${child}"]`)).toHaveCount(1)));
});
