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
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const { Given, When, Then } = createBdd();

Given("the app is running", async ({ request }) => {
  const response = await request.get("/");
  expect(response.status(), "the coming-soon page must be reachable").toBeLessThan(400);
});

When("I navigate to any page", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("load");
});

Then("each page should have exactly one h1 element", async ({ page }) => {
  const h1Count = await page.locator("h1").count();
  expect(h1Count).toBe(1);
});

Then(/^heading levels should not skip \(no h1 followed by h3\)$/, async ({ page }) => {
  // Collect all heading levels in document order and verify no level is skipped.
  const headingLevels = await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6"));
    return headings.map((h) => parseInt(h.tagName.replace("H", ""), 10));
  });

  for (let i = 1; i < headingLevels.length; i++) {
    const prev = headingLevels[i - 1];
    const curr = headingLevels[i];
    if (prev !== undefined && curr !== undefined && curr > prev) {
      expect(curr - prev, `Heading level jumped from h${prev} to h${curr}`).toBeLessThanOrEqual(1);
    }
  }
});

Then(/^all text should meet WCAG AA contrast ratio \(4\.5:1 for normal text\)$/, async ({ page }) => {
  const results = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  expect(results.violations).toHaveLength(0);
});

Then("all interactive elements should have sufficient contrast", async ({ page }) => {
  const results = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  expect(results.violations).toHaveLength(0);
});

Then("images should have alt attributes", async ({ page }) => {
  const images = await page.locator("img").all();
  for (const img of images) {
    const alt = await img.getAttribute("alt");
    // alt="" is valid for decorative images; only null is invalid.
    expect(alt, "Image must have an alt attribute").not.toBeNull();
  }
});
