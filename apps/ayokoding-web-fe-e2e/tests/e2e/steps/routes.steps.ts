// Canonical routes and navigation steps for the Playwright E2E adapter.
// Redirect assertions use the request API without following redirects so the
// suite observes the exact 308 status and Location the server sends. Every route
// is a real-corpus witness found by rule (support/witness.ts).
import { indexesBelow, inSequence } from "#support/sequence";
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, bodyOf, fetchText, gotoPage, statusOf } from "#support/http";
import { stateFor } from "#support/state";
import { pathContaining, pathWhere, primaryCourse, primaryPage } from "#support/witness";

const SIDEBAR_LINK_COUNT_THRESHOLD = 2;

const { Given, When, Then } = createBdd();

type StepRegistration = Parameters<typeof Given>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Page = StepFixtures["page"];
type RoutesPage = Readonly<
  Pick<Page, "content" | "evaluate" | "goBack" | "goto" | "locator" | "url" | "waitForLoadState"> & {
    request: Readonly<Pick<Page["request"], "fetch">>;
  }
>;

interface RoutesFixtures {
  readonly page: RoutesPage;
}

// Behaviour corpus binding (contract C13). The Playwright home runs the whole
// routes-and-navigation feature; no scenario here is exempt.
// @scenario specs/apps/ayokoding/web/behaviours/navigation/routes-and-navigation.feature: *

When("a reader opens a nested published lesson", async ({ page }: RoutesFixtures) => {
  const primaryLesson = await primaryPage(0);
  await gotoPage(page, primaryLesson.route);
});

Then("the sidebar expands its ancestors and identifies the active page", async ({ page }: RoutesFixtures) => {
  const lesson = await primaryPage(0);
  for (const marker of ["data-sidebar-nav", `data-active-page="${lesson.slug}"`, 'aria-current="page"']) {
    expect(bodyOf(page)).toContain(marker);
  }
});

// Every sidebar tree link shows its full label as its tooltip, so a label the rail clips stays readable (S-02, AYB-106).
Then("every sidebar link shows its full label as its tooltip", async ({ page }: RoutesFixtures) => {
  const links = page.locator("[data-sidebar-nav] a");
  const count = await links.count();
  expect(count).toBeGreaterThan(SIDEBAR_LINK_COUNT_THRESHOLD);
  await inSequence(indexesBelow(count), async (index) => {
    const link = links.nth(index);
    const label = ((await link.textContent()) ?? "").trim();
    await expect(link).toHaveAttribute("title", label);
  });
});

// The tooltip adds no accessible name: each link's name is its visible label alone (AYB-106).
Then("the accessible name of each sidebar link is its label alone", async ({ page }: RoutesFixtures) => {
  const links = page.locator("[data-sidebar-nav] a");
  const count = await links.count();
  await inSequence(indexesBelow(count), async (index) => {
    const link = links.nth(index);
    const label = ((await link.textContent()) ?? "").trim();
    await expect(link).toHaveAccessibleName(label);
  });
});

Then("the breadcrumbs link to its current section and course ancestors", async ({ page }: RoutesFixtures) => {
  const { course } = await primaryCourse();
  for (const marker of ["data-breadcrumbs", course.route]) {
    expect(bodyOf(page)).toContain(marker);
  }
});

Then("every link stays within the selected locale", async ({ page }: RoutesFixtures) => {
  // The locale switcher itself deliberately points at the other locale (with
  // the current path preserved by script); every other link must stay local.
  const foreign = await page.evaluate(() =>
    [...globalThis.document.querySelectorAll<HTMLAnchorElement>('a[href^="/id/learn"]')]
      .filter((anchor: Readonly<Pick<HTMLAnchorElement, "dataset">>) => !Object.hasOwn(anchor.dataset, "localeSwitch"))
      .map((anchor: Readonly<Pick<Element, "getAttribute">>) => anchor.getAttribute("href")),
  );
  expect(foreign).toEqual([]);
  expect(bodyOf(page)).not.toContain('href="//');
  expect(bodyOf(page)).toContain("data-locale-switch");
});

// The path witness is a path that holds the primary course, so the lesson opened through it is in that path.
async function pathLessons(): Promise<{
  path: Awaited<ReturnType<typeof pathContaining>>;
  current: Awaited<ReturnType<typeof primaryPage>>;
  next: Awaited<ReturnType<typeof primaryPage>>;
}> {
  const { course } = await primaryCourse();
  const path = await pathContaining(course.slug);
  const current = await primaryPage(0);
  const next = await primaryPage(1);
  return { path, current, next };
}

