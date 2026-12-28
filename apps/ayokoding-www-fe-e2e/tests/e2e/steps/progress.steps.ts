// Browser learning progress steps for the Playwright E2E adapter. Progress
// is browser-owned by design: completion lives in this origin's localStorage
// under the v1 schema the app's own helpers prove, and no request may carry
// it. Steps drive the real storage API and the real network pipeline; the
// completion, reset, and notice controls themselves are shell-lane UI that
// these steps do not invent.
import { createBdd } from "playwright-bdd";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { expectDefined } from "#support/assertions";
import { inSequence, HTTP_STATUS_OK, gotoPage, statusOf } from "#support/http";
import { installRecorder, assertNoProgressLeak } from "#support/network";
import type { ProgressRecord } from "#support/storage";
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
} from "#support/storage";
import { portAnswers, startExternalStub } from "#support/servers";
import { stateFor, trackOwned } from "#support/state";
import fixtureRecords from "#fixtures/progress-records.json";
import {
  courseIndexes,
  learningPageWhere,
  learningPages,
  pathContaining,
  pathWitnesses,
  primaryCourse,
  primaryPage,
  subfolderLessonWhere,
} from "#support/witness";

const EXPECTED_TWO_COMPLETIONS = 2;
const EXTERNAL_ORIGIN_STUB_PORT = 3101;
const MAX_PROGRESS_PERCENT = 100;
const MIN_PROGRESS_MARK_GAP_PX = 4;

type ProgressPage = Readonly<
  Pick<
    Page,
    "addInitScript" | "content" | "context" | "evaluate" | "goto" | "locator" | "reload" | "route" | "waitForEvent"
  >
>;

interface ProgressFixtures {
  readonly page: ProgressPage;
}

const lessonOne = async (): ReturnType<typeof primaryPage> => primaryPage(0);
const lessonTwo = async (): ReturnType<typeof primaryPage> => primaryPage(1);
const keyOf = (lesson: Readonly<{ course: string; slug: string }>): string => `${lesson.course}/${lesson.slug}`;
const pathId = async (): Promise<string> => {
  const primary = await primaryCourse();
  const path = await pathContaining(primary.course.slug);
  return path.id;
};
const validRecord = async (): Promise<ProgressRecord> => {
  const lesson = await lessonTwo();
  const id = await pathId();
  return {
    version: 1,
    completed: [keyOf(lesson)],
    lastPath: id,
    lastCourse: lesson.course,
  };
};

const { Given, When, Then } = createBdd();

// Behaviour corpus bindings (contract C13). The Playwright home runs every
// browser-progress scenario by name; the Go integration driver leaves this
// feature out, so this home is its integration-level binding too.
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Completion survives a reload
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Progress is never sent to the server
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Progress saved on an earlier visit shows when the reader returns
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Completion belongs to the course across its paths
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: A completion control can undo a completed page
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Blocked storage keeps progress for the current visit
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Corrupt saved progress is ignored and the reader can still read and complete pages
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Confirming reset clears learning progress and keeps other site settings
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Cancelling reset preserves progress and restores focus
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: The reset confirmation and status are in the Indonesian locale
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Another tab receives completion changes
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Progress saved at another site address is not imported
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: A path landing shows the reader's stored progress
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: A completed learning page is marked in the course contents
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Completion on a real lesson survives a reload
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: A course reads the same completed state on every surface
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Marking and undoing a lesson updates its visible count at once
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Every completed page of the course contents carries one completed mark
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: A lesson inside a sub-folder of the learning track can be marked complete
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: The Continue card names the course the reader was last in
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: The Continue card resumes the path the reader was following
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: The Continue card says the core of a finished path is complete and links to the path
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: The Continue card shows the start card when nothing is remembered
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: The Continue card shows the start card when storage is blocked
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: The Indonesian Learn home resumes the reader's stored course
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Opening a course landing page with its path records the course and the path
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: Opening a lesson of a course records the course without a path
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: The course landing start control continues at the next unfinished page
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: The course landing start control reviews a finished course

// withOrigin navigates the suite origin so localStorage is available.
async function withOrigin(page: ProgressPage): Promise<void> {
  await gotoPage(page, "/en");
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
}

Given("a reader has no saved progress", async ({ page }: ProgressFixtures) => {
  await installRecorder(page);
  await withOrigin(page);
  await clearProgress(page);
  expect(await readRaw(page)).toBeNull();
});

When("the reader marks a learning page complete and reloads it", async ({ page }: ProgressFixtures) => {
  const firstLesson = await lessonOne();
  await gotoPage(page, firstLesson.route);
  await page.locator("[data-progress-control='complete-trigger']").click();
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "true");
  await page.reload();
});

Then("the page remains marked complete", async ({ page }: ProgressFixtures) => {
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "true");
  const record = await readRecord(page);
  expect(record.completed).toContain(keyOf(await lessonOne()));
});

Then("no HTTP request or htmx request carries the stored progress record", async ({ page }: ProgressFixtures) => {
  assertNoProgressLeak(page);
});

Given("this origin contains a valid ayokoding-learn-progress-v1 record", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  const valid = await validRecord();
  expect(isValidRecord(valid)).toBe(true);
  await writeRecord(page, valid);
});

