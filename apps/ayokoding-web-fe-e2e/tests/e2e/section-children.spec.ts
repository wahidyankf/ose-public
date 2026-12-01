// A section lists each of its children once in its content. The authored body of /id/belajar already links every
// visible child, so the page shows that list and adds no second list of the same children.
import { expect, test } from "@playwright/test";
import { gotoPage } from "./support/http";

const children = ["/id/belajar/ikhtisar", "/id/belajar/manusia", "/id/belajar/perkenalan"];

test("a section whose body links its children shows each child once", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await gotoPage(page, "/id/belajar");
  const article = page.locator("article.article-body");
  for (const child of children) {
    await expect(article.locator(`a[href="${child}"]`)).toHaveCount(1);
  }
});
