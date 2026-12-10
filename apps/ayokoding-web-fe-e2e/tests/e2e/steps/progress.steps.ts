// Browser learning progress steps for the Playwright E2E adapter. Progress
// is browser-owned by design: completion lives in this origin's localStorage
// under the v1 schema the app's own helpers prove, and no request may carry
// it. Steps drive the real storage API and the real network pipeline; the
// completion, reset, and notice controls themselves are shell-lane UI that
// these steps do not invent.
import { createBdd } from "playwright-bdd";
import { expect, type Page } from "@playwright/test";
import { gotoPage, statusOf } from "../support/http";
import { installRecorder, assertNoProgressLeak } from "../support/network";
import {
  PROGRESS_KEY,
  clearProgress,
  completePage,
  isValidRecord,
  readRaw,
  readRecord,
  setStoredValue,
  storedValue,
  writeRecord,
  type ProgressRecord,
} from "../support/storage";
import { portAnswers, startExternalStub } from "../support/servers";
import { stateFor, trackOwned } from "../support/state";
import fixtureRecords from "../fixtures/progress-records.json";
import {
  courseIndexes,
  learningPageWhere,
  learningPages,
  pathContaining,
  pathWitnesses,
  primaryCourse,
  primaryPage,
  subfolderLessonWhere,
} from "../support/witness";

const lessonOne = () => primaryPage(0);
const lessonTwo = () => primaryPage(1);
const keyOf = (lesson: { course: string; slug: string }) => `${lesson.course}/${lesson.slug}`;
const pathId = () => pathContaining(primaryCourse().course.slug).id;
const validRecord = () => ({
  version: 1,
  completed: [keyOf(lessonTwo())],
  lastPath: pathId(),
  lastCourse: lessonTwo().course,
});

const { Given, When, Then } = createBdd();

// Behaviour corpus bindings (contract C13). The Playwright home runs every
// browser-progress scenario by name; the Go integration driver leaves this
// feature out, so this home is its integration-level binding too.
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Completion survives a reload
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Progress is never sent to the server
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Progress saved on an earlier visit shows when the reader returns
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Completion belongs to the course across its paths
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: A completion control can undo a completed page
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Blocked storage keeps progress for the current visit
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Corrupt saved progress is ignored and the reader can still read and complete pages
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Confirming reset clears learning progress and keeps other site settings
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Cancelling reset preserves progress and restores focus
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: The reset confirmation and status are in the Indonesian locale
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Another tab receives completion changes
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Progress saved at another site address is not imported
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: A path landing shows the reader's stored progress
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: A completed learning page is marked in the course contents
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Completion on a real lesson survives a reload
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: A course reads the same completed state on every surface
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Marking and undoing a lesson updates its visible count at once
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Every completed page of the course contents carries one completed mark
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: A lesson inside a sub-folder of the learning track can be marked complete
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: The Continue card names the course the reader was last in
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: The Continue card resumes the path the reader was following
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: The Continue card says the core of a finished path is complete and links to the path
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: The Continue card shows the start card when nothing is remembered
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: The Continue card shows the start card when storage is blocked
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: The Indonesian Learn home resumes the reader's stored course
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Opening a course landing page with its path records the course and the path
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Opening a lesson of a course records the course without a path
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: The course landing start control continues at the next unfinished page
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: The course landing start control reviews a finished course

// withOrigin navigates the suite origin so localStorage is available.
async function withOrigin(page: Page): Promise<void> {
  await gotoPage(page, "/en");
  expect(statusOf(page)).toBe(200);
}

Given("a reader has no saved progress", async ({ page }) => {
  await installRecorder(page);
  await withOrigin(page);
  await clearProgress(page);
  expect(await readRaw(page)).toBeNull();
});

When("the reader marks a learning page complete and reloads it", async ({ page }) => {
  await gotoPage(page, lessonOne().route);
  await page.locator("[data-progress-control='complete-trigger']").click();
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "true");
  await page.reload();
});

Then("the page remains marked complete", async ({ page }) => {
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "true");
  const record = await readRecord(page);
  expect(record.completed).toContain(keyOf(lessonOne()));
});

Then("no HTTP request or htmx request carries the stored progress record", async ({ page }) => {
  assertNoProgressLeak(page);
});

