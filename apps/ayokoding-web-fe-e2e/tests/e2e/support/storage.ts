// Browser-storage helpers for the Playwright E2E adapter. Progress lives in this origin's localStorage under the
// v1 schema the app stores. This project keeps its own copy of that contract, so the suite reads and writes the
// real storage API without importing app code from the sibling app.
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

/** PROGRESS_KEY is the localStorage key the app stores learning progress under. */
export const PROGRESS_KEY = "ayokoding-learn-progress-v1";
/** THEME_KEY is the localStorage key the app stores the theme preference under. */
export const THEME_KEY = "theme";

/** ProgressRecord is the strict v1 learning-progress record. */
export interface ProgressRecord {
  readonly version: 1;
  readonly completed: readonly string[];
  readonly lastPath: string;
  readonly lastCourse: string;
}

type StoragePage = Readonly<Pick<Page, "evaluate">>;

// The emptyRecord helper returns the record a reader has before any progress is saved.
export function emptyRecord(): ProgressRecord {
  return { version: 1, completed: [], lastPath: "", lastCourse: "" };
}

function isStringList(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

// The isValidRecord helper checks the strict v1 schema without throwing.
export function isValidRecord(value: unknown): value is ProgressRecord {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  return (
    "version" in value &&
    value.version === 1 &&
    "completed" in value &&
    isStringList(value.completed) &&
    "lastPath" in value &&
    typeof value.lastPath === "string" &&
    "lastCourse" in value &&
    typeof value.lastCourse === "string"
  );
}

// The parseStored helper returns the valid record held in a raw stored value, or null when it is missing or invalid.
function parseStored(raw: string | null): ProgressRecord | null {
  if (raw === null) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValidRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

// The readRaw helper returns the stored progress value without parsing it.
export async function readRaw(page: StoragePage): Promise<string | null> {
  return page.evaluate((key: string) => globalThis.localStorage.getItem(key), PROGRESS_KEY);
}

// The readRecord helper returns the stored record and fails when it is missing or invalid.
export async function readRecord(page: StoragePage): Promise<ProgressRecord> {
  const record = parseStored(await readRaw(page));
  if (record === null) {
    throw new Error("No valid learning progress record is stored for this origin");
  }
  return record;
}

// The writeRecord helper persists a progress record.
export async function writeRecord(page: StoragePage, record: ProgressRecord): Promise<void> {
  const raw = JSON.stringify(record);
  await page.evaluate(
    ([key, value]: readonly [string, string]) => {
      globalThis.localStorage.setItem(key, value);
    },
    [PROGRESS_KEY, raw] satisfies readonly [string, string],
  );
}

// The completePage helper marks one page complete. A missing or invalid stored record counts as empty.
export async function completePage(page: StoragePage, slug: string): Promise<ProgressRecord> {
  const current = parseStored(await readRaw(page)) ?? emptyRecord();
  const record: ProgressRecord = current.completed.includes(slug)
    ? current
    : { ...current, completed: [...current.completed, slug] };
  await writeRecord(page, record);
  return record;
}

// The clearProgress helper removes only the progress key, like the reset control.
export async function clearProgress(page: StoragePage): Promise<void> {
  await page.evaluate((key: string) => {
    globalThis.localStorage.removeItem(key);
  }, PROGRESS_KEY);
  expect(await readRaw(page)).toBeNull();
}

// The storedKeys helper lists every localStorage key this origin holds.
export async function storedKeys(page: StoragePage): Promise<string[]> {
  return page.evaluate(() => Object.keys(globalThis.localStorage));
}

// The storedValue helper returns one localStorage value, or null when the key is absent.
export async function storedValue(page: StoragePage, key: string): Promise<string | null> {
  return page.evaluate((name: string) => globalThis.localStorage.getItem(name), key);
}

// The setStoredValue helper writes one localStorage value.
export async function setStoredValue(page: StoragePage, key: string, value: string): Promise<void> {
  await page.evaluate(
    ([name, content]: readonly [string, string]) => {
      globalThis.localStorage.setItem(name, content);
    },
    [key, value] satisfies readonly [string, string],
  );
}
