// Breadcrumb geometry of a lesson: the trail is one 20px row with no list margin, as the design's breadcrumb is
// (mb-4 text-sm, one non-wrapping row). The prose list margins of the article must not reach the trail's list.
import { expect, test } from "@playwright/test";
import { gotoPage } from "./support/http";
import { primaryPage } from "./support/witness";

const EXPECTED_BREADCRUMB_HEIGHT_PX = 20;

type TestBody = Parameters<typeof test> extends [unknown, unknown, infer Body] ? Body : never;
type TestFixtures = Parameters<TestBody>[0];
type BreadcrumbPage = Readonly<Pick<TestFixtures["page"], "content" | "goto" | "locator" | "setViewportSize">>;
interface BreadcrumbPageFixtures {
  readonly page: BreadcrumbPage;
}

test("the lesson breadcrumb is one 20px row with no list margin", async ({ page }: BreadcrumbPageFixtures) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const primaryLesson = await primaryPage(0);
  await gotoPage(page, primaryLesson.route);
  const geometry = await page
    .locator("nav[data-breadcrumbs]")
    .evaluate((nav: Readonly<Pick<Element, "getBoundingClientRect" | "querySelector">>) => {
      const list = nav.querySelector("ol");
      const first = list?.children[0];
      return {
        height: nav.getBoundingClientRect().height,
        listMarginTop: list ? globalThis.getComputedStyle(list).marginTop : "missing",
        listMarginBottom: list ? globalThis.getComputedStyle(list).marginBottom : "missing",
        itemMarginTop: first ? globalThis.getComputedStyle(first).marginTop : "missing",
      };
    });
  expect(geometry.listMarginTop).toBe("0px");
  expect(geometry.listMarginBottom).toBe("0px");
  expect(geometry.itemMarginTop).toBe("0px");
  expect(geometry.height).toBe(EXPECTED_BREADCRUMB_HEIGHT_PX);
});