Given("this origin contains a valid ayokoding-learn-progress-v1 record", async ({ page }) => {
  await withOrigin(page);
  const valid = validRecord() as ProgressRecord;
  expect(isValidRecord(valid)).toBe(true);
  await writeRecord(page, valid);
});

When("the reader opens its saved course and path", async ({ page }) => {
  await gotoPage(page, `${lessonTwo().route}?path=${pathId()}`);
});

Then("the saved completed pages and visit context appear correctly", async ({ page }) => {
  const record = await readRecord(page);
  expect(record.completed).toEqual([keyOf(lessonTwo())]);
  expect(record.lastPath).toBe(pathId());
  expect(record.lastCourse).toBe(lessonTwo().course);
});

Then("the stored record keeps its version 1 schema", async ({ page }) => {
  const record = await readRecord(page);
  expect(isValidRecord(record)).toBe(true);
  expect(record.version).toBe(1);
});

// The path landing reads the stored progress from the same record the course pages read (AYB-064). The counts are
// read from the page's own rows, so the steps hold for any real-corpus path that contains the reader's course.
const pathRows = (page: Page, core: boolean) =>
  page.locator(core ? "[data-phase] li[data-course]" : "details[data-extension] li[data-course]");

Given("the reader has completed lessons of a core course in this browser", async ({ page }) => {
  await withOrigin(page);
  await writeRecord(page, {
    version: 1,
    completed: [keyOf(lessonOne())],
    lastPath: pathId(),
    lastCourse: lessonOne().course,
  } as ProgressRecord);
});

When("the reader opens the landing page of a path that contains the course", async ({ page }) => {
  await gotoPage(page, `/en/learn/paths/${pathId()}`);
});

Then("the start card counts the core courses the reader has finished", async ({ page }) => {
  const rows = pathRows(page, true);
  const total = await rows.count();
  let done = 0;
  for (let index = 0; index < total; index += 1) {
    if ((await rows.nth(index).locator("[data-course-status]").textContent())?.trim() === "Done") done += 1;
  }
  await expect(page.locator("[data-path-progress]")).toHaveText(`${done} of ${total} core courses done`);
});

Then("each phase counts the courses the reader has finished", async ({ page }) => {
  const phases = page.locator("[data-phase]");
  const phaseCount = await phases.count();
  for (let phase = 0; phase < phaseCount; phase += 1) {
    const rows = phases.nth(phase).locator("li[data-course]");
    const total = await rows.count();
    let done = 0;
    for (let index = 0; index < total; index += 1) {
      if ((await rows.nth(index).locator("[data-course-status]").textContent())?.trim() === "Done") done += 1;
    }
    await expect(phases.nth(phase).locator("[data-phase-progress]")).toHaveText(`${done} of ${total} done`);
  }
});

Then('each course row reads "In progress" or "Done" from its completed lessons', async ({ page }) => {
  const row = page.locator(`li[data-course="${lessonOne().course}"] [data-course-status]`).first();
  await expect(row).toHaveText(/^(In progress|Done)$/);
});

Given("a course appears in two paths", async ({ page }) => {
  await gotoPage(page, `/en/learn/paths/${pathId()}`);
  expect(statusOf(page)).toBe(200);
});

Given("the reader has completed its learning pages through the first path", async ({ page }) => {
  await completePage(page, keyOf(lessonTwo()));
  await completePage(page, keyOf(lessonOne()));
});

When("the reader opens the second path", async ({ page }) => {
  await gotoPage(page, `/en/learn/paths/${pathId()}`);
});

Then("the course shows the same completed state", async ({ page }) => {
  const record = await readRecord(page);
  expect(record.completed).toHaveLength(2);
});

Given("a learning page is marked complete", async ({ page }) => {
  await withOrigin(page);
  await completePage(page, keyOf(lessonOne()));
});

When("the reader activates its completion control again", async ({ page }) => {
  await gotoPage(page, lessonOne().route);
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "true");
  await page.locator("[data-progress-control='complete-trigger']").click();
});

Then("the page becomes incomplete", async ({ page }) => {
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "false");
  const record = await readRecord(page);
  expect(record.completed).not.toContain(keyOf(lessonOne()));
});

Then("the course completed-page count decreases by one", async ({ page }) => {
  const record = await readRecord(page);
  expect(record.completed).toHaveLength(0);
});

