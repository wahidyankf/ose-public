// Last-updated date steps for the Playwright E2E adapter. The dated pages are real-corpus witnesses found by rule
// (support/witness.ts). The reader's time zone and JavaScript setting are fixed when a browser context is created, so
// each reader opens the page in a fresh context with that setting. Assertions read the served <time> element.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, gotoPage, statusOf } from "#support/http";
import { learningPageWhere, learningSectionWhere } from "#support/witness";

const { Given, When, Then } = createBdd();

type StepRegistration = Parameters<typeof Given>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Page = StepFixtures["page"];
type ReaderSetupPage = Readonly<Pick<Page, "context">>;

interface DateFixtures {
  readonly page: ReaderSetupPage;
}

// Behaviour corpus binding (contract C13). The browser home runs the whole last-updated feature; no scenario here is
// exempt at this level.
// @scenario specs/apps/ayokoding/web/behaviours/content/last-updated.feature: *

// A dated witness has a +07:00 publication instant, so its UTC date differs from its authored date.
const datedSource = (text: string): boolean => /^date: .*\+07:00$/mu.test(text);

// Asia/Jakarta is UTC+7: a 00:00+07:00 instant is 17:00 UTC the day before, so the local date is the authored day
// and the UTC date is the day before it.
const readerZone = "Asia/Jakarta";

interface DatedPage {
  kind: string;
  route: string;
}
interface Reader {
  timeZone?: string;
}

const datedPages = new WeakMap<object, DatedPage>();
const readers = new WeakMap<object, Reader>();
const readerPages = new WeakMap<object, Page>();

function readerOf(page: object): Reader {
  const existing = readers.get(page);
  if (existing !== undefined) {
    return existing;
  }
  const created: Reader = {};
  readers.set(page, created);
  return created;
}

function datedOf(page: object): DatedPage {
  const dated = datedPages.get(page);
  if (dated === undefined) {
    throw new Error("no dated page was chosen for this scenario");
  }
  return dated;
}

function readerPageOf(page: object): Page {
  const reader = readerPages.get(page);
  if (reader === undefined) {
    throw new Error("the reader has not opened the dated page");
  }
  return reader;
}

// The `formatDate` helper renders the instant's calendar date in the named zone, long month, the same shape as the server text.
function formatDate(instant: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "long", day: "numeric" }).format(
    new Date(instant),
  );
}

// The `hookedTime` helper is the server's last-updated element. The client-zone hook is asserted first, so a page without it fails
// with the hook named, not with a timeout on a missing attribute.
async function hookedTime(reader: Readonly<Pick<Page, "locator">>): Promise<ReturnType<Page["locator"]>> {
  const time = reader.locator("time[data-last-updated]");
  await expect(time, "the last-updated date has no client-zone hook (data-last-updated)").toHaveCount(1);
  return time;
}

Given("a published {word} has a publication instant", async ({ page }: DateFixtures, kind: string) => {
  const witness =
    kind === "section"
      ? await learningSectionWhere(datedSource, "a dated publication instant")
      : await learningPageWhere(datedSource, "a dated publication instant");
  datedPages.set(page, { kind, route: witness.route });
});

Given(
  "the reader's browser time zone has a different calendar date from that instant's UTC date",
  async ({ page }: DateFixtures) => {
    readerOf(page).timeZone = readerZone;
  },
);

async function openDatedPage(page: ReaderSetupPage, kind: string, javaScriptEnabled: boolean): Promise<void> {
  const dated = datedOf(page);
  if (dated.kind !== kind) {
    throw new Error(`the scenario chose a ${dated.kind} but opens a ${kind}`);
  }
  const browser = page.context().browser();
  if (browser === null) {
    throw new Error("the browser is not available to open a reader context");
  }
  const reader = readerOf(page);
  const context = await browser.newContext({
    timezoneId: reader.timeZone,
    javaScriptEnabled,
  });
  const readerPage = await context.newPage();
  await gotoPage(readerPage, dated.route);
  expect(statusOf(readerPage)).toBe(HTTP_STATUS_OK);
  readerPages.set(page, readerPage);
}

When("the reader opens the dated {word}", async ({ page }: DateFixtures, kind: string) => {
  await openDatedPage(page, kind, true);
});

When(
  "the reader opens the dated {word} with its browser scripts unavailable",
  async ({ page }: DateFixtures, kind: string) => {
    await openDatedPage(page, kind, false);
  },
);

Then("the last-updated time element carries that instant in RFC 3339 UTC", async ({ page }: DateFixtures) => {
  const time = await hookedTime(readerPageOf(page));
  const datetime = await time.getAttribute("datetime");
  expect(datetime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/u);
  expect(new Date(datetime ?? "").toISOString().replace(".000Z", "Z")).toBe(datetime);
});

Then("the visible last-updated date is the UTC calendar date", async ({ page }: DateFixtures) => {
  const time = await hookedTime(readerPageOf(page));
  const datetime = await time.getAttribute("datetime");
  await expect(time).toHaveText(formatDate(datetime ?? "", "UTC"));
});

Then(
  "the visible last-updated date is the calendar date in the reader's browser time zone",
  async ({ page }: DateFixtures) => {
    const time = await hookedTime(readerPageOf(page));
    const { timeZone } = readerOf(page);
    if (timeZone === undefined) {
      throw new Error("the scenario set no reader time zone");
    }
    const datetime = (await time.getAttribute("datetime")) ?? "";
    const local = formatDate(datetime, timeZone);
    // The zone must move the calendar day, or the assertion cannot tell the zone from the UTC fallback.
    expect(local).not.toBe(formatDate(datetime, "UTC"));
    await expect(time).toHaveText(local);
  },
);