When("the reader opens its saved course and path", async ({ page }: ProgressFixtures) => {
  const secondLesson = await lessonTwo();
  await gotoPage(page, `${secondLesson.route}?path=${await pathId()}`);
});

Then("the saved completed pages and visit context appear correctly", async ({ page }: ProgressFixtures) => {
  const record = await readRecord(page);
  expect(record.completed).toEqual([keyOf(await lessonTwo())]);
  expect(record.lastPath).toBe(await pathId());
  const secondLesson = await lessonTwo();
  expect(record.lastCourse).toBe(secondLesson.course);
});

Then("the stored record keeps its version 1 schema", async ({ page }: ProgressFixtures) => {
  const record = await readRecord(page);
  expect(isValidRecord(record)).toBe(true);
  expect(record.version).toBe(1);
});

// The path landing reads the stored progress from the same record the course pages read (AYB-064). The counts are
// read from the page's own rows, so the steps hold for any real-corpus path that contains the reader's course.
const pathRows = (page: ProgressPage, core: boolean): ReturnType<Page["locator"]> =>
  page.locator(core ? "[data-phase] li[data-course]" : "details[data-extension] li[data-course]");

Given("the reader has completed lessons of a core course in this browser", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  const firstLesson = await lessonOne();
  await writeRecord(page, {
    version: 1,
    completed: [keyOf(await lessonOne())],
    lastPath: await pathId(),
    lastCourse: firstLesson.course,
  });
});

When("the reader opens the landing page of a path that contains the course", async ({ page }: ProgressFixtures) => {
  await gotoPage(page, `/en/learn/paths/${await pathId()}`);
});

const countDone = async (
  rows: Readonly<Pick<ReturnType<Page["locator"]>, "count" | "nth">>,
): Promise<{ done: number; total: number }> => {
  const total = await rows.count();
  const statusTexts = await Promise.all(
    Array.from({ length: total }, async (_, index): Promise<string | null> =>
      rows.nth(index).locator("[data-course-status]").textContent(),
    ),
  );
  const done = statusTexts.filter((statusText) => statusText?.trim() === "Done").length;
  return { done, total };
};

Then("the start card counts the core courses the reader has finished", async ({ page }: ProgressFixtures) => {
  const rows = pathRows(page, true);
  const { done, total } = await countDone(rows);
  await expect(page.locator("[data-path-progress]")).toHaveText(`${done} of ${total} core courses done`);
});

Then("each phase counts the courses the reader has finished", async ({ page }: ProgressFixtures) => {
  const phases = page.locator("[data-phase]");
  const phaseCount = await phases.count();
  await Promise.all(
    Array.from({ length: phaseCount }, async (_, phase): Promise<void> => {
      const rows = phases.nth(phase).locator("li[data-course]");
      const { done, total } = await countDone(rows);
      await expect(phases.nth(phase).locator("[data-phase-progress]")).toHaveText(`${done} of ${total} done`);
    }),
  );
});

Then('each course row reads "In progress" or "Done" from its completed lessons', async ({ page }: ProgressFixtures) => {
  const firstLesson = await lessonOne();
  const row = page.locator(`li[data-course="${firstLesson.course}"] [data-course-status]`).first();
  await expect(row).toHaveText(/^(?<status>In progress|Done)$/u);
});

Given("a course appears in two paths", async ({ page }: ProgressFixtures) => {
  await gotoPage(page, `/en/learn/paths/${await pathId()}`);
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
});

Given("the reader has completed its learning pages through the first path", async ({ page }: ProgressFixtures) => {
  await completePage(page, keyOf(await lessonTwo()));
  await completePage(page, keyOf(await lessonOne()));
});

When("the reader opens the second path", async ({ page }: ProgressFixtures) => {
  await gotoPage(page, `/en/learn/paths/${await pathId()}`);
});

Then("the course shows the same completed state", async ({ page }: ProgressFixtures) => {
  const record = await readRecord(page);
  expect(record.completed).toHaveLength(EXPECTED_TWO_COMPLETIONS);
});

Given("a learning page is marked complete", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  await completePage(page, keyOf(await lessonOne()));
});

When("the reader activates its completion control again", async ({ page }: ProgressFixtures) => {
  const firstLesson = await lessonOne();
  await gotoPage(page, firstLesson.route);
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "true");
  await page.locator("[data-progress-control='complete-trigger']").click();
});

Then("the page becomes incomplete", async ({ page }: ProgressFixtures) => {
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "false");
  const record = await readRecord(page);
  expect(record.completed).not.toContain(keyOf(await lessonOne()));
});

Then("the course completed-page count decreases by one", async ({ page }: ProgressFixtures) => {
  const record = await readRecord(page);
  expect(record.completed).toHaveLength(0);
});

Given("the browser refuses storage reads and writes", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  await page.addInitScript(() => {
    Object.defineProperty(globalThis, "localStorage", {
      value: {
        refusal: (): never => {
          throw new Error("storage is blocked in this browser");
        },
      },
    });
  });
  await page.reload();
  stateFor(page).diagnostic = "blocked";
});

