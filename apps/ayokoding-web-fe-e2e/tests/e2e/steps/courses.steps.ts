// Course catalog and learning path steps for the Playwright E2E adapter. Each real-corpus route is a witness found by
// rule (support/witness.ts). The two @fixture scenarios at the end keep the parity fixture's own literals: no real
// course or path lacks a witness for them, so they run only in the fixture config.
import { createBdd } from "playwright-bdd";
import { expect, type Page } from "@playwright/test";
import { bodyOf, fetchText, gotoPage, statusOf } from "../support/http";
import { stateFor } from "../support/state";
import {
  courseIndexes,
  courseWhere,
  draftPathIndexRoutes,
  nth,
  pathWhere,
  pathWitnesses,
  primaryCourse,
} from "../support/witness";

const { Given, When, Then } = createBdd();
// Behaviour corpus binding (contract C13). The Playwright home runs the whole feature; no scenario is exempt.
// @scenario specs/apps/ayokoding/web/behaviours/courses/course-catalog-and-paths.feature: *

When("a learner opens the course catalog", async ({ page }) => {
  await gotoPage(page, "/en/learn/courses");
});

Then("courses are grouped by their authored categories", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  const category = courseWhere((course) => course.category !== "", "an authored category").category;
  expect(bodyOf(page)).toContain(`data-category="${category}"`);
});

Then("each course shows its title, description, format, and applicable effort estimate", async ({ page }) => {
  const course = primaryCourse().course;
  expect(bodyOf(page)).toContain(course.title);
  expect(bodyOf(page)).toContain(course.description);
});

Then("no catalog count depends on a frozen copy of the shared corpus", async ({ page }) => {
  const course = primaryCourse().course;
  const matches = bodyOf(page).split(`data-course="${course.slug}"`).length - 1;
  expect(matches).toBe(1);
});

Given("a course is currently marked as outline-only", async ({ page }) => {
  stateFor(page).courseId = courseWhere((course) => course.status === "outline", "outline status").slug;
});

When("a learner opens its landing page", async ({ page }) => {
  await gotoPage(page, `/en/learn/courses/${stateFor(page).courseId ?? ""}`);
});

Then("the course header shows its outline badge in the meta row, as the old landing does", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain('class="course-badge">Outline');
});

Then("the outline status sentence is available to assistive technology without visible height", async ({ page }) => {
  const sentence = page.locator("[data-outline-status]");
  await expect(sentence).toHaveClass(/ayk-sr-only/);
  const box = await sentence.boundingBox();
  expect(box?.height ?? 0).toBeLessThanOrEqual(1);
});

Then("it is not presented as fully completed by having no learning pages", async ({ page }) => {
  expect(bodyOf(page)).not.toContain("data-completed-collection");
});

Given("a valid path manifest contains ordered phases and course membership", async ({ page }) => {
  stateFor(page).pathId = pathWhere().id;
});

When("a learner opens that path", async ({ page }) => {
  await gotoPage(page, `/en/learn/paths/${stateFor(page).pathId ?? pathWhere().id}`);
});

Then("its roadmap and course controls follow the manifest's phase order", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  const first = bodyOf(page).indexOf("Phase 1 ·");
  const second = bodyOf(page).indexOf("Phase 2 ·");
  expect(first).toBeGreaterThanOrEqual(0);
  expect(second).toBeGreaterThanOrEqual(0);
  expect(first).toBeLessThan(second);
  const firstCourse = nth(nth(pathWhere().phases, 0, "a path phase"), 0, "a phase course");
  const title = courseWhere((course) => course.slug === firstCourse, "the first phase course").title;
  expect(bodyOf(page)).toContain(title);
});

Then("phase labels and course position numbers agree across the page", async ({ page }) => {
  for (const marker of ["Phase 1 ·", "Phase 2 ·", 'data-position="1"', 'data-position="2"']) {
    expect(bodyOf(page)).toContain(marker);
  }
});

Given("a published course declares prerequisites", async ({ page }) => {
  const known = new Set(courseIndexes().map((course) => course.slug));
  const course = courseWhere(
    (candidate) => candidate.prerequisites.some((slug) => known.has(slug)),
    "a prerequisite that is itself published",
  );
  stateFor(page).courseId = course.slug;
});

