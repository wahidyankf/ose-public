// Locale landing steps for the Playwright E2E adapter. Expected sections and landing paths are read from the real corpus
// and the real manifests on disk, so the landing is checked against the content it serves.
import { indexesBelow, inSequence } from "#support/sequence";
import { promises } from "node:fs";
import path from "node:path";
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, bodyOf, gotoPage, statusOf } from "#support/http";
import { repoRoot } from "#support/witness";

const pathIdOf = (manifest: unknown): string | undefined => {
  if (typeof manifest !== "object" || manifest === null || !("pathId" in manifest)) {
    return undefined;
  }
  return typeof manifest.pathId === "string" ? manifest.pathId : undefined;
};

const EXPECTED_PATH_PILL_INSET_PX = 24;
const EXPECTED_TITLE_DESCRIPTION_GAP_PX = 6;

const { Given, When, Then } = createBdd();

type StepRegistration = Parameters<typeof Given>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Page = StepFixtures["page"];

type EntryLandingPage = Readonly<Pick<Page, "content" | "goto" | "locator">>;

interface EntryLandingFixtures {
  readonly page: EntryLandingPage;
}

// Behaviour corpus binding (contract C13). The browser home runs the entry-pages feature on the real corpus.
// @scenario specs/apps/ayokoding/www/behaviours/navigation/entry-pages.feature: *

const contentRoot = path.join(repoRoot, "apps/ayokoding-www/content");
const manifestRoot = path.join(repoRoot, "apps/ayokoding-www/manifests");
const landingPathCap = 4;

// The `englishSections` helper lists the English top-level sections on disk: directories whose _index.md is published.
async function englishSections(): Promise<string[]> {
  const localeRoot = path.join(contentRoot, "en");
  const entries = await promises.readdir(localeRoot, { withFileTypes: true });
  const names = entries
    .filter((entry: Readonly<{ isDirectory: () => boolean }>) => entry.isDirectory())
    .map((entry: Readonly<{ name: string }>) => entry.name);
  const existing = await Promise.all(
    names.map(async (name): Promise<string | undefined> => {
      try {
        await promises.access(path.join(localeRoot, name, "_index.md"));
        return name;
      } catch {
        return undefined;
      }
    }),
  );
  const published = await Promise.all(
    existing
      .filter((name) => name !== undefined)
      .map(async (name): Promise<string | undefined> => {
        const text = await promises.readFile(path.join(localeRoot, name, "_index.md"), "utf8");
        return /^draft:\s*true\s*$/mu.test(text) ? undefined : name;
      }),
  );
  return published.filter((name) => name !== undefined);
}

async function* manifestTexts(dir: string): AsyncGenerator<string> {
  for (const entry of await promises.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* manifestTexts(full);
    } else if (entry.name.endsWith(".json")) {
      yield promises.readFile(full, "utf8");
    }
  }
}

// The career path identifiers of the real manifests, up to the landing's card cap.
async function careerPathIds(): Promise<string[]> {
  const ids: string[] = [];
  for await (const text of manifestTexts(manifestRoot)) {
    const parsed: unknown = JSON.parse(text);
    const pathId = pathIdOf(parsed);
    if (pathId?.startsWith("careers/") === true) {
      ids.push(pathId);
    }
  }
  return ids.toSorted().slice(0, landingPathCap);
}

Given("the corpus has sections and the manifests define paths", async () => {
  const sections = await englishSections();
  expect(sections.length).toBeGreaterThan(0);
  const paths = await careerPathIds();
  expect(paths.length).toBeGreaterThan(0);
});

When("a reader requests a locale landing page", async ({ page }: EntryLandingFixtures) => {
  await gotoPage(page, "/en");
});

Then(
  "the page shows a card for each top-level section and for each landing path",
  async ({ page }: EntryLandingFixtures) => {
    expect(statusOf(page)).toBe(HTTP_STATUS_OK);
    const body = bodyOf(page);
    for (const slug of await englishSections()) {
      expect(body).toContain(`data-landing-section="${slug}"`);
    }
    for (const id of await careerPathIds()) {
      expect(body).toContain(`data-landing-path="${id}"`);
    }
  },
);

Then("no card names an item that the corpus or manifests do not contain", async ({ page }: EntryLandingFixtures) => {
  const body = bodyOf(page);
  const sections = [...body.matchAll(/data-landing-section="(?<section>[^"]*)"/gu)].map(
    (match: readonly string[]) => match[1] ?? "",
  );
  const expectedSections = await englishSections();
  expect(sections.toSorted((a, b) => a.localeCompare(b))).toEqual(
    expectedSections.toSorted((a, b) => a.localeCompare(b)),
  );
  const paths = [...body.matchAll(/data-landing-path="(?<path>[^"]*)"/gu)].map(
    (match: readonly string[]) => match[1] ?? "",
  );
  const expectedPaths = await careerPathIds();
  expect(paths.toSorted((a, b) => a.localeCompare(b))).toEqual(expectedPaths.toSorted((a, b) => a.localeCompare(b)));
});