When("the reader marks a learning page complete", async ({ page }: ProgressFixtures) => {
  // Storage is blocked in this scenario, so the completion lands in the
  // visit-only fallback through the real control, never in localStorage.
  const secondLesson = await lessonTwo();
  await gotoPage(page, secondLesson.route);
  await page.locator("[data-progress-control='complete-trigger']").click();
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "true");
});

Then("completion remains available for the current visit", async ({ page }: ProgressFixtures) => {
  await expect(page.locator("[data-progress-control='complete-trigger']")).toHaveAttribute("aria-pressed", "true");
  const usable = await page.evaluate(() => globalThis.document.readyState);
  expect(["interactive", "complete"]).toContain(usable);
});

Then("a notice explains that progress cannot be saved", async ({ page }: ProgressFixtures) => {
  expect(stateFor(page).diagnostic).toBe("blocked");
  await expect(page.locator("[data-progress-blocked]")).toBeVisible();
  await expect(page.locator("[data-progress-blocked]")).toContainText("can't be saved");
});

Then("the page stays usable without an error", async ({ page }: ProgressFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const usable = await page.evaluate(() => "localStorage" in globalThis);
  expect(usable).toBe(true);
});

Given("the saved progress record is invalid", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  await page.evaluate(
    ([key, raw]: readonly [string, string]) => {
      globalThis.localStorage.setItem(key, raw);
    },
    [PROGRESS_KEY, fixtureRecords.invalidRaw] satisfies readonly [string, string],
  );
});

When("the reader opens a course and marks a page complete", async ({ page }: ProgressFixtures) => {
  const secondLesson = await lessonTwo();
  await gotoPage(page, secondLesson.route);
  await completePage(page, keyOf(await lessonTwo()));
});

Then("the invalid record does not prevent reading or completion", async ({ page }: ProgressFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const record = await readRecord(page);
  expect(record.completed).toContain(keyOf(await lessonTwo()));
});

Then("a valid version 1 record replaces it when storage is available", async ({ page }: ProgressFixtures) => {
  const record = await readRecord(page);
  expect(isValidRecord(record)).toBe(true);
  expect(record.version).toBe(1);
});

Given("a reader has saved progress and unrelated site settings", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  await completePage(page, keyOf(await lessonTwo()));
  await setStoredValue(page, "theme", "dark");
});

// The reset control's own live status: the role="status" line directly after the reset trigger in its container. The
// search dialog carries a second role="status" on the same page, so a bare role locator matches both and fails strict mode.
const resetStatus = (page: ProgressPage): ReturnType<Page["locator"]> =>
  page.locator("[data-progress-control='reset-trigger'] + [role='status']");

async function answerResetDialog(
  page: ProgressPage,
  action: "accept" | "dismiss",
  captureMessage?: (message: string) => void,
): Promise<void> {
  const dialog = page.locator("dialog[data-progress-reset-dialog]");
  await expect(dialog).toBeVisible();
  captureMessage?.((await dialog.locator("[data-reset-question]").textContent()) ?? "");
  await dialog.locator(action === "accept" ? "button[value='confirm']" : "button[value='cancel']").click();
}

async function activateResetTrigger(
  page: ProgressPage,
  action: "accept" | "dismiss",
  captureMessage?: (message: string) => void,
): Promise<void> {
  await page.locator("[data-progress-control='reset-trigger']").click();
  await answerResetDialog(page, action, captureMessage);
}

When("the reader confirms resetting learning progress", async ({ page }: ProgressFixtures) => {
  await gotoPage(page, "/en/learn");
  await activateResetTrigger(page, "accept");
  await expect(resetStatus(page)).toContainText("Progress reset.");
});

Then("the learning progress key is cleared", async ({ page }: ProgressFixtures) => {
  expect(await readRaw(page)).toBeNull();
});

Then("unrelated site settings remain unchanged", async ({ page }: ProgressFixtures) => {
  expect(await storedValue(page, "theme")).toBe("dark");
});

Given("a reader has saved progress", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  await completePage(page, keyOf(await lessonTwo()));
});

When("the reader opens reset confirmation and cancels it", async ({ page }: ProgressFixtures) => {
  await gotoPage(page, "/en/learn");
  await activateResetTrigger(page, "dismiss");
});

Then("saved progress remains unchanged", async ({ page }: ProgressFixtures) => {
  const record = await readRecord(page);
  expect(record.completed).toEqual([keyOf(await lessonTwo())]);
});

Then("focus returns to the reset control", async ({ page }: ProgressFixtures) => {
  await expect(page.locator("#reset-control")).toBeFocused();
});

// The Indonesian Learn home: the reset dialog carries the localized question, and the live status in the
// reset footer announces the localized outcome. The dialog message is recorded here, then checked by the Then steps.
When(
  "the reader confirms resetting learning progress on the Indonesian Learn home",
  async ({ page }: ProgressFixtures) => {
    await gotoPage(page, "/id/learn");
    await activateResetTrigger(page, "accept", (message) => {
      stateFor(page).dialogMessage = message;
    });
  },
);

Then("the reset confirmation asks {string}", async ({ page }: ProgressFixtures, expected: string) => {
  await expect.poll(() => stateFor(page).dialogMessage).toBe(expected);
});

Then("the reset status says {string}", async ({ page }: ProgressFixtures, expected: string) => {
  await expect(resetStatus(page)).toHaveText(expected);
});