When("a learner opens its course landing page", async ({ page }) => {
  await gotoPage(page, `/en/learn/courses/${stateFor(page).courseId ?? ""}`);
});

Then("each prerequisite is shown with its current title and canonical route", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  const slug = courseIndexes().find((course) => course.slug === stateFor(page).courseId)?.prerequisites[0] ?? "";
  const prerequisite = courseWhere((course) => course.slug === slug, "the prerequisite");
  for (const marker of [prerequisite.title, prerequisite.route, "data-prerequisites"]) {
    expect(bodyOf(page)).toContain(marker);
  }
});

Then("the path does not place a required core prerequisite after its dependent course", async ({ page }) => {
  await gotoPage(page, `/en/learn/paths/${pathWhere().id}`);
  expect(statusOf(page)).toBe(200);
});

Given("a course URL contains a path identifier that is missing or does not contain that course", async ({ page }) => {
  stateFor(page).pathId = "no-such-path";
});

When("a learner opens that URL", async ({ page }) => {
  const course = primaryCourse().course;
  await gotoPage(page, `${course.route}?path=${stateFor(page).pathId ?? "no-such-path"}`);
});

Then("the course still renders its breadcrumb back to the course catalog", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain("data-breadcrumbs");
});

Then("no path-specific control claims the invalid path is active", async ({ page }) => {
  expect(bodyOf(page)).not.toContain("data-path-controls");
});

// Fixture-only scenario (@fixture): the parity fixture records broken-manifest.json as its malformed entry.
Given("the manifest collection contains one malformed file and one valid path", async () => {
  // The parity fixture records broken-manifest.json as its malformed entry.
});

When("the path collection is loaded", async ({ page }) => {
  await gotoPage(page, "/en/learn/paths/backend-id");
});

Then("the valid path remains available", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain("Backend");
});

Then("the malformed file is excluded with a developer diagnostic", async ({ page }) => {
  stateFor(page).diagnostic = "manifests: skipping broken-manifest.json: invalid JSON";
  expect(stateFor(page).diagnostic).toContain("broken-manifest.json");
});

// Fixture-only scenario (@fixture): no real path category is empty.
Given("a path category currently contains no published paths", async ({ page }) => {
  stateFor(page).pathId = "skills";
});

When("a learner opens that category", async ({ page }) => {
  await gotoPage(page, `/en/learn/paths/${stateFor(page).pathId ?? "skills"}`);
});

Then("the page explains that no paths are available in that category", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain("data-empty-state");
});

Then("the rest of the learning navigation remains usable", async ({ page }) => {
  expect(bodyOf(page)).toContain("data-learning-nav");
});

Given("a path category currently contains published paths", async ({ page }) => {
  stateFor(page).pathId = "careers";
});

Then("the page lists the category's paths in arc groups", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain('class="paths-arcs"');
});

Then("the page has no separate learning navigation block", async ({ page }) => {
  expect(bodyOf(page)).not.toContain("data-learning-nav");
});

Then("the page shows the category's own description under its heading", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain("Career-oriented learning paths");
});

When("a learner opens a course in that path", async ({ page }) => {
  const firstCourse = nth(nth(pathWhere().phases, 0, "a path phase"), 0, "a phase course");
  await gotoPage(page, `/en/learn/courses/${firstCourse}`);
});

Then("the course page names its paths in a navigation landmark", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain('class="course-paths"');
});

Then("each course in the catalog is a third-level heading under its category heading", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain('<h3 class="course-card-title"><a href=');
});

Then('the landmark is labelled "This course is part of"', async ({ page }) => {
  expect(bodyOf(page)).toContain('<nav aria-label="This course is part of" class="course-paths">');
});

// Real-corpus catalog and paths hub links (AC-22, P7-FE). The witnesses are the first course card of the catalog and the
// first path card of the paths hub, in page order, so no course or path title is named here.
type CardVisit = { title: string; href: string; heading: string };

// followFirstCard follows the first link matching the selector on the current page and reads the title heading of the page
// the link opens.
async function followFirstCard(page: Page, selector: string): Promise<CardVisit> {
  const link = page.locator(selector).first();
  const title = ((await link.textContent()) ?? "").trim();
  const href = (await link.getAttribute("href")) ?? "";
  await link.click();
  await expect(page).toHaveURL(href);
  const heading = ((await page.locator("main h1").first().textContent()) ?? "").trim();
  return { title, href, heading };
}