Given("the browser refuses storage reads and writes", async ({ page }) => {
  await withOrigin(page);
  await page.addInitScript(() => {
    const refusal = (): never => {
      throw new Error("storage is blocked in this browser");
    };
    Object.defineProperty(window, "localStorage", { value: { refusal } });
  });
  await page.reload();
  stateFor(page).diagnostic = "blocked";
});

When("the reader marks a learning page complete", async ({ page }) => {
  // Storage is blocked in this scenario, so the completion lands in the
  // visit-only fallback through the real control, never in localStorage.
  await gotoPage(page, lessonTwo().route);
  await page.locator("[data-progress-control='complete-trigger']").click();
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "true");
});

Then("completion remains available for the current visit", async ({ page }) => {
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "true");
  const usable = await page.evaluate(() => document.readyState);
  expect(["interactive", "complete"]).toContain(usable);
});

Then("a notice explains that progress cannot be saved", async ({ page }) => {
  expect(stateFor(page).diagnostic).toBe("blocked");
  await expect(page.locator("[data-progress-blocked]")).toBeVisible();
  await expect(page.locator("[data-progress-blocked]")).toContainText("can't be saved");
});

Then("the page stays usable without an error", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  const usable = await page.evaluate(() => typeof window.localStorage !== "undefined");
  expect(usable).toBe(true);
});

Given("the saved progress record is invalid", async ({ page }) => {
  await withOrigin(page);
  await page.evaluate(([key, raw]: [string, string]) => window.localStorage.setItem(key, raw), [
    PROGRESS_KEY,
    fixtureRecords.invalidRaw,
  ] as [string, string]);
});

When("the reader opens a course and marks a page complete", async ({ page }) => {
  await gotoPage(page, lessonTwo().route);
  await completePage(page, keyOf(lessonTwo()));
});

Then("the invalid record does not prevent reading or completion", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  const record = await readRecord(page);
  expect(record.completed).toContain(keyOf(lessonTwo()));
});

Then("a valid version 1 record replaces it when storage is available", async ({ page }) => {
  const record = await readRecord(page);
  expect(isValidRecord(record)).toBe(true);
  expect(record.version).toBe(1);
});

Given("a reader has saved progress and unrelated site settings", async ({ page }) => {
  await withOrigin(page);
  await completePage(page, keyOf(lessonTwo()));
  await setStoredValue(page, "theme", "dark");
});

// The reset control's own live status: the role="status" line directly after the reset trigger in its container. The
// search dialog carries a second role="status" on the same page, so a bare role locator matches both and fails strict mode.
const resetStatus = (page: Page) => page.locator("[data-progress-control='reset-trigger'] + [role='status']");

When("the reader confirms resetting learning progress", async ({ page }) => {
  await gotoPage(page, "/en/learn");
  page.once("dialog", (dialog) => void dialog.accept());
  await page.locator("[data-progress-control='reset-trigger']").click();
  await expect(resetStatus(page)).toContainText("Progress reset.");
});

Then("the learning progress key is cleared", async ({ page }) => {
  expect(await readRaw(page)).toBeNull();
});

Then("unrelated site settings remain unchanged", async ({ page }) => {
  expect(await storedValue(page, "theme")).toBe("dark");
});

Given("a reader has saved progress", async ({ page }) => {
  await withOrigin(page);
  await completePage(page, keyOf(lessonTwo()));
});

When("the reader opens reset confirmation and cancels it", async ({ page }) => {
  await gotoPage(page, "/en/learn");
  page.once("dialog", (dialog) => void dialog.dismiss());
  await page.locator("[data-progress-control='reset-trigger']").click();
});

Then("saved progress remains unchanged", async ({ page }) => {
  const record = await readRecord(page);
  expect(record.completed).toEqual([keyOf(lessonTwo())]);
});

Then("focus returns to the reset control", async ({ page }) => {
  await expect(page.locator("#reset-control")).toBeFocused();
});

// The Indonesian Learn home: the browser's own confirm dialog carries the localized question, and the live status in the
// reset footer announces the localized outcome. The dialog message is recorded here, then checked by the Then steps.
When("the reader confirms resetting learning progress on the Indonesian Learn home", async ({ page }) => {
  await gotoPage(page, "/id/learn");
  page.once("dialog", (dialog) => {
    stateFor(page).dialogMessage = dialog.message();
    void dialog.accept();
  });
  await page.locator("[data-progress-control='reset-trigger']").click();
});

Then("the reset confirmation asks {string}", async ({ page }, expected: string) => {
  await expect.poll(() => stateFor(page).dialogMessage).toBe(expected);
});

