// Focused browser-progress proof: the browser-owned v1 record survives a
// reload and never travels in a request. This spec runs beside the generated
// canonical-corpus specs and exercises the same helpers.
import { expect, test } from "@playwright/test";
import { HTTP_STATUS_OK, gotoPage, statusOf } from "./support/http";
import { assertNoProgressLeak, installRecorder } from "./support/network";
import type { ProgressRecord } from "./support/storage";
import { clearProgress, completePage, isValidRecord, readRaw, readRecord, writeRecord } from "./support/storage";
import fixtureRecords from "./fixtures/progress-records.json";
import { pathContaining, primaryCourse, primaryPage } from "./support/witness";

type TestBody = Parameters<typeof test> extends [unknown, unknown, infer Body] ? Body : never;
type TestFixtures = Parameters<TestBody>[0];
type ProgressSpecPage = Readonly<Pick<TestFixtures["page"], "content" | "evaluate" | "goto" | "reload" | "route">>;
interface ProgressSpecPageFixtures {
  readonly page: ProgressSpecPage;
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

test("completion survives a reload without uploading progress", async ({ page }: ProgressSpecPageFixtures) => {
  await installRecorder(page);
  await gotoPage(page, "/en");
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  await clearProgress(page);
  await completePage(page, keyOf(await lessonOne()));
  await page.reload();
  const record = await readRecord(page);
  expect(record.completed).toContain(keyOf(await lessonOne()));
  assertNoProgressLeak(page);
});

test("the current v1 record remains readable", async ({ page }: ProgressSpecPageFixtures) => {
  await gotoPage(page, "/en");
  const valid = await validRecord();
  expect(isValidRecord(valid)).toBe(true);
  await writeRecord(page, valid);
  const secondLesson = await lessonTwo();
  await gotoPage(page, `${secondLesson.route}?path=${await pathId()}`);
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const record = await readRecord(page);
  expect(record.completed).toEqual([keyOf(await lessonTwo())]);
  expect(record.lastPath).toBe(await pathId());
  expect(record.version).toBe(1);
  assertNoProgressLeak(page);
});

test("invalid saved progress recovers to an empty valid state", async ({ page }: ProgressSpecPageFixtures) => {
  await gotoPage(page, "/en");
  await page.evaluate(
    ([key, raw]: readonly [string, string]) => {
      globalThis.localStorage.setItem(key, raw);
    },
    ["ayokoding-learn-progress-v1", fixtureRecords.invalidRaw] satisfies readonly [string, string],
  );
  const secondLesson = await lessonTwo();
  await gotoPage(page, secondLesson.route);
  await completePage(page, keyOf(await lessonTwo()));
  const record = await readRecord(page);
  expect(record.completed).toContain(keyOf(await lessonTwo()));
  expect(isValidRecord(record)).toBe(true);
  expect(await readRaw(page)).not.toBe(fixtureRecords.invalidRaw);
});