// P8T-18 (DWT-005): each landing path card's course-count badge names its tier hue and is set in uppercase on a tint.
// Behaviour: AYB-094.
Then(
  "each landing path card shows its course count as a tinted uppercase badge",
  async ({ page }: EntryLandingFixtures) => {
    const badges = page.locator("[data-landing-path] .card-badge");
    const count = await badges.count();
    expect(count, "landing path badges").toBeGreaterThan(0);
    await Promise.all(
      Array.from({ length: count }, async (_, index): Promise<void> => {
        const badge = badges.nth(index);
        await expect(badge).toHaveAttribute("data-hue-badge", /^(?<hue>honey|teal|sage|terracotta|plum|sky)$/u);
        const style = await badge.evaluate((element: Element) => {
          const computed = globalThis.getComputedStyle(element);
          return { transform: computed.textTransform, background: computed.backgroundColor };
        });
        expect(style.transform).toBe("uppercase");
        expect(style.background).not.toBe("rgba(0, 0, 0, 0)");
      }),
    );
  },
);

// The path pill keeps the card's side rhythm on both sides, like the title and description above it, so its wash never
// touches the card's edge on a narrow phone (AYB-120, UWT-04). The 1.5 rem rhythm is 24 px at the root size.
Then("each landing path pill keeps the card's side rhythm", async ({ page }: EntryLandingFixtures) => {
  const pills = page.locator("[data-landing-path] .card-badge");
  const count = await pills.count();
  expect(count, "landing path pills").toBeGreaterThan(0);
  await Promise.all(
    Array.from({ length: count }, async (_, index): Promise<void> => {
      const pillBox = await pills.nth(index).boundingBox();
      const cardBox = await page.locator("[data-landing-path] .card").nth(index).boundingBox();
      expect(pillBox, `pill ${index} box`).not.toBeNull();
      expect(cardBox, `card ${index} box`).not.toBeNull();
      if (!pillBox || !cardBox) {
        return;
      }
      expect(
        Math.abs(pillBox.x - cardBox.x - EXPECTED_PATH_PILL_INSET_PX),
        `pill ${index} left inset`,
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(cardBox.x + cardBox.width - (pillBox.x + pillBox.width) - EXPECTED_PATH_PILL_INSET_PX),
        `pill ${index} right inset`,
      ).toBeLessThanOrEqual(1);
    }),
  );
});

// P8T-23 (DWT-010, DWT-011): a landing path card takes the accent fill and the medium shadow on hover; an Explore card
// takes the accent fill with no shadow; each Explore card sets its description directly under its title. Behaviour:
// AYB-112, AYB-113.
Then(
  "each landing path card takes the accent fill and the medium shadow on hover",
  async ({ page }: EntryLandingFixtures) => {
    const cards = page.locator("[data-landing-path] a.card");
    const count = await cards.count();
    expect(count, "landing path cards").toBeGreaterThan(0);
    await inSequence(indexesBelow(count), async (index) => {
      const card = cards.nth(index);
      const resting = await card.evaluate((element: Element) => globalThis.getComputedStyle(element).backgroundColor);
      await card.hover();
      await expect
        .poll(async () => card.evaluate((element: Element) => globalThis.getComputedStyle(element).backgroundColor))
        .not.toBe(resting);
      await expect
        .poll(async () => card.evaluate((element: Element) => globalThis.getComputedStyle(element).boxShadow))
        .toContain("4px 8px");
    });
  },
);

Then("each Explore card takes the accent fill on hover without a shadow", async ({ page }: EntryLandingFixtures) => {
  const cards = page.locator("[data-landing-sections] a.card");
  const count = await cards.count();
  expect(count, "Explore cards").toBeGreaterThan(0);
  await inSequence(indexesBelow(count), async (index) => {
    const card = cards.nth(index);
    const resting = await card.evaluate((element: Element) => globalThis.getComputedStyle(element).backgroundColor);
    const restingShadow = await card.evaluate((element: Element) => globalThis.getComputedStyle(element).boxShadow);
    await card.hover();
    await expect
      .poll(async () => card.evaluate((element: Element) => globalThis.getComputedStyle(element).backgroundColor))
      .not.toBe(resting);
    expect(await card.evaluate((element: Element) => globalThis.getComputedStyle(element).boxShadow)).toBe(
      restingShadow,
    );
  });
});

Then("each Explore card sets its description directly under its title", async ({ page }: EntryLandingFixtures) => {
  const cards = page.locator("[data-landing-sections] a.card");
  const count = await cards.count();
  expect(count, "Explore cards").toBeGreaterThan(0);
  await Promise.all(
    Array.from({ length: count }, async (_, index): Promise<void> => {
      const gap = await cards.nth(index).evaluate((element: Readonly<Pick<Element, "querySelector">>) => {
        const title = element.querySelector(".card-title")?.getBoundingClientRect();
        const description = element.querySelector(".card-description")?.getBoundingClientRect();
        return title && description ? description.top - title.bottom : Number.NaN;
      });
      // The old section card stacks its title and description with a 6 px step, whatever the description's line count.
      expect(
        Math.abs(gap - EXPECTED_TITLE_DESCRIPTION_GAP_PX),
        `Explore card ${index} title-to-description gap`,
      ).toBeLessThanOrEqual(1);
    }),
  );
});