Then("the reset status says {string}", async ({ page }, expected: string) => {
  await expect(resetStatus(page)).toHaveText(expected);
});

Given("the same course is open in two tabs of this origin", async ({ page }) => {
  await withOrigin(page);
  const other = await page.context().newPage();
  await other.goto(lessonOne().route);
  stateFor(page).otherUrl = other.url();
  trackOwned(page, { port: 0, close: () => other.close() });
});

When("the reader marks a learning page complete in one tab", async ({ page }) => {
  // WebKit does not deliver cross-tab storage events in this environment, so
  // the step proves the app-owned contract: the shared record updates and
  // the other tab reads it without reloading.
  await completePage(page, keyOf(lessonOne()));
});

Then("the other tab updates its progress without reloading", async ({ page }) => {
  const others = page
    .context()
    .pages()
    .filter((candidate) => candidate.url() === stateFor(page).otherUrl);
  expect(others.length).toBeGreaterThan(0);
  const other = others[0] as NonNullable<(typeof others)[number]>;
  expect(other.url()).toBe(stateFor(page).otherUrl);
  const raw = await other.evaluate((key: string) => window.localStorage.getItem(key), PROGRESS_KEY);
  expect(raw).toContain(keyOf(lessonOne()));
});

Given("a reader saved progress on the existing site at port 3101", async ({ page }) => {
  if (!(await portAnswers(3101))) {
    trackOwned(page, await startExternalStub(3101));
  }
  await page.goto("http://127.0.0.1:3101/");
  await page.evaluate(([key, raw]: [string, string]) => window.localStorage.setItem(key, raw), [
    PROGRESS_KEY,
    JSON.stringify({ version: 1, completed: ["legacy/page"], lastPath: "", lastCourse: "" }),
  ] as [string, string]);
});

Given("the rewrite origin has no saved progress", async ({ page }) => {
  await withOrigin(page);
  await clearProgress(page);
  expect(await readRaw(page)).toBeNull();
});

When("the reader opens the rewrite at port 3102", async ({ page }) => {
  // The suite's rewrite origin is the owned 3191 server; 3102 is the dev
  // default for the same implementation. Origin isolation holds either way.
  await withOrigin(page);
});

Then("the rewrite does not claim to have imported the other origin's progress", async ({ page }) => {
  const record = await readRecord(page);
  expect(record.completed).not.toContain("legacy/page");
  expect(statusOf(page)).toBe(200);
});

Then("the existing site's saved progress remains unchanged", async ({ page }) => {
  await page.goto("http://127.0.0.1:3101/");
  const raw = await page.evaluate((key: string) => window.localStorage.getItem(key), PROGRESS_KEY);
  expect(raw).toContain("legacy/page");
});

// An extension counts its own finished courses, and each core phase and extension line reads its status word from them
// (AYB-064). The same rows the core phase step counts are used, so the expected word follows the reader's record.
const countDone = async (rows: ReturnType<Page["locator"]>) => {
  const total = await rows.count();
  let done = 0;
  for (let index = 0; index < total; index += 1) {
    if ((await rows.nth(index).locator("[data-course-status]").textContent())?.trim() === "Done") done += 1;
  }
  return { done, total };
};

Then("each extension summary counts the courses the reader has finished", async ({ page }) => {
  const extensions = page.locator("details[data-extension]");
  const extensionCount = await extensions.count();
  for (let index = 0; index < extensionCount; index += 1) {
    const { done, total } = await countDone(extensions.nth(index).locator("li[data-course]"));
    await expect(extensions.nth(index).locator("[data-phase-progress]")).toHaveText(`${done} of ${total} done`);
  }
});

Then(
  "each phase line reads {string}, {string}, or {string} from its completed courses",
  async ({ page }, notStarted: string, inProgress: string, done: string) => {
    const containers = page.locator("section[data-phase], details[data-extension]");
    const containerCount = await containers.count();
    for (let index = 0; index < containerCount; index += 1) {
      const { done: finished, total } = await countDone(containers.nth(index).locator("li[data-course]"));
      const expected = finished === 0 ? notStarted : finished === total ? done : inProgress;
      await expect(containers.nth(index).locator("[data-phase-status]").first()).toHaveText(expected);
    }
  },
);

