// @scenario specs/apps/organiclever/www/behaviours/frontend/accessibility/accessibility.feature: Pages have proper heading hierarchy
// @scenario specs/apps/organiclever/www/behaviours/frontend/accessibility/accessibility.feature: Color contrast meets WCAG AA requirements
// @scenario specs/apps/organiclever/www/behaviours/frontend/accessibility/accessibility.feature: Images have text alternatives

/**
 * Step definitions for the Accessibility Compliance feature.
 *
 * Covers: specs/apps/organiclever/www/behaviours/frontend/accessibility/accessibility.feature
 *
 * Uses axe-core via @axe-core/playwright to validate WCAG AA compliance and
 * supplements automated scanning with targeted assertions for heading hierarchy.
 */
import { createBdd, test } from "playwright-bdd";
import type { APIRequestContext, Page } from "@playwright/test";
import AxeScan from "@axe-core/playwright";

const { Given: given, When: when, Then: then } = createBdd();
const { expect } = test;
const ERROR_STATUS_START = 400;

given("the app is running", async ({ request }: { readonly request: APIRequestContext }) => {
  const response = await request.get("/");
  expect(response.status(), "the coming-soon page must be reachable").toBeLessThan(ERROR_STATUS_START);
});

when("I navigate to any page", async ({ page }: { readonly page: Page }) => {
  await page.goto("/");
  await page.waitForLoadState("load");
});

then("each page should have exactly one h1 element", async ({ page }: { readonly page: Page }) => {
  const h1Count = await page.locator("h1").count();
  expect(h1Count).toBe(1);
});

then(/^heading levels should not skip \(no h1 followed by h3\)$/u, async ({ page }: { readonly page: Page }) => {
  // Collect all heading levels in document order and verify no level is skipped.
  const headingLevels = await page.evaluate(() => {
    const headings = [...globalThis.document.querySelectorAll("h1, h2, h3, h4, h5, h6")];
    return headings.map(({ tagName }: { readonly tagName: string }) => Number(tagName.replace("H", "")));
  });

  for (let i = 1; i < headingLevels.length; i++) {
    const prev = headingLevels[i - 1];
    const curr = headingLevels[i];
    if (prev !== undefined && curr !== undefined && curr > prev) {
      expect(curr - prev, `Heading level jumped from h${prev} to h${curr}`).toBeLessThanOrEqual(1);
    }
  }
});

then(
  /^all text should meet WCAG AA contrast ratio \(4\.5:1 for normal text\)$/u,
  async ({ page }: { readonly page: Page }) => {
    const results = await new AxeScan({ page }).withRules(["color-contrast"]).analyze();
    expect(results.violations).toHaveLength(0);
  },
);

then("all interactive elements should have sufficient contrast", async ({ page }: { readonly page: Page }) => {
  const results = await new AxeScan({ page }).withRules(["color-contrast"]).analyze();
  expect(results.violations).toHaveLength(0);
});

then("images should have alt attributes", async ({ page }: { readonly page: Page }) => {
  // An empty alt is valid for decorative images; only a missing attribute is invalid.
  await expect(page.locator("img:not([alt])"), "Image must have an alt attribute").toHaveCount(0);
});
