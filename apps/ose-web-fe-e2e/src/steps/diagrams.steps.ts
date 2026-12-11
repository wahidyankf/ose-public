import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

// @scenario specs/apps/ose/web/behaviours/frontend/diagrams/diagrams.feature: Mermaid diagrams render as pictures on the About page

const { Then } = createBdd();

Then("the page shows a rendered diagram", async ({ page }) => {
  // mermaid replaces each diagram's source with an svg once the self-hosted script runs.
  await expect(page.locator("code.mermaid svg, pre.mermaid svg").first()).toBeVisible({ timeout: 15000 });
});

Then("the page reports no content security policy violation", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|violates the following/.test(message.text())) violations.push(message.text());
  });
  page.on("pageerror", (error) => violations.push(error.message));
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("code.mermaid svg, pre.mermaid svg").first()).toBeVisible({ timeout: 15000 });
  expect(violations).toEqual([]);
});
