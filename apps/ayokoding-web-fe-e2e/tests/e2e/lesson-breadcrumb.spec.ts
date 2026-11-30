// Breadcrumb geometry of a lesson: the trail is one 20px row with no list margin, as the old app's breadcrumb is
// (mb-4 text-sm, one non-wrapping row). The prose list margins of the article must not reach the trail's list.
import { expect, test } from "@playwright/test";
import { gotoPage } from "./support/http";
import { primaryPage } from "./support/witness";

test("the lesson breadcrumb is one 20px row with no list margin", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await gotoPage(page, primaryPage(0).route);
  const geometry = await page.locator("nav[data-breadcrumbs]").evaluate((nav) => {
    const list = nav.querySelector("ol");
    const items = list ? Array.from(list.children) : [];
    return {
      height: nav.getBoundingClientRect().height,
      listMarginTop: list ? getComputedStyle(list).marginTop : "missing",
      listMarginBottom: list ? getComputedStyle(list).marginBottom : "missing",
      itemMarginTop: items.length > 0 ? getComputedStyle(items[0]).marginTop : "missing",
    };
  });
  expect(geometry.listMarginTop).toBe("0px");
  expect(geometry.listMarginBottom).toBe("0px");
  expect(geometry.itemMarginTop).toBe("0px");
  expect(geometry.height).toBe(20);
});