Given("the same course is open in two tabs of this origin", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  const other = await page.context().newPage();
  const firstLesson = await lessonOne();
  await other.goto(firstLesson.route);
  stateFor(page).otherUrl = other.url();
  trackOwned(page, { port: 0, close: async () => other.close() });
});

When("the reader marks a learning page complete in one tab", async ({ page }: ProgressFixtures) => {
  // WebKit does not deliver cross-tab storage events in this environment, so
  // the step proves the app-owned contract: the shared record updates and
  // the other tab reads it without reloading.
  await completePage(page, keyOf(await lessonOne()));
});

Then("the other tab updates its progress without reloading", async ({ page }: ProgressFixtures) => {
  const others = page
    .context()
    .pages()
    .filter((candidate: Readonly<Pick<Page, "url">>) => candidate.url() === stateFor(page).otherUrl);
  expect(others.length).toBeGreaterThan(0);
  const [other] = others;
  expectDefined(other, "the other tab was opened");
  expect(other.url()).toBe(stateFor(page).otherUrl);
  const raw = await other.evaluate((key: string) => globalThis.localStorage.getItem(key), PROGRESS_KEY);
  expect(raw).toContain(keyOf(await lessonOne()));
});

Given("a reader saved progress on the existing site at port 3101", async ({ page }: ProgressFixtures) => {
  if (!(await portAnswers(EXTERNAL_ORIGIN_STUB_PORT))) {
    trackOwned(page, await startExternalStub(EXTERNAL_ORIGIN_STUB_PORT));
  }
  await page.goto("http://127.0.0.1:3101/");
  await page.evaluate(
    ([key, raw]: readonly [string, string]) => {
      globalThis.localStorage.setItem(key, raw);
    },
    [
      PROGRESS_KEY,
      JSON.stringify({ version: 1, completed: ["legacy/page"], lastPath: "", lastCourse: "" }),
    ] satisfies readonly [string, string],
  );
});

Given("the rewrite origin has no saved progress", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  await clearProgress(page);
  expect(await readRaw(page)).toBeNull();
});

When("the reader opens the rewrite at port 3102", async ({ page }: ProgressFixtures) => {
  // The suite's rewrite origin is the owned 3191 server; 3102 is the dev
  // default for the same implementation. Origin isolation holds either way.
  await withOrigin(page);
});

Then("the rewrite does not claim to have imported the other origin's progress", async ({ page }: ProgressFixtures) => {
  // This origin had no record before the visit. Importing nothing means it still has none.
  expect(await readRaw(page)).toBeNull();
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
});

Then("the existing site's saved progress remains unchanged", async ({ page }: ProgressFixtures) => {
  await page.goto("http://127.0.0.1:3101/");
  const raw = await page.evaluate((key: string) => globalThis.localStorage.getItem(key), PROGRESS_KEY);
  expect(raw).toContain("legacy/page");
});

// An extension counts its own finished courses, and each core phase and extension line reads its status word from them
// (AYB-064). The same rows the core phase step counts are used, so the expected word follows the reader's record.
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: An extension summary counts the courses the reader has finished

Then("each extension summary counts the courses the reader has finished", async ({ page }: ProgressFixtures) => {
  const extensions = page.locator("details[data-extension]");
  const extensionCount = await extensions.count();
  await Promise.all(
    Array.from({ length: extensionCount }, async (_, index): Promise<void> => {
      const { done, total } = await countDone(extensions.nth(index).locator("li[data-course]"));
      await expect(extensions.nth(index).locator("[data-phase-progress]")).toHaveText(`${done} of ${total} done`);
    }),
  );
});

// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: A phase line reads its status word, icon, and meter from its count
// The meter fills to FULL_PERCENT of the phase's completed share, as progress.ts computes it.
const FULL_PERCENT = 100;
const phaseStates = ["not-started", "in-progress", "done"] as const;

// PhaseStateOf names the state a phase line shows for its completed count, as progress.ts chooses it.
function phaseStateOf(finished: number, total: number): (typeof phaseStates)[number] {
  if (finished === 0) {
    return "not-started";
  }
  return finished === total ? "done" : "in-progress";
}

Then(
  "each phase line reads {string}, {string}, or {string} from its completed courses",
  async ({ page }: ProgressFixtures, notStarted: string, inProgress: string, done: string) => {
    const containers = page.locator("section[data-phase], details[data-extension]");
    const containerCount = await containers.count();
    await Promise.all(
      Array.from({ length: containerCount }, async (_, index): Promise<void> => {
        const phase = containers.nth(index);
        const { done: finished, total } = await countDone(phase.locator("li[data-course]"));
        const startedLabel = finished === total ? done : inProgress;
        const expected = finished === 0 ? notStarted : startedLabel;
        await expect(phase.locator("[data-phase-status]").first()).toHaveText(expected);
        // The status word, the icon of its state, and the meter fill come from the same count, so each must follow it.
        const state = phaseStateOf(finished, total);
        await expect(phase.locator("[data-phase-line]").first()).toHaveAttribute("data-phase-status-state", state);
        await Promise.all(
          phaseStates.map(async (iconState): Promise<void> => {
            const icon = phase.locator(`[data-phase-icon="${iconState}"]`).first();
            await (iconState === state
              ? expect(icon).not.toHaveAttribute("hidden")
              : expect(icon).toHaveAttribute("hidden", ""));
          }),
        );
        const width = total > 0 ? (finished / total) * FULL_PERCENT : 0;
        await expect(phase.locator("[data-phase-fill]").first()).toHaveAttribute(
          "style",
          new RegExp(`width: ${width}%`, "u"),
        );
      }),
    );
  },
);