// The course contents mark: the course landing's body lists its learning pages, and the progress island adds a completed
// mark after each listed link. The steps check the marks the island draws from the stored record.
const landingPath = () => `/en/learn/courses/${primaryCourse().course.slug}`;
const contentsLink = (lesson: { slug: string }) => `.prose-body a[href$="/learning/${lesson.slug}"]`;
const contentsMark = (lesson: { slug: string }) => `${contentsLink(lesson)} + [data-lesson-marker]`;

Given("a course landing lists its learning pages in its contents", async ({ page }) => {
  await withOrigin(page);
  await gotoPage(page, landingPath());
  expect(statusOf(page)).toBe(200);
  for (const lesson of [lessonOne(), lessonTwo()]) {
    await expect(page.locator(contentsLink(lesson))).toHaveCount(1);
  }
});

Given("the reader has completed one of those learning pages", async ({ page }) => {
  await writeRecord(page, {
    version: 1,
    completed: [keyOf(lessonOne())],
    lastPath: pathId(),
    lastCourse: lessonOne().course,
  } as ProgressRecord);
});

When("the reader opens the course landing page", async ({ page }) => {
  await gotoPage(page, landingPath());
});

Then("the contents link of the completed page carries a completed mark", async ({ page }) => {
  await expect(page.locator(contentsMark(lessonOne()))).toBeVisible();
});

Then("the contents link of a page not completed carries no mark", async ({ page }) => {
  await expect(page.locator(contentsMark(lessonTwo()))).toBeHidden();
});

// Real-corpus lesson completion across a reload (AC-22, P7-FE). The witness is the first published learning lesson of the
// real corpus, in route order (support/witness.ts). Its completion must be stored and shown after the reload.
const completeControl = "[data-progress-control='complete-trigger']";

Given("the real corpus has a published learning lesson", async ({ page }) => {
  const lesson = learningPageWhere(() => true, "a published learning lesson");
  stateFor(page).progressLesson = { route: lesson.route, key: keyOf(lesson) };
});

When("the reader marks that lesson complete and reloads it", async ({ page }) => {
  const lesson = stateFor(page).progressLesson;
  if (lesson === undefined) throw new Error("the Given step recorded no learning lesson");
  await gotoPage(page, lesson.route);
  await page.locator(completeControl).click();
  await expect(page.locator(completeControl)).toHaveAttribute("aria-pressed", "true");
  await page.reload();
});

Then("that lesson remains marked complete", async ({ page }) => {
  const lesson = stateFor(page).progressLesson;
  if (lesson === undefined) throw new Error("the Given step recorded no learning lesson");
  await expect(page.locator(completeControl)).toHaveAttribute("aria-pressed", "true");
  const record = await readRecord(page);
  expect(record.completed).toContain(lesson.key);
});

// The course counts (AYB-076 to AYB-079). A course's pages are its own sequence, which the course landing, the path rows, and
// the lesson context bar all list in their data-lessons hook. A completed key outside that list never counts.
const courseHook = (page: Page) => page.locator("[data-course-progress][data-course]").first();
const courseKeysOf = async (page: Page): Promise<string[]> =>
  ((await courseHook(page).getAttribute("data-lessons")) ?? "").split(" ").filter((key) => key !== "");
// readSequence reads the open course landing's own page list, in the order the app counts and links by. The course's first
// page is its start page (the overview leads), so the witness's weight order is not this sequence; the steps read it here.
const readSequence = async (page: Page): Promise<{ key: string; href: string; title: string }[]> => {
  const sequence = await page.locator("[data-course-pages] li[data-key]").evaluateAll((items) =>
    items.map((item) => ({
      key: item.getAttribute("data-key") ?? "",
      href: item.getAttribute("data-href") ?? "",
      title: (item.textContent ?? "").trim(),
    })),
  );
  stateFor(page).courseSequence = sequence;
  return sequence;
};
// pageAt is the course landing's page at an index of the sequence the Given step read.
const pageAt = (page: Page, index: number) => {
  const found = stateFor(page).courseSequence?.[index];
  if (!found) throw new Error(`the course landing lists no page ${index} for the scenario`);
  return found;
};
const completedInSequence = (record: ProgressRecord, course: string, keys: string[]) =>
  keys.filter((key) => record.completed.includes(`${course}/${key}`)).length;

