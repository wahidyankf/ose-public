// Locale landing steps for the Playwright E2E adapter. Expected sections and landing paths are read from the real corpus
// and the real manifests on disk, so the landing is checked against the content it serves.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { bodyOf, gotoPage, statusOf } from "../support/http";

const { Given, When, Then } = createBdd();

// Behaviour corpus binding (contract C13). The browser home runs the entry-pages feature on the real corpus.
// @scenario specs/apps/ayokoding/web/behaviours/navigation/entry-pages.feature: *

const repoRoot = path.resolve(__dirname, "../../../../..");
const contentRoot = path.join(repoRoot, "apps/ayokoding-www/content");
const manifestRoot = path.join(repoRoot, "apps/ayokoding-www/src/features/course-paths/manifests");
const landingPathCap = 4;

// englishSections lists the English top-level sections on disk: directories whose _index.md is published.
function englishSections(): string[] {
  return readdirSync(path.join(contentRoot, "en"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(path.join(contentRoot, "en", entry.name, "_index.md")))
    .filter(
      (entry) =>
        !/^draft:\s*true\s*$/m.test(readFileSync(path.join(contentRoot, "en", entry.name, "_index.md"), "utf8")),
    )
    .map((entry) => entry.name);
}

// careerPathIds lists the careers path identifiers of the manifests on disk, up to the landing's card cap.
function careerPathIds(): string[] {
  const ids: string[] = [];
  const visit = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.name.endsWith(".json")) {
        const manifest = JSON.parse(readFileSync(full, "utf8")) as { pathId?: string };
        if (manifest.pathId?.startsWith("careers/")) ids.push(manifest.pathId);
      }
    }
  };
  visit(manifestRoot);
  return ids.sort().slice(0, landingPathCap);
}

Given("the corpus has sections and the manifests define paths", async () => {
  expect(englishSections().length).toBeGreaterThan(0);
  expect(careerPathIds().length).toBeGreaterThan(0);
});

When("a reader requests a locale landing page", async ({ page }) => {
  await gotoPage(page, "/en");
});

Then("the page shows a card for each top-level section and for each landing path", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  const body = bodyOf(page);
  for (const slug of englishSections()) {
    expect(body).toContain(`data-landing-section="${slug}"`);
  }
  for (const id of careerPathIds()) {
    expect(body).toContain(`data-landing-path="${id}"`);
  }
});

Then("no card names an item that the corpus or manifests do not contain", async ({ page }) => {
  const body = bodyOf(page);
  const sections = [...body.matchAll(/data-landing-section="([^"]*)"/g)].map((match) => match[1]);
  expect(sections.sort()).toEqual(englishSections().sort());
  const paths = [...body.matchAll(/data-landing-path="([^"]*)"/g)].map((match) => match[1]);
  expect(paths.sort()).toEqual(careerPathIds().sort());
});

// P8T-18 (DWT-005): each landing path card's course-count badge names its tier hue and is set in uppercase on a tint.
// Behaviour: AYB-094.
Then("each landing path card shows its course count as a tinted uppercase badge", async ({ page }) => {
  const badges = page.locator("[data-landing-path] .card-badge");
  const count = await badges.count();
  expect(count, "landing path badges").toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    const badge = badges.nth(index);
    await expect(badge).toHaveAttribute("data-hue-badge", /^(honey|teal|sage|terracotta|plum|sky)$/);
    const style = await badge.evaluate((element) => {
      const computed = getComputedStyle(element);
      return { transform: computed.textTransform, background: computed.backgroundColor };
    });
    expect(style.transform).toBe("uppercase");
    expect(style.background).not.toBe("rgba(0, 0, 0, 0)");
  }
});

// The path pill keeps the card's side rhythm on both sides, like the title and description above it, so its wash never
// touches the card's edge on a narrow phone (AYB-120, UWT-04). The 1.5 rem rhythm is 24 px at the root size.
Then("each landing path pill keeps the card's side rhythm", async ({ page }) => {
  const pills = page.locator("[data-landing-path] .card-badge");
  const count = await pills.count();
  expect(count, "landing path pills").toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    const pillBox = await pills.nth(index).boundingBox();
    const cardBox = await page.locator("[data-landing-path] .card").nth(index).boundingBox();
    expect(pillBox, `pill ${index} box`).not.toBeNull();
    expect(cardBox, `card ${index} box`).not.toBeNull();
    if (!pillBox || !cardBox) continue;
    expect(Math.abs(pillBox.x - cardBox.x - 24), `pill ${index} left inset`).toBeLessThanOrEqual(1);
    expect(
      Math.abs(cardBox.x + cardBox.width - (pillBox.x + pillBox.width) - 24),
      `pill ${index} right inset`,
    ).toBeLessThanOrEqual(1);
  }
});

// P8T-23 (DWT-010, DWT-011): a landing path card takes the accent fill and the medium shadow on hover; an Explore card
// takes the accent fill with no shadow; each Explore card sets its description directly under its title. Behaviour:
// AYB-112, AYB-113.
Then("each landing path card takes the accent fill and the medium shadow on hover", async ({ page }) => {
  const cards = page.locator("[data-landing-path] a.card");
  const count = await cards.count();
  expect(count, "landing path cards").toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    const card = cards.nth(index);
    const resting = await card.evaluate((element) => getComputedStyle(element).backgroundColor);
    await card.hover();
    await expect.poll(() => card.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe(resting);
    await expect.poll(() => card.evaluate((element) => getComputedStyle(element).boxShadow)).toContain("4px 8px");
  }
});

Then("each Explore card takes the accent fill on hover without a shadow", async ({ page }) => {
  const cards = page.locator("[data-landing-sections] a.card");
  const count = await cards.count();
  expect(count, "Explore cards").toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    const card = cards.nth(index);
    const resting = await card.evaluate((element) => getComputedStyle(element).backgroundColor);
    const restingShadow = await card.evaluate((element) => getComputedStyle(element).boxShadow);
    await card.hover();
    await expect.poll(() => card.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe(resting);
    expect(await card.evaluate((element) => getComputedStyle(element).boxShadow)).toBe(restingShadow);
  }
});

Then("each Explore card sets its description directly under its title", async ({ page }) => {
  const cards = page.locator("[data-landing-sections] a.card");
  const count = await cards.count();
  expect(count, "Explore cards").toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    const gap = await cards.nth(index).evaluate((element) => {
      const title = element.querySelector(".card-title")?.getBoundingClientRect();
      const description = element.querySelector(".card-description")?.getBoundingClientRect();
      return title && description ? description.top - title.bottom : Number.NaN;
    });
    // The old section card stacks its title and description with a 6 px step, whatever the description's line count.
    expect(Math.abs(gap - 6), `Explore card ${index} title-to-description gap`).toBeLessThanOrEqual(1);
  }
});