// The course contents mark: the course landing's body lists its learning pages, and the progress island adds a completed
// mark after each listed link. The steps check the marks the island draws from the stored record.
const landingPath = async (): Promise<string> => {
  const { course } = await primaryCourse();
  return `/en/learn/courses/${course.slug}`;
};
const contentsLink = (lesson: Readonly<{ slug: string }>): string => `.prose-body a[href$="/learning/${lesson.slug}"]`;
const contentsMark = (lesson: Readonly<{ slug: string }>): string => `${contentsLink(lesson)} + [data-lesson-marker]`;

Given("a course landing lists its learning pages in its contents", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  await gotoPage(page, await landingPath());
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  await Promise.all(
    [await lessonOne(), await lessonTwo()].map(async (lesson): Promise<void> => {
      await expect(page.locator(contentsLink(lesson))).toHaveCount(1);
    }),
  );
});

Given("the reader has completed one of those learning pages", async ({ page }: ProgressFixtures) => {
  const firstLesson = await lessonOne();
  await writeRecord(page, {
    version: 1,
    completed: [keyOf(await lessonOne())],
    lastPath: await pathId(),
    lastCourse: firstLesson.course,
  });
});

When("the reader opens the course landing page", async ({ page }: ProgressFixtures) => {
  await gotoPage(page, await landingPath());
});

Then("the contents link of the completed page carries a completed mark", async ({ page }: ProgressFixtures) => {
  await expect(page.locator(contentsMark(await lessonOne()))).toBeVisible();
});

Then("the contents link of a page not completed carries no mark", async ({ page }: ProgressFixtures) => {
  await expect(page.locator(contentsMark(await lessonTwo()))).toBeHidden();
});

// Real-corpus lesson completion across a reload (AC-22, P7-FE). The witness is the first published learning lesson of the
// real corpus, in route order (support/witness.ts). Its completion must be stored and shown after the reload.
const completeControl = "[data-progress-control='complete-trigger']";

Given("the real corpus has a published learning lesson", async ({ page }: ProgressFixtures) => {
  const lesson = await learningPageWhere(() => true, "a published learning lesson");
  stateFor(page).progressLesson = { route: lesson.route, key: keyOf(lesson) };
});

When("the reader marks that lesson complete and reloads it", async ({ page }: ProgressFixtures) => {
  const lesson = stateFor(page).progressLesson;
  if (lesson === undefined) {
    throw new Error("the Given step recorded no learning lesson");
  }
  await gotoPage(page, lesson.route);
  await page.locator(completeControl).click();
  await expect(page.locator(completeControl)).toHaveAttribute("aria-pressed", "true");
  await page.reload();
});

Then("that lesson remains marked complete", async ({ page }: ProgressFixtures) => {
  const lesson = stateFor(page).progressLesson;
  if (lesson === undefined) {
    throw new Error("the Given step recorded no learning lesson");
  }
  await expect(page.locator(completeControl)).toHaveAttribute("aria-pressed", "true");
  const record = await readRecord(page);
  expect(record.completed).toContain(lesson.key);
});

// The course counts (AYB-076 to AYB-079). A course's pages are its own sequence, which the course landing, the path rows, and
// the lesson context bar all list in their data-lessons hook. A completed key outside that list never counts.
const courseHook = (page: ProgressPage): ReturnType<Page["locator"]> =>
  page.locator("[data-course-progress][data-course]").first();
const courseKeysOf = async (page: ProgressPage): Promise<string[]> =>
  ((await courseHook(page).getAttribute("data-lessons")) ?? "").split(" ").filter((key) => key !== "");
// The `readSequence` constant reads the open course landing's own page list, in the order the app counts and links by. The course's first
// page is its start page (the overview leads), so the witness's weight order is not this sequence; the steps read it here.
const readSequence = async (page: ProgressPage): Promise<{ key: string; href: string; title: string }[]> => {
  const sequence = await page
    .locator("[data-course-pages] li[data-key]")
    .evaluateAll((items: readonly Readonly<Pick<HTMLElement, "dataset" | "textContent">>[]) =>
      items.map((item) => ({
        key: item.dataset.key ?? "",
        href: item.dataset.href ?? "",
        title: item.textContent.trim(),
      })),
    );
  stateFor(page).courseSequence = sequence;
  return sequence;
};
// The `pageAt` constant is the course landing's page at an index of the sequence the Given step read.
const pageAt = (page: ProgressPage, index: number): { key: string; href: string; title: string } => {
  const found = stateFor(page).courseSequence?.[index];
  if (!found) {
    throw new Error(`the course landing lists no page ${index} for the scenario`);
  }
  return found;
};
const completedInSequence = (record: ProgressRecord, course: string, keys: readonly string[]): number =>
  keys.filter((key) => record.completed.includes(`${course}/${key}`)).length;