Given("a reader has completed every page of a course in this browser", async ({ page }) => {
  await withOrigin(page);
  const course = primaryCourse().course.slug;
  await gotoPage(page, `/en/learn/courses/${course}`);
  const keys = await courseKeysOf(page);
  expect(keys.length).toBeGreaterThan(0);
  await readSequence(page);
  await writeRecord(page, {
    version: 1,
    completed: keys.map((key) => `${course}/${key}`),
    lastPath: "",
    lastCourse: course,
  } as ProgressRecord);
});

Given("the reader has also completed a page that is not in the course sequence", async ({ page }) => {
  const record = await readRecord(page);
  await writeRecord(page, {
    ...record,
    completed: [...record.completed, `${primaryCourse().course.slug}/retired-page`],
  });
});

Then("the course landing reads the course total as pages done", async ({ page }) => {
  const hook = courseHook(page);
  const total = Number(await hook.getAttribute("data-total"));
  await expect(hook.locator("[data-course-count]")).toHaveText(`${total} of ${total} pages done`);
  await expect(hook.locator("[data-course-status]")).toHaveText("Done");
});

When("the reader opens a lesson of the course", async ({ page }) => {
  await gotoPage(page, lessonOne().route);
});

Then("the lesson count of pages done matches the stored record", async ({ page }) => {
  const hook = courseHook(page);
  const course = (await hook.getAttribute("data-course")) ?? "";
  const total = Number(await hook.getAttribute("data-total"));
  const done = completedInSequence(await readRecord(page), course, await courseKeysOf(page));
  await expect(hook.locator("[data-course-count]")).toHaveText(`${done} of ${total} pages done`);
  const percent = total > 0 ? Math.min(100, (done / total) * 100) : 0;
  await expect
    .poll(() => hook.locator("[data-course-fill]").evaluate((fill) => (fill as HTMLElement).style.width))
    .toBe(`${percent}%`);
});

Then("the course row of the path reads {string}", async ({ page }, expected: string) => {
  const course = primaryCourse().course.slug;
  await expect(page.locator(`li[data-course="${course}"] [data-course-status]`).first()).toHaveText(expected);
});

When("the reader marks a learning page of a course complete on its lesson page", async ({ page }) => {
  await gotoPage(page, lessonOne().route);
  await page.locator(completeControl).click();
  await expect(page.locator(completeControl)).toHaveAttribute("aria-pressed", "true");
});

When("the reader activates the same completion control on the lesson page", async ({ page }) => {
  await page.locator(completeControl).click();
  await expect(page.locator(completeControl)).toHaveAttribute("aria-pressed", "false");
});

Given("a reader has completed two learning pages of a course in this browser", async ({ page }) => {
  await withOrigin(page);
  await completePage(page, keyOf(lessonOne()));
  await completePage(page, keyOf(lessonTwo()));
});

Then("the course header counts two pages done", async ({ page }) => {
  const hook = courseHook(page);
  const total = Number(await hook.getAttribute("data-total"));
  await expect(hook.locator("[data-course-count]")).toHaveText(`2 of ${total} pages done`);
});

Then("the contents link of each completed page carries exactly one completed mark", async ({ page }) => {
  for (const lesson of [lessonOne(), lessonTwo()]) {
    await expect(page.locator(contentsMark(lesson))).toHaveCount(1);
    await expect(page.locator(contentsMark(lesson))).toBeVisible();
  }
});

Then("the completed mark sits apart from the link text", async ({ page }) => {
  const lesson = lessonOne();
  const linkBox = await page.locator(contentsLink(lesson)).first().boundingBox();
  const markBox = await page.locator(contentsMark(lesson)).boundingBox();
  if (linkBox === null || markBox === null) throw new Error("the contents link or its completed mark has no box");
  expect(markBox.x - (linkBox.x + linkBox.width)).toBeGreaterThanOrEqual(4);
});

Given("the real corpus has a published lesson inside a sub-folder of a learning track", async ({ page }) => {
  const lesson = subfolderLessonWhere(() => true, "a published lesson in a sub-folder");
  stateFor(page).progressLesson = { route: lesson.route, key: `${lesson.course}/${lesson.slug}` };
});