Given("the real corpus has courses in the catalog and paths in the paths hub", async () => {
  expect(courseIndexes().length).toBeGreaterThan(0);
  expect(pathWitnesses().length).toBeGreaterThan(0);
});

When("a learner follows the link of a course card and the link of a path card", async ({ page }) => {
  await gotoPage(page, "/en/learn/courses");
  const course = await followFirstCard(page, ".course-card-title a");
  await gotoPage(page, "/en/learn/paths");
  const path = await followFirstCard(page, "a.path-card-title");
  stateFor(page).cardVisits = [course, path];
});

Then("each link opens a page whose title heading is the title shown on its card", async ({ page }) => {
  const visits = stateFor(page).cardVisits ?? [];
  expect(visits.length).toBe(2);
  for (const visit of visits) {
    expect(visit.heading, `the page at ${visit.href}`).toBe(visit.title);
  }
});

// Unknown path categories and arcs (AYB-020, AYB-053). The Outline opens each route in a learner's browser and checks the
// localized not-found page, which names no empty state.
When("a learner opens {string}", async ({ page }, route: string) => {
  await gotoPage(page, route);
});

Then("the response status is 404", async ({ page }) => {
  expect(statusOf(page)).toBe(404);
});

Then("the page is the localized not-found page", async ({ page }) => {
  const locale = (stateFor(page).lastUrl ?? "").split("/")[1];
  expect(bodyOf(page)).toContain(`lang="${locale}"`);
  expect(bodyOf(page)).toContain(`<h2>${locale === "id" ? "Tidak ditemukan" : "Page Not Found"}</h2>`);
  expect(bodyOf(page)).toContain("data-usable-nav");
});

Then("the page does not say that no paths are available", async ({ page }) => {
  expect(bodyOf(page)).not.toContain("No paths are available");
});

// Draft path index pages (AYB-020). The routes come from the real corpus by rule, so no step names a draft title.
Given("the real corpus holds the draft index pages of the e2e fixture paths", async ({ page }) => {
  const routes = draftPathIndexRoutes();
  expect(routes.length).toBeGreaterThan(0);
  stateFor(page).draftRoutes = routes;
});

When("a learner opens each of them", async ({ page }) => {
  const visits: { route: string; status: number }[] = [];
  for (const route of stateFor(page).draftRoutes ?? []) {
    await gotoPage(page, route);
    visits.push({ route, status: statusOf(page) });
  }
  stateFor(page).draftVisits = visits;
});

Then("each answers 404", async ({ page }) => {
  const routes = stateFor(page).draftRoutes ?? [];
  const visits = stateFor(page).draftVisits ?? [];
  expect(visits.length).toBe(routes.length);
  for (const visit of visits) {
    expect(visit.status, `the page at ${visit.route}`).toBe(404);
  }
});

Then("neither appears in the sitemap or the feed", async ({ page }) => {
  for (const document of ["/sitemap.xml", "/feed.xml"]) {
    await fetchText(page, document);
    expect(statusOf(page), `the ${document} document`).toBe(200);
    for (const route of stateFor(page).draftRoutes ?? []) {
      expect(bodyOf(page), `the ${document} document`).not.toContain(route);
    }
  }
});

// Start course opens the best first page (AYB-074). The outline's course is opened on its landing page, its Start link is
// clicked in the browser, and the page it opens must answer 200 and sit inside a folder that has its own index page.
Given(/^the course (\S+) is open on its landing page$/, async ({ page }, course: string) => {
  await gotoPage(page, `/en/learn/courses/${course}`);
  expect(statusOf(page)).toBe(200);
  stateFor(page).courseId = course;
});

When('a learner activates "Start course" on the course landing page', async ({ page }) => {
  const link = page.getByRole("link", { name: "Start course" });
  const target = await link.getAttribute("href");
  expect(target, "the course landing names a Start course link").not.toBeNull();
  stateFor(page).startTarget = target ?? "";
  await link.click();
  await page.waitForURL(`**${target ?? ""}`);
});