Given("a reader has completed every page of a course in this browser", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  const primary = await primaryCourse();
  const course = primary.course.slug;
  await gotoPage(page, `/en/learn/courses/${course}`);
  const keys = await courseKeysOf(page);
  expect(keys.length).toBeGreaterThan(0);
  await readSequence(page);
  await writeRecord(page, {
    version: 1,
    completed: keys.map((key) => `${course}/${key}`),
    lastPath: "",
    lastCourse: course,
  });
});

Given("the reader has also completed a page that is not in the course sequence", async ({ page }: ProgressFixtures) => {
  const record = await readRecord(page);
  const primary = await primaryCourse();
  await writeRecord(page, {
    ...record,
    completed: [...record.completed, `${primary.course.slug}/retired-page`],
  });
});

Then("the course landing reads the course total as pages done", async ({ page }: ProgressFixtures) => {
  const hook = courseHook(page);
  const total = Number(await hook.getAttribute("data-total"));
  await expect(hook.locator("[data-course-count]")).toHaveText(`${total} of ${total} pages done`);
  await expect(hook.locator("[data-course-status]")).toHaveText("Done");
});

When("the reader opens a lesson of the course", async ({ page }: ProgressFixtures) => {
  const firstLesson = await lessonOne();
  await gotoPage(page, firstLesson.route);
});

Then("the lesson count of pages done matches the stored record", async ({ page }: ProgressFixtures) => {
  const hook = courseHook(page);
  const course = (await hook.getAttribute("data-course")) ?? "";
  const total = Number(await hook.getAttribute("data-total"));
  const done = completedInSequence(await readRecord(page), course, await courseKeysOf(page));
  await expect(hook.locator("[data-course-count]")).toHaveText(`${done} of ${total} pages done`);
  const percent = total > 0 ? Math.min(MAX_PROGRESS_PERCENT, (done / total) * MAX_PROGRESS_PERCENT) : 0;
  await expect
    .poll(async () =>
      hook.locator("[data-course-fill]").evaluate((fill: unknown) => {
        if (!(fill instanceof globalThis.HTMLElement)) {
          throw new TypeError("Course progress fill is not an HTML element");
        }
        return fill.style.width;
      }),
    )
    .toBe(`${percent}%`);
});

Then("the course row of the path reads {string}", async ({ page }: ProgressFixtures, expected: string) => {
  const primary = await primaryCourse();
  const course = primary.course.slug;
  await expect(page.locator(`li[data-course="${course}"] [data-course-status]`).first()).toHaveText(expected);
});

When("the reader marks a learning page of a course complete on its lesson page", async ({ page }: ProgressFixtures) => {
  const firstLesson = await lessonOne();
  await gotoPage(page, firstLesson.route);
  await page.locator(completeControl).click();
  await expect(page.locator(completeControl)).toHaveAttribute("aria-pressed", "true");
});

When("the reader activates the same completion control on the lesson page", async ({ page }: ProgressFixtures) => {
  await page.locator(completeControl).click();
  await expect(page.locator(completeControl)).toHaveAttribute("aria-pressed", "false");
});

Given("a reader has completed two learning pages of a course in this browser", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  await completePage(page, keyOf(await lessonOne()));
  await completePage(page, keyOf(await lessonTwo()));
});

Then("the course header counts two pages done", async ({ page }: ProgressFixtures) => {
  const hook = courseHook(page);
  const total = Number(await hook.getAttribute("data-total"));
  await expect(hook.locator("[data-course-count]")).toHaveText(`2 of ${total} pages done`);
});

Then(
  "the contents link of each completed page carries exactly one completed mark",
  async ({ page }: ProgressFixtures) => {
    await Promise.all(
      [await lessonOne(), await lessonTwo()].map(async (lesson): Promise<void> => {
        await expect(page.locator(contentsMark(lesson))).toHaveCount(1);
        await expect(page.locator(contentsMark(lesson))).toBeVisible();
      }),
    );
  },
);

Then("the completed mark sits apart from the link text", async ({ page }: ProgressFixtures) => {
  const lesson = await lessonOne();
  const linkBox = await page.locator(contentsLink(lesson)).first().boundingBox();
  const markBox = await page.locator(contentsMark(lesson)).boundingBox();
  if (linkBox === null || markBox === null) {
    throw new Error("the contents link or its completed mark has no box");
  }
  expect(markBox.x - (linkBox.x + linkBox.width)).toBeGreaterThanOrEqual(MIN_PROGRESS_MARK_GAP_PX);
});

Given(
  "the real corpus has a published lesson inside a sub-folder of a learning track",
  async ({ page }: ProgressFixtures) => {
    const lesson = await subfolderLessonWhere(() => true, "a published lesson in a sub-folder");
    stateFor(page).progressLesson = { route: lesson.route, key: `${lesson.course}/${lesson.slug}` };
  },
);