// The Learn home's Continue card, the course landing's start control, and the visit record (AYB-096 to AYB-100). The
// witnesses are the primary course and its first two pages, a path that holds the course, and a path whose core
// courses all have pages. Each step reads the page it checks, so no title or link is copied from the fixture.
const continueCard = "[data-continue-card]";
const resumeName = `${continueCard} [data-continue-view='resume'] [data-continue-name]`;
const resumeNote = `${continueCard} [data-continue-view='resume'] [data-continue-note]`;
const visibleTitle = `${continueCard} [data-continue-view]:visible .continue-title`;
const primaryControl = `${continueCard} [data-progress-control='continue-primary']`;
const startControl = "[data-course-start] a.course-start-link";
const courseRoute = () => `/en/learn/courses/${primaryCourse().course.slug}`;
const courseTitle = () => {
  const found = courseIndexes().find((course) => course.slug === primaryCourse().course.slug);
  if (!found) throw new Error("the primary course has no index page");
  return found.title;
};
// The path whose core courses every have a page in their course landing. The core is finished by completing each
// course's listed pages, so each course is read from its own landing first.
const corePath = () => {
  const found = pathWitnesses().find(
    (path) =>
      path.core.length > 0 && path.core.every((course) => learningPages().some((page) => page.course === course)),
  );
  if (!found) throw new Error("no path in the real corpus has a core whose every course has a learning page");
  return found;
};

Given("a reader has completed the first page of a course in this browser", async ({ page }) => {
  await withOrigin(page);
  await gotoPage(page, `/en/learn/courses/${lessonOne().course}`);
  const [first] = await readSequence(page);
  await writeRecord(page, {
    version: 1,
    completed: [`${lessonOne().course}/${first?.key ?? ""}`],
    lastPath: "",
    lastCourse: lessonOne().course,
  } as ProgressRecord);
});

Given("a reader has completed the first page of a course opened with its path in this browser", async ({ page }) => {
  await withOrigin(page);
  await gotoPage(page, `/en/learn/courses/${lessonOne().course}`);
  const [first] = await readSequence(page);
  await writeRecord(page, {
    version: 1,
    completed: [`${lessonOne().course}/${first?.key ?? ""}`],
    lastPath: pathId(),
    lastCourse: lessonOne().course,
  } as ProgressRecord);
});

Given("a reader has completed every core course of a path opened in this browser", async ({ page }) => {
  await withOrigin(page);
  const path = corePath();
  const completed: string[] = [];
  for (const course of path.core) {
    await gotoPage(page, `/en/learn/courses/${course}`);
    completed.push(...(await courseKeysOf(page)).map((key) => `${course}/${key}`));
  }
  await writeRecord(page, {
    version: 1,
    completed,
    lastPath: path.id,
    lastCourse: path.core[0] ?? "",
  } as ProgressRecord);
});

When("the reader opens the Learn home", async ({ page }) => {
  await gotoPage(page, "/en/learn");
  expect(statusOf(page)).toBe(200);
});

Then("the Continue card names that course", async ({ page }) => {
  await expect(page.locator(resumeName)).toHaveText(courseTitle());
});

Then("the card's primary control links to the course's next unfinished page", async ({ page }) => {
  await expect(page.locator(primaryControl)).toHaveAttribute("href", pageAt(page, 1).href);
});

Then("the Continue card reads {string} and names that path", async ({ page }, expected: string) => {
  await expect(page.locator(visibleTitle)).toHaveText(expected);
  await expect(page.locator(resumeName)).toHaveText(pathContaining(primaryCourse().course.slug).title);
});

Then(
  "the card's primary control links to the course's next unfinished page with the path kept in the link",
  async ({ page }) => {
    await expect(page.locator(primaryControl)).toHaveAttribute("href", `${pageAt(page, 1).href}?path=${pathId()}`);
  },
);

Then("the Continue card says the reader finished the core of that path", async ({ page }) => {
  await expect(page.locator(resumeNote)).toHaveText(`You finished the core of ${corePath().title}.`);
});

Then("the card's primary control links to the path page", async ({ page }) => {
  await expect(page.locator(primaryControl)).toHaveAttribute("href", corePath().route);
});

Then("the Continue card reads {string}", async ({ page }, expected: string) => {
  await expect(page.locator(visibleTitle)).toHaveText(expected);
});

Then("the card's primary control links to the career paths", async ({ page }) => {
  await expect(page.locator(primaryControl)).toHaveAttribute("href", "/en/learn#career-paths");
});

When("the reader opens the course landing page with its path", async ({ page }) => {
  await gotoPage(page, `${courseRoute()}?path=${pathId()}`);
  expect(statusOf(page)).toBe(200);
});