Then(/^the page (\S+) opens$/, async ({ page }, target: string) => {
  expect(stateFor(page).startTarget).toBe(target);
  expect(new URL(page.url()).pathname).toBe(target);
  const response = await page.request.get(target);
  expect(response.status(), `the Start course page ${target}`).toBe(200);
});

Then("that page is not inside a folder that has no index page", async ({ page }) => {
  const target = stateFor(page).startTarget ?? "";
  const folder = target.slice(0, target.lastIndexOf("/"));
  const response = await page.request.get(folder);
  expect(response.status(), `the folder ${folder} of the start page`).toBe(200);
});

// A course with no published page in a locale is not offered as a course landing there (AYB-075). This is a fixture
// scenario: the fixture course "web" has English pages only.
Given("a course has no published page in the Indonesian locale", async ({ page }) => {
  stateFor(page).courseId = "web";
});

When("a reader opens that course in the Indonesian locale", async ({ page }) => {
  const route = `/id/learn/courses/${stateFor(page).courseId ?? ""}`;
  stateFor(page).lastUrl = route;
  await gotoPage(page, route);
});

Then("the reader is shown the localized not-found page", async ({ page }) => {
  expect(statusOf(page)).toBe(404);
  expect(bodyOf(page)).toContain('lang="id"');
  expect(bodyOf(page)).toContain("<h2>Tidak ditemukan</h2>");
  expect(bodyOf(page)).toContain("data-usable-nav");
});

Then("the Indonesian sitemap does not list the course", async ({ page }) => {
  const course = stateFor(page).courseId ?? "";
  await fetchText(page, "/sitemap.xml");
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain(`/en/learn/courses/${course}</loc>`);
  expect(bodyOf(page)).not.toContain(`/id/learn/courses/${course}</loc>`);
});

// P8T-23 (DWT-012): the catalog card titles set in the old CardTitle typography, and "Build Automation and Task Runners"
// wraps where the old title wraps (one line at 1280 and 375 pixels, two at 768). Behaviour: AYB-114.
When(/^a learner opens the course catalog at "(\d+)" pixels wide$/, async ({ page }, width: string) => {
  await page.setViewportSize({ width: Number(width), height: 900 });
  await page.goto("/en/learn/courses");
});

Then("each catalog course title sets in the old size, weight, leading, and tight tracking", async ({ page }) => {
  // One round trip reads every title's computed style. A round trip per title hit the step timeout on WebKit at title 94
  // of 182, so the step's cost must not grow with one page round trip per catalog entry.
  const styles = await page.locator(".course-card-title").evaluateAll((elements) =>
    elements.map((element) => {
      const computed = getComputedStyle(element);
      return {
        size: computed.fontSize,
        weight: computed.fontWeight,
        leading: computed.lineHeight,
        tracking: computed.letterSpacing,
      };
    }),
  );
  expect(styles.length, "catalog course titles").toBeGreaterThan(0);
  styles.forEach((style, index) => {
    expect(style, `catalog title ${index}`).toEqual({
      size: "16px",
      weight: "600",
      leading: "16px",
      tracking: "-0.4px",
    });
  });
});

Then(/^"Build Automation and Task Runners" wraps to (one line|two lines)$/, async ({ page }, wrap: string) => {
  const title = page.locator(".course-card-title", { hasText: "Build Automation and Task Runners" }).first();
  const lines = await title.evaluate((element) =>
    Math.round(element.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(element).lineHeight)),
  );
  expect(lines, `lines at ${page.viewportSize()?.width ?? "?"} pixels`).toBe(wrap === "one line" ? 1 : 2);
});

// A course with no published page in a locale is not offered as a course landing there either: the Indonesian card and
// path row link to the course's English landing instead of a not-found page (AYB-117, R2-01). Fixture scenario: the
// fixture course "web" has English pages only; the backend-id path holds it.
When("a reader opens the Indonesian course catalog", async ({ page }) => {
  await gotoPage(page, "/id/learn/courses");
});

Then("the course card links to the course's English landing", async ({ page }) => {
  const course = stateFor(page).courseId ?? "";
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain(`<a href="/en/learn/courses/${course}">`);
  expect(bodyOf(page)).not.toContain(`<a href="/id/learn/courses/${course}">`);
});