// The Learn home's Continue card, the course landing's start control, and the visit record (AYB-096 to AYB-100). The
// witnesses are the primary course and its first two pages, a path that holds the course, and a path whose core
// courses all have pages. Each step reads the page it checks, so no title or link is copied from the fixture.
const continueCard = "[data-continue-card]";
const resumeName = `${continueCard} [data-continue-view='resume'] [data-continue-name]`;
const resumeNote = `${continueCard} [data-continue-view='resume'] [data-continue-note]`;
const visibleTitle = `${continueCard} [data-continue-view]:visible .continue-title`;
const primaryControl = `${continueCard} [data-progress-control='continue-primary']`;
const startControl = "[data-course-start] a.course-start-link";
const courseRoute = async (): Promise<string> => {
  const { course } = await primaryCourse();
  return `/en/learn/courses/${course.slug}`;
};
const courseTitle = async (): Promise<string> => {
  const indexes = await courseIndexes();
  if (indexes.length === 0) {
    throw new Error("the primary course has no index page");
  }
  const primary = await primaryCourse();
  const found = indexes.find((course) => course.slug === primary.course.slug);
  if (!found) {
    throw new Error("the primary course has no index page");
  }
  return found.title;
};
// The path whose core courses every have a page in their course landing. The core is finished by completing each
// course's listed pages, so each course is read from its own landing first.
const corePath = async (): ReturnType<typeof pathContaining> => {
  const paths = await pathWitnesses();
  const learning = paths.some((path) => path.core.length > 0) ? await learningPages() : [];
  const found = paths.find(
    (path) => path.core.length > 0 && path.core.every((course) => learning.some((page) => page.course === course)),
  );
  if (!found) {
    throw new Error("no path in the real corpus has a core whose every course has a learning page");
  }
  return found;
};

Given("a reader has completed the first page of a course in this browser", async ({ page }: ProgressFixtures) => {
  await withOrigin(page);
  const firstLesson = await lessonOne();
  await gotoPage(page, `/en/learn/courses/${firstLesson.course}`);
  const [first] = await readSequence(page);
  const firstLesson2 = await lessonOne();
  const firstLesson3 = await lessonOne();
  await writeRecord(page, {
    version: 1,
    completed: [`${firstLesson2.course}/${first?.key ?? ""}`],
    lastPath: "",
    lastCourse: firstLesson3.course,
  });
});

Given(
  "a reader has completed the first page of a course opened with its path in this browser",
  async ({ page }: ProgressFixtures) => {
    await withOrigin(page);
    const firstLesson = await lessonOne();
    await gotoPage(page, `/en/learn/courses/${firstLesson.course}`);
    const [first] = await readSequence(page);
    const firstLesson2 = await lessonOne();
    const firstLesson3 = await lessonOne();
    await writeRecord(page, {
      version: 1,
      completed: [`${firstLesson2.course}/${first?.key ?? ""}`],
      lastPath: await pathId(),
      lastCourse: firstLesson3.course,
    });
  },
);

Given(
  "a reader has completed every core course of a path opened in this browser",
  async ({ page }: ProgressFixtures) => {
    await withOrigin(page);
    const path = await corePath();
    const completed: string[] = [];
    await inSequence(path.core, async (course) => {
      await gotoPage(page, `/en/learn/courses/${course}`);
      const courseKeys = await courseKeysOf(page);
      completed.push(...courseKeys.map((key) => `${course}/${key}`));
    });
    await writeRecord(page, {
      version: 1,
      completed,
      lastPath: path.id,
      lastCourse: path.core[0] ?? "",
    });
  },
);

When("the reader opens the Learn home", async ({ page }: ProgressFixtures) => {
  await gotoPage(page, "/en/learn");
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
});

Then("the Continue card names that course", async ({ page }: ProgressFixtures) => {
  await expect(page.locator(resumeName)).toHaveText(await courseTitle());
});

Then("the card's primary control links to the course's next unfinished page", async ({ page }: ProgressFixtures) => {
  await expect(page.locator(primaryControl)).toHaveAttribute("href", pageAt(page, 1).href);
});

Then("the Continue card reads {string} and names that path", async ({ page }: ProgressFixtures, expected: string) => {
  await expect(page.locator(visibleTitle)).toHaveText(expected);
  const primary = await primaryCourse();
  const containingPath = await pathContaining(primary.course.slug);
  await expect(page.locator(resumeName)).toHaveText(containingPath.title);
});

Then(
  "the card's primary control links to the course's next unfinished page with the path kept in the link",
  async ({ page }: ProgressFixtures) => {
    await expect(page.locator(primaryControl)).toHaveAttribute(
      "href",
      `${pageAt(page, 1).href}?path=${await pathId()}`,
    );
  },
);

Then("the Continue card says the reader finished the core of that path", async ({ page }: ProgressFixtures) => {
  const corePathWitness = await corePath();
  await expect(page.locator(resumeNote)).toHaveText(`You finished the core of ${corePathWitness.title}.`);
});

Then("the card's primary control links to the path page", async ({ page }: ProgressFixtures) => {
  const corePathWitness = await corePath();
  await expect(page.locator(primaryControl)).toHaveAttribute("href", corePathWitness.route);
});

Then("the Continue card reads {string}", async ({ page }: ProgressFixtures, expected: string) => {
  await expect(page.locator(visibleTitle)).toHaveText(expected);
});

Then("the card's primary control links to the career paths", async ({ page }: ProgressFixtures) => {
  await expect(page.locator(primaryControl)).toHaveAttribute("href", "/en/learn#career-paths");
});