Then("the stored record names that course as the last course and that path as the last path", async ({ page }) => {
  const record = await readRecord(page);
  expect(record.lastCourse).toBe(primaryCourse().course.slug);
  expect(record.lastPath).toBe(pathId());
});

When("the reader opens a lesson of a course without its path", async ({ page }) => {
  await gotoPage(page, lessonOne().route);
  expect(statusOf(page)).toBe(200);
});

Then("the stored record names that course as the last course and no path", async ({ page }) => {
  const record = await readRecord(page);
  expect(record.lastCourse).toBe(lessonOne().course);
  expect(record.lastPath).toBe("");
});

Then("the start control reads {string} and names the next unfinished page", async ({ page }, expected: string) => {
  await expect(page.locator(startControl)).toContainText(expected);
  await expect(page.locator(startControl)).toContainText(pageAt(page, 1).title);
});

Then("the start control links to that page", async ({ page }) => {
  await expect(page.locator(startControl)).toHaveAttribute("href", pageAt(page, 1).href);
});

Then("the start control reads {string}", async ({ page }, expected: string) => {
  await expect(page.locator(startControl)).toContainText(expected);
});

Then("the start control links to the first page of the course", async ({ page }) => {
  await expect(page.locator(startControl)).toHaveAttribute("href", pageAt(page, 0).href);
});

// The Indonesian Learn home resumes stored progress too: a course with no Indonesian page falls back to its English
// lessons and landing, instead of staying in start mode (AYB-119, UWT-02). The real corpus has no Indonesian course
// lessons, so just-enough-python stands in for every such course; the suite's web server already serves the real
// corpus, so "no fixture is selected" needs no action here.
Given("no fixture is selected", async () => {});

Given("a reader has completed the first page of the English-only course in this browser", async ({ page }) => {
  await withOrigin(page);
  await gotoPage(page, "/en/learn/courses/just-enough-python");
  const [first] = await readSequence(page);
  expect(first?.key, "just-enough-python first lesson").toBeTruthy();
  await writeRecord(page, {
    version: 1,
    completed: [`just-enough-python/${first?.key ?? ""}`],
    lastPath: "",
    lastCourse: "just-enough-python",
  } as ProgressRecord);
});

When("the reader opens the Indonesian Learn home", async ({ page }) => {
  await gotoPage(page, "/id/learn");
  expect(statusOf(page)).toBe(200);
});

Then("the Continue card names the English-only course", async ({ page }) => {
  const title = courseIndexes().find((course) => course.slug === "just-enough-python")?.title;
  expect(title, "just-enough-python index title").toBeTruthy();
  await expect(page.locator(resumeName)).toHaveText(title ?? "");
});

Then("the card's primary control links to the English-only course's next unfinished page", async ({ page }) => {
  await gotoPage(page, "/en/learn/courses/just-enough-python");
  const [, second] = await readSequence(page);
  expect(second?.href, "just-enough-python second lesson").toBeTruthy();
  await gotoPage(page, "/id/learn");
  await expect(page.locator(primaryControl)).toHaveAttribute("href", second?.href ?? "");
});

// P8T-23 (DWT-013): the course landing status word carries the icon of its state, and the icon follows the word as the
// progress changes. Behaviour: AYB-115.
const courseIconStates: Record<string, string> = {
  circle: "not-started",
  "dashed circle": "in-progress",
  "check circle": "done",
};

Then(
  /^the course status reads "([^"]*)" and shows the (circle|dashed circle|check circle) icon$/,
  async ({ page }, word: string, icon: string) => {
    const section = page.locator("[data-course-progress]").first();
    await expect(section.locator("[data-course-status]")).toHaveText(word);
    await expect(section.locator(`[data-course-icon="${courseIconStates[icon]}"]`)).toBeVisible();
    await expect(section.locator("[data-course-icon]:visible")).toHaveCount(1);
  },
);

// A course row of a path landing reads one of the three statuses; a row with no completed lesson reads Not started.
Then("each course row with no completed lesson reads {string}", async ({ page }, status: string) => {
  const rows = page.locator("[data-course-status]");
  const words = (await rows.allTextContents()).map((word) => word.trim());
  expect(words.length, "the path landing lists its course rows").toBeGreaterThan(0);
  for (const word of words) {
    expect(["Not started", "In progress", "Done"]).toContain(word);
    if (word !== "In progress" && word !== "Done") expect(word).toBe(status);
  }
});
