import type { Page, Route } from "@playwright/test";
import { createBdd, test } from "playwright-bdd";

// @scenario specs/apps/ose/www/behaviours/frontend/diagrams/diagrams.feature: Mermaid diagrams render as pictures on the About page
// @scenario specs/apps/ose/www/behaviours/frontend/diagrams/diagrams.feature: A diagram rendering failure is reported
// @scenario specs/apps/ose/www/behaviours/frontend/diagrams/diagrams.feature: A missing diagram renderer leaves the page usable
// @scenario specs/apps/ose/www/behaviours/frontend/diagrams/diagrams.feature: A page without diagrams remains usable

const { Then: then, When: when } = createBdd();
const { expect } = test;
const pageErrors: string[] = [];

when("a visitor opens the home page without diagrams", async ({ page }: { readonly page: Page }) => {
  pageErrors.length = 0;
  page.on("pageerror", ({ message }: { readonly message: string }) => {
    pageErrors.push(message);
  });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator("pre code.mermaid, code.mermaid, pre.mermaid")).toHaveCount(0);
});

when("a visitor opens the About page without a diagram renderer", async ({ page }: { readonly page: Page }) => {
  pageErrors.length = 0;
  page.on("pageerror", ({ message }: { readonly message: string }) => {
    pageErrors.push(message);
  });
  await page.route("**/js/mermaid.min.js", async (route: Route) => {
    await route.fulfill({ contentType: "application/javascript", body: "" });
  });
  await page.goto("/about", { waitUntil: "networkidle" });
});

then("the page remains usable without a diagram error", async ({ page }: { readonly page: Page }) => {
  await expect(page.locator("body")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});

when("a visitor opens the About page with a failing diagram renderer", async ({ page }: { readonly page: Page }) => {
  pageErrors.length = 0;
  page.on("pageerror", ({ message }: { readonly message: string }) => {
    pageErrors.push(message);
  });
  await page.route("**/js/mermaid.min.js", async (route: Route) => {
    await route.fulfill({
      contentType: "application/javascript",
      body: 'globalThis.mermaid = { initialize() {}, run() { return Promise.reject(new Error("invalid diagram")); } };',
    });
  });
  await page.goto("/about");
});

then(
  "the page reports the diagram rendering failure without an uncaught error",
  async ({ page }: { readonly page: Page }) => {
    await expect(page.getByRole("alert")).toHaveText("Mermaid diagram rendering failed.");
    expect(pageErrors).toEqual([]);
  },
);

then("the page shows a rendered diagram", async ({ page }: { readonly page: Page }) => {
  // Mermaid replaces each diagram's source with an SVG once the self-hosted script runs.
  await expect(page.locator("code.mermaid svg, pre.mermaid svg").first()).toBeVisible({ timeout: 15_000 });
});

then("the page reports no content security policy violation", async ({ page }: { readonly page: Page }) => {
  const violations: string[] = [];
  page.on("console", (message: { readonly text: () => string }) => {
    if (/Content Security Policy|violates the following/u.test(message.text())) {
      violations.push(message.text());
    }
  });
  page.on("pageerror", ({ message }: { readonly message: string }) => violations.push(message));
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("code.mermaid svg, pre.mermaid svg").first()).toBeVisible({ timeout: 15_000 });
  expect(violations).toEqual([]);
});