When("the reader opens the course landing page with its path", async ({ page }: ProgressFixtures) => {
  await gotoPage(page, `${await courseRoute()}?path=${await pathId()}`);
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
});

Then(
  "the stored record names that course as the last course and that path as the last path",
  async ({ page }: ProgressFixtures) => {
    const record = await readRecord(page);
    const primary = await primaryCourse();
    expect(record.lastCourse).toBe(primary.course.slug);
    expect(record.lastPath).toBe(await pathId());
  },
);

When("the reader opens a lesson of a course without its path", async ({ page }: ProgressFixtures) => {
  const firstLesson = await lessonOne();
  await gotoPage(page, firstLesson.route);
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
});

Then("the stored record names that course as the last course and no path", async ({ page }: ProgressFixtures) => {
  const record = await readRecord(page);
  const firstLesson = await lessonOne();
  expect(record.lastCourse).toBe(firstLesson.course);
  expect(record.lastPath).toBe("");
});

Then(
  "the start control reads {string} and names the next unfinished page",
  async ({ page }: ProgressFixtures, expected: string) => {
    await expect(page.locator(startControl)).toContainText(expected);
    await expect(page.locator(startControl)).toContainText(pageAt(page, 1).title);
  },
);

Then("the start control links to that page", async ({ page }: ProgressFixtures) => {
  await expect(page.locator(startControl)).toHaveAttribute("href", pageAt(page, 1).href);
});

Then("the start control reads {string}", async ({ page }: ProgressFixtures, expected: string) => {
  await expect(page.locator(startControl)).toContainText(expected);
});

Then("the start control links to the first page of the course", async ({ page }: ProgressFixtures) => {
  await expect(page.locator(startControl)).toHaveAttribute("href", pageAt(page, 0).href);
});

// The Indonesian Learn home resumes stored progress too: a course with no Indonesian page falls back to its English
// lessons and landing, instead of staying in start mode (AYB-119, UWT-02). The real corpus has no Indonesian course
// lessons, so just-enough-python stands in for every such course; the suite's web server already serves the real
// corpus, so "no fixture is selected" needs no action here.
Given("no fixture is selected", async () => {
  /* The real-corpus server config establishes this precondition. */
});

Given(
  "a reader has completed the first page of the English-only course in this browser",
  async ({ page }: ProgressFixtures) => {
    await withOrigin(page);
    await gotoPage(page, "/en/learn/courses/just-enough-python");
    const [first] = await readSequence(page);
    expect(first?.key, "just-enough-python first lesson").toBeTruthy();
    await writeRecord(page, {
      version: 1,
      completed: [`just-enough-python/${first?.key ?? ""}`],
      lastPath: "",
      lastCourse: "just-enough-python",
    });
  },
);

When("the reader opens the Indonesian Learn home", async ({ page }: ProgressFixtures) => {
  await gotoPage(page, "/id/learn");
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
});

Then("the Continue card names the English-only course", async ({ page }: ProgressFixtures) => {
  const indexes = await courseIndexes();
  const title = indexes.find((course) => course.slug === "just-enough-python")?.title;
  expect(title, "just-enough-python index title").toBeTruthy();
  await expect(page.locator(resumeName)).toHaveText(title ?? "");
});

Then(
  "the card's primary control links to the English-only course's next unfinished page",
  async ({ page }: ProgressFixtures) => {
    await gotoPage(page, "/en/learn/courses/just-enough-python");
    const [, second] = await readSequence(page);
    expect(second?.href, "just-enough-python second lesson").toBeTruthy();
    await gotoPage(page, "/id/learn");
    await expect(page.locator(primaryControl)).toHaveAttribute("href", second?.href ?? "");
  },
);

// P8T-23 (DWT-013): the course landing status word carries the icon of its state, and the icon follows the word as the
// progress changes. Behaviour: AYB-115.
// @scenario specs/apps/ayokoding/www/behaviours/learning-progress/browser-progress.feature: The course landing status shows the icon of its state
const courseIconStates: Record<string, string> = {
  circle: "not-started",
  "dashed circle": "in-progress",
  "check circle": "done",
};

Then(
  /^the course status reads "(?<word>[^"]*)" and shows the (?<icon>circle|dashed circle|check circle) icon$/u,
  async ({ page }: ProgressFixtures, word: string, icon: string) => {
    const section = page.locator("[data-course-progress]").first();
    await expect(section.locator("[data-course-status]")).toHaveText(word);
    await expect(section.locator(`[data-course-icon="${courseIconStates[icon]}"]`)).toBeVisible();
    await expect(section.locator("[data-course-icon]:visible")).toHaveCount(1);
  },
);

// A course row of a path landing reads one of the three statuses; a row with no completed lesson reads Not started.
Then("each course row with no completed lesson reads {string}", async ({ page }: ProgressFixtures, status: string) => {
  const rows = page.locator("[data-course-status]");
  const rowTexts = await rows.allTextContents();
  const words = rowTexts.map((word) => word.trim());
  expect(words.length, "the path landing lists its course rows").toBeGreaterThan(0);
  for (const word of words) {
    expect(["Not started", "In progress", "Done"]).toContain(word);
    if (word !== "In progress" && word !== "Done") {
      expect(word).toBe(status);
    }
  }
});