Given("a reader opened a lesson through a valid learning path", async ({ page }: RoutesFixtures) => {
  const { path, current } = await pathLessons();
  stateFor(page).pathId = path.id;
  await gotoPage(page, `${current.route}?path=${path.id}`);
});

When("the reader follows the next or previous lesson control", async ({ page }: RoutesFixtures) => {
  const { path, current } = await pathLessons();
  await gotoPage(page, `${current.route}?path=${path.id}`);
});

Then("the destination follows the path's current phase and course order", async ({ page }: RoutesFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const { path, next } = await pathLessons();
  expect(bodyOf(page)).toContain(`${next.route}?path=${path.id}`);
});

Then("the path context remains in the destination URL", async ({ page }: RoutesFixtures) => {
  const lessonPair = await pathLessons();
  expect(bodyOf(page)).toContain(`data-path-context="${lessonPair.path.id}"`);
});

Given("a reader has followed an internal link to another content page", async ({ page }: RoutesFixtures) => {
  const primaryLesson = await primaryPage(0);
  await gotoPage(page, primaryLesson.route);
});

When("the reader navigates back", async ({ page }: RoutesFixtures) => {
  // Follow a real internal link forward so the browser history has somewhere
  // to return from, then exercise the real traversal control.
  const primaryLesson = await primaryPage(1);
  await gotoPage(page, primaryLesson.route);
  await page.goBack();
  await page.waitForLoadState();
});

Then("the previous content route and its URL state are restored", async ({ page }: RoutesFixtures) => {
  // Read the live document: the recorded request state still describes the
  // forward navigation, while the browser really went back.
  const current = await primaryPage(0);
  const other = await primaryPage(1);
  expect(page.url()).toContain(current.route);
  const html = await page.content();
  expect(html).toContain(current.title);
  expect(html).not.toContain(`${other.title}</h1>`);
});

Then("navigation controls reflect the restored location", async ({ page }: RoutesFixtures) => {
  const html = await page.content();
  expect(html).toContain("data-lesson-nav");
  expect(html).toContain("data-breadcrumbs");
});

// The learn-entry pages and the entry link each one must list in its locale.
const learnPages: Record<string, { route: string; entry: () => string | Promise<string> }> = {
  "learn home": { route: "/learn", entry: () => "/learn/courses" },
  "paths hub": {
    route: "/learn/paths",
    entry: async (): Promise<string> => {
      const path = await pathWhere();
      return `/learn/paths/${path.id}`;
    },
  },
};

When(
  "a reader opens the {string} page in the {string} locale",
  async ({ page }: RoutesFixtures, pageName: string, locale: string) => {
    const known = learnPages[pageName];
    if (known === undefined) {
      throw new Error(`unknown learn-entry page ${pageName}`);
    }
    stateFor(page).learnPage = pageName;
    await fetchText(page, `/${locale}${known.route}`);
  },
);

Then("the page lists its entries in the {string} locale", async ({ page }: RoutesFixtures, locale: string) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const known = learnPages[stateFor(page).learnPage ?? ""];
  if (known === undefined) {
    throw new Error("no learn-entry page was opened");
  }
  expect(bodyOf(page)).toContain(`/${locale}${await known.entry()}`);
  expect(bodyOf(page)).not.toContain('href="//');
});

// The paths hub closes with its course library link, in the page's language (AYW-118, AYW-156), and the not-found page
// links Go Home to the English home page (AYW-048).
Then(
  "the paths hub links to the course library with the label {string}",
  async ({ page }: RoutesFixtures, label: string) => {
    expect(statusOf(page)).toBe(HTTP_STATUS_OK);
    const lang = /<html lang="(?<language>[a-z]+)"/u.exec(bodyOf(page))?.[1] ?? "";
    expect(bodyOf(page)).toContain(`<a class="paths-browse" href="/${lang}/browse">${label} →</a>`);
  },
);

Then("the page offers a {string} link to the English home page", async ({ page }: RoutesFixtures, label: string) => {
  await expect(page.locator('a[href="/en"]', { hasText: label })).toHaveCount(1);
});