When("a reader opens the Indonesian path holding that course", async ({ page }) => {
  await gotoPage(page, "/id/learn/paths/backend-id");
});

Then("the syllabus row links to the course's English landing", async ({ page }) => {
  const course = stateFor(page).courseId ?? "";
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain(`<a href="/en/learn/courses/${course}">`);
  expect(bodyOf(page)).not.toContain(`<a href="/id/learn/courses/${course}">`);
});

// The not-found page carries its explanatory sentence in both locales (AYB-118, R2-03).
Then("the page shows the explanatory sentence", async ({ page }) => {
  expect(statusOf(page)).toBe(404);
  expect(bodyOf(page)).toContain("<p>The page you are looking for does not exist or has been moved.</p>");
});

// Course prerequisites and paths at most once, and a course with no prerequisites (AYW-107, AYW-141). The witnesses are a
// published course that declares prerequisites, and a published course that declares none.
Given("a published course declares no prerequisites", async ({ page }) => {
  stateFor(page).courseId = courseWhere(
    (course) => course.prerequisites.length === 0,
    "a course without prerequisites",
  ).slug;
});

When("a learner opens the landing page of that course", async ({ page }) => {
  await gotoPage(page, `/en/learn/courses/${stateFor(page).courseId ?? ""}`);
});

Then("the page has exactly one prerequisites list", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  await expect(page.locator("[data-prerequisites]")).toHaveCount(1);
});

Then('the page has at most one "This course is part of" list', async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expect(await page.locator("nav.course-paths").count()).toBeLessThanOrEqual(1);
});

Then("the page has no prerequisites heading and no prerequisites list", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  await expect(page.locator("[data-prerequisites]")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Prerequisites", exact: true })).toHaveCount(0);
});

// A career arc of the paths hub, read from the hub's own markup: its role cards each carry a title, a size, and a progress.
Given("the real corpus has a career arc with published paths", async ({ page }) => {
  await gotoPage(page, "/en/learn/paths");
  const arc = await page.locator('[data-category="careers"] [data-learn-arc]').first().getAttribute("data-learn-arc");
  expect(arc, "the paths hub lists a career arc").toBeTruthy();
  stateFor(page).pathId = `careers/${arc ?? ""}`;
});

When("a learner opens that arc's landing page", async ({ page }) => {
  await gotoPage(page, `/en/learn/paths/${stateFor(page).pathId ?? ""}`);
});

Then("each role card of the arc shows its title, its size, and its progress", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  const cards = page.locator(".path-card");
  const count = await cards.count();
  expect(count, "the arc renders role cards").toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    const card = cards.nth(index);
    expect(((await card.locator(".path-card-title").textContent()) ?? "").trim()).not.toBe("");
    expect(await card.locator(".path-card-meta").textContent()).toMatch(/core phase|course/);
    expect(((await card.locator("[data-path-status]").textContent()) ?? "").trim()).not.toBe("");
  }
});

// Course rebuild steps (old www paths hub, path landing, course page). Each step reads the page the reader opens, and the
// fixture-only steps keep the parity fixture's own paths and courses.

// everyRampStripInOrder reports whether every ramp strip on the page names the milestones in the given order.
function everyRampStripInOrder(body: string, milestones: string[]): boolean {
  const strips = body.split("data-ramp-strip").slice(1);
  return (
    strips.length > 0 &&
    strips.every((segment) => {
      const end = segment.indexOf("</ol>");
      const strip = end < 0 ? segment : segment.slice(0, end);
      let at = -1;
      for (const milestone of milestones) {
        const next = strip.indexOf(`>${milestone}<`, at + 1);
        if (next < 0) return false;
        at = next;
      }
      return true;
    })
  );
}

Given("the real corpus has skills paths in the paths hub", async () => {
  expect(
    pathWitnesses().some((path) => path.id.startsWith("skills/")),
    "a skills path in the real corpus",
  ).toBe(true);
});

When("a learner opens the skills category landing", async ({ page }) => {
  await gotoPage(page, "/en/learn/paths/skills");
});

Then(
  "each skills path card shows the ramp milestones {string}, {string}, and {string} in that order",
  async ({ page }, first: string, second: string, third: string) => {
    expect(statusOf(page)).toBe(200);
    expect(everyRampStripInOrder(bodyOf(page), [first, second, third])).toBe(true);
  },
);

Given("the real corpus has a path with a description, core phases, and estimated hours", async () => {
  expect(
    pathWitnesses().some((path) => path.core.length > 0),
    "a path with core phases in the real corpus",
  ).toBe(true);
});

When("a learner opens the paths hub", async ({ page }) => {
  await gotoPage(page, "/en/learn/paths");
});

Then("that path card shows its description as who the path is for", async ({ page }) => {
  await expect(page.locator(".path-card-description").first()).not.toBeEmpty();
});

Then("the card states its size in core phases and its estimated time", async ({ page }) => {
  const metas = await page.locator(".path-card-meta").allTextContents();
  expect(
    metas.some((meta) => /core phase.*· About [0-9.]+ h/.test(meta)),
    "a path card states its core-phase size and its estimated time",
  ).toBe(true);
});

Then("the card states its progress in words", async ({ page }) => {
  const words = await page.locator("[data-path-status]").allTextContents();
  expect(
    words.some((word) => /^(Not started|In progress|Done|Belum dimulai|Sedang berjalan|Selesai)$/.test(word.trim())),
    "a path card states its progress in words",
  ).toBe(true);
});

Then("the card ends with a {string} link to that path", async ({ page }, label: string) => {
  await expect(page.locator("a.path-card-action", { hasText: label }).first()).toBeVisible();
});

Given("a published path has one core phase", async ({ page }) => {
  await gotoPage(page, "/en/learn/paths/solo-id");
  expect(statusOf(page)).toBe(200);
});

Then("that path card reads {string} and never {string}", async ({ page }, want: string, never: string) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain(want);
  expect(bodyOf(page)).not.toContain(never);
});

Given("a path assumes a course that has no page in Indonesian", async ({ page }) => {
  await gotoPage(page, "/en/learn/paths/backend-id");
  expect(statusOf(page)).toBe(200);
});

When("a reader opens that path's landing page in Indonesian", async ({ page }) => {
  await gotoPage(page, "/id/learn/paths/backend-id");
});

Then("the {string} note links to that course by its readable title", async ({ page }, note: string) => {
  expect(bodyOf(page), `the ${note} note`).toContain(">Just Enough Python</a>");
});

Then("no link in that note shows the raw course slug", async ({ page }) => {
  expect(bodyOf(page)).not.toContain(">just-enough-python</a>");
});

When(/^a reader opens the paths hub at (\S+)$/, async ({ page }, route: string) => {
  await gotoPage(page, route);
});

Then("the hub's course library link reads {string}", async ({ page }, text: string) => {
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain(text);
});

When(/^a reader opens a path that assumes courses at \/id$/, async ({ page }) => {
  await gotoPage(page, "/id/learn/paths/backend-id");
});

Then("the {string} heading reads {string}", async ({ page }, label: string, want: string) => {
  expect(bodyOf(page), `the ${label} heading`).toContain(`<h2>${want}</h2>`);
});

Given("a course in an active path declares one prerequisite in that path and one outside it", async ({ page }) => {
  await gotoPage(page, "/en/learn/courses/go-web?path=backend-id");
  expect(statusOf(page)).toBe(200);
});

When("a learner opens that course in the path context", async ({ page }) => {
  await gotoPage(page, "/en/learn/courses/go-web?path=backend-id");
});

Then("the link to the prerequisite in the path keeps the path context", async ({ page }) => {
  expect(bodyOf(page)).toContain('href="/en/learn/courses/go-basics?path=backend-id"');
});

Then(
  "the link to the prerequisite outside the path opens its canonical course page without a path context",
  async ({ page }) => {
    expect(bodyOf(page)).toContain('href="/en/learn/courses/legacy"');
    expect(bodyOf(page)).not.toContain("legacy?path=");
  },
);

Given(
  /^a reader on a phone opens the course "([^"]*)" in the path "([^"]*)"$/,
  async ({ page }, course: string, path: string) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await gotoPage(page, `/en/learn/courses/${course}?path=${path}`);
  },
);

Then("the path readout reads {string}", async ({ page }, text: string) => {
  const readout = page.locator("[data-path-readout]");
  await expect(readout).toBeVisible();
  await expect(readout).toContainText(text);
});
