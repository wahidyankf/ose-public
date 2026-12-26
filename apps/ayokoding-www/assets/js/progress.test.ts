import { describe, expect, it } from "vitest";

import type {
  CoursePage,
  ResumeCourse,
  ResumePath,
  CompletionToggle,
  CopyControl,
  ProgressRecord,
  SidebarControl,
  TabGroup,
  ThemeControl,
  ThemePreference,
} from "./progress";
import {
  PROGRESS_KEY,
  RESET_CONTROL_ID,
  claimProgressIsland,
  courseNextHref,
  courseStartAction,
  recordVisit,
  resumeView,
  withPath,
  clearRecord,
  completedInCourse,
  confirmReset,
  resetDialogAsker,
  courseCompletedCount,
  courseProgressOf,
  courseStateLabel,
  courseStatusOf,
  createBlockedStore,
  detectBlockedStorage,
  emptyRecord,
  formatProgressCount,
  isValidPageID,
  isValidRecord,
  loadRecord,
  markComplete,
  markIncomplete,
  clampSidebarWidth,
  nextTabIndex,
  parseSidebarWidth,
  parseTheme,
  resolveTheme,
  refreshCourseDisplay,
  requestCarriesProgress,
  saveRecord,
  serializeRecord,
  subscribeCrossTab,
  tabLabels,
  togglePageCompletion,
  wireCompletionToggle,
  wireCopyControl,
  wireResetControl,
  wireSidebarResize,
  wireTabGroup,
  wireThemeToggle,
} from "./progress";

const TOO_LONG_COMPLETION_KEY_LENGTH = 513;
const OVER_LIMIT_COMPLETED_COUNT = 2001;
const EXPECTED_REOPENED_COURSE_COMPLETED = 2;
const PROGRESS_TOTAL_PAGES = 2;
const TAB_FIXTURE_COUNT = 2;
const INITIAL_TAB_SELECTION_EVENT_COUNT = 2;
const REQUESTED_DESKTOP_SIDEBAR_WIDTH_PX = 240;
const DESKTOP_VIEWPORT_PX = 1280;
const TOO_NARROW_REQUEST_PX = 50;
const EXPECTED_DESKTOP_MIN_WIDTH_PX = 192;
const TOO_WIDE_REQUEST_PX = 900;
const EXPECTED_DESKTOP_MAX_WIDTH_PX = 448;
const MOBILE_VIEWPORT_PX = 375;
const EXPECTED_MOBILE_CLAMPED_WIDTH_PX = 131;
const TABLET_REQUEST_WIDTH_PX = 200;
const TABLET_VIEWPORT_PX = 768;
const RESIZED_SIDEBAR_WIDTH_PX = 260;
const INVALID_PRIMITIVE_RECORD = 42;
const MAX_COMPLETED_ENTRIES_FIXTURE = 2000;
const OUT_OF_RANGE_TAB_INDEX = 2;

function memoryStorage(initial: Readonly<Record<string, string>> = {}): {
  read: (key: string) => string | null;
  write: (key: string, value: string) => void;
  remove: (key: string) => void;
  snapshot: () => Record<string, string>;
} {
  const store = new Map(Object.entries(initial));
  return {
    read: (key: string) => store.get(key) ?? null,
    write: (key: string, value: string) => {
      store.set(key, value);
    },
    remove: (key: string) => {
      store.delete(key);
    },
    snapshot: () => Object.fromEntries(store),
  };
}

const withCompleted = (completed: readonly string[]): ProgressRecord =>
  loadRecord(memoryStorage({ [PROGRESS_KEY]: JSON.stringify({ ...emptyRecord(), completed }) }).read);

function tabHarness(count = TAB_FIXTURE_COUNT): {
  group: TabGroup;
  selected: boolean[];
  activated: number[];
  selections: ((index: number) => void)[];
} {
  const selected: boolean[] = [];
  const activated: number[] = [];
  const selections: ((index: number) => void)[] = [];
  const group: TabGroup = {
    labels: tabLabels("first,second", count),
    panels: Array.from({ length: count }, () => ({
      setSelected: (selectedValue) => {
        selected.push(selectedValue);
      },
    })),
    setActive: (index) => {
      activated.push(index);
    },
    onSelect: (handler) => {
      selections.push(handler);
    },
  };
  return { group, selected, activated, selections };
}

function themeHarness(saved: string | null): {
  wired: boolean;
  selections: ((preference: ThemePreference) => void)[];
  applied: () => ThemePreference;
  stored: () => string | null;
} {
  const written = new Map<string, string>();
  if (saved !== null) {
    written.set("theme", saved);
  }
  let applied: ThemePreference = "light";
  const selections: ((preference: ThemePreference) => void)[] = [];
  const control: ThemeControl = {
    setPreference: (preference) => {
      applied = preference;
    },
    onSelect: (handler) => {
      selections.push(handler);
    },
  };
  const wired = wireThemeToggle(control, {
    read: (key) => written.get(key) ?? null,
    write: (key, value) => {
      written.set(key, value);
    },
  });
  return { wired, selections, applied: () => applied, stored: () => written.get("theme") ?? null };
}

function harness(confirmed: boolean): {
  wired: boolean;
  removed: string[];
  notices: string[];
  focused: () => number;
} {
  const removed: string[] = [];
  const notices: string[] = [];
  let focused = 0;
  const wired = wireResetControl(
    {
      focus: () => {
        focused += 1;
      },
    },
    {
      setText: (message: string) => {
        notices.push(message);
      },
    },
    {
      confirmDialog: (_message: string, settle: (confirmed: boolean) => void) => {
        settle(confirmed);
      },
      remove: (key: string) => {
        removed.push(key);
      },
      labels: { confirm: "Reset all learning progress in this browser?", done: "Progress reset." },
    },
  );
  return { wired, removed, notices, focused: () => focused };
}

describe("path landing course status (P6-Fix-Learn, AYB-064)", () => {
  // The page keys a course lists: its own sequence, which the course landing, the path rows, and the lesson bar share.
  const setup = ["setup", "hello-world"];

  it("reads a course with some of its listed pages complete as in-progress", () => {
    expect(courseStatusOf(withCompleted(["go-basics/setup"]), "go-basics", setup)).toBe("in-progress");
  });

  it("reads a course with every listed page complete as done", () => {
    const record = withCompleted(["go-basics/setup", "go-basics/hello-world"]);
    expect(courseStatusOf(record, "go-basics", setup)).toBe("done");
  });

  it("reads a course with no completed page as not-started", () => {
    expect(courseStatusOf(withCompleted([]), "go-basics", setup)).toBe("not-started");
  });

  it("never reads a course with no listed pages as done", () => {
    expect(courseStatusOf(withCompleted([]), "go-basics", [])).toBe("not-started");
  });

  it("counts only the pages of the course it names", () => {
    expect(courseStatusOf(withCompleted(["go-web/intro"]), "go-basics", setup)).toBe("not-started");
  });

  it("never reads a course as done or in progress on a completed page outside its list (AYB-076)", () => {
    expect(courseStatusOf(withCompleted(["go-basics/retired-page"]), "go-basics", setup)).toBe("not-started");
    const record = withCompleted(["go-basics/setup", "go-basics/hello-world", "go-basics/retired-page"]);
    expect(courseStatusOf(record, "go-basics", setup)).toBe("done");
  });

  it("counts the listed pages done and never above the list's total (AYB-076)", () => {
    const record = withCompleted(["go-basics/setup", "go-basics/retired-page"]);
    expect(courseProgressOf(record, "go-basics", setup)).toEqual({ done: 1, total: 2, status: "in-progress" });
    const every = withCompleted(["go-basics/setup", "go-basics/hello-world", "go-basics/retired-page"]);
    expect(courseProgressOf(every, "go-basics", setup)).toEqual({ done: 2, total: 2, status: "done" });
  });
});

describe("browser progress record (P1H stub)", () => {
  it("starts empty without saved progress", () => {
    expect(loadRecord(memoryStorage().read)).toEqual(emptyRecord());
  });

  it("keeps the version 1 schema after completion", () => {
    const storage = memoryStorage();
    const saved = markComplete(loadRecord(storage.read), "go-basics/hello-world");
    saveRecord(storage.write, saved);
    const reloaded = loadRecord(storage.read);
    expect(reloaded.completed).toContain("go-basics/hello-world");
    expect(isValidRecord(reloaded)).toBe(true);
  });

  it("recovers from an invalid record to a valid empty state", () => {
    const storage = memoryStorage({ [PROGRESS_KEY]: "not-json{" });
    const reloaded = loadRecord(storage.read);
    expect(reloaded).toEqual(emptyRecord());
    expect(isValidRecord(reloaded)).toBe(true);
  });

  it("undoes a completed page", () => {
    const done = markComplete(emptyRecord(), "go-basics/hello-world");
    expect(markIncomplete(done, "go-basics/hello-world").completed).toEqual([]);
  });

  it("clears only the progress key", () => {
    const storage = memoryStorage({ [PROGRESS_KEY]: "{}", theme: "dark" });
    clearRecord(storage.remove);
    expect(storage.snapshot()).toEqual({ theme: "dark" });
  });
});

describe("browser progress v1 contract (P2)", () => {
  it("accepts course/lesson page identities and rejects unsafe ones", () => {
    expect(isValidPageID("go-basics/hello-world")).toBe(true);
    for (const bad of ["", "no-slash", "/lead", "trail/", "go-basics//x", "../x", "a/../b", "UPPER/x", "has space/x"]) {
      expect(isValidPageID(bad)).toBe(false);
    }
  });

  // A lesson inside a sub-folder of its track keeps a three-segment key (learning/capstone/overview). The control must
  // still store it, or the course can never reach Done on that page (AYB-079).
  it("accepts a lesson in a sub-folder of its track as a course/folder/lesson identity", () => {
    expect(isValidPageID("capstone-data-pipeline/capstone/overview")).toBe(true);
    expect(markComplete(emptyRecord(), "capstone-data-pipeline/capstone/overview").completed).toEqual([
      "capstone-data-pipeline/capstone/overview",
    ]);
  });

  it("rejects completion for an invalid page identity", () => {
    const done = markComplete(emptyRecord(), "../escape");
    expect(done.completed).toEqual([]);
  });

  it("keeps completion idempotent without duplicating entries", () => {
    const once = markComplete(emptyRecord(), "go-basics/hello-world");
    expect(markComplete(once, "go-basics/hello-world").completed).toEqual(["go-basics/hello-world"]);
  });

  it("rejects records that break the exact v1 bounds", () => {
    const tooLong = "x".repeat(TOO_LONG_COMPLETION_KEY_LENGTH);
    expect(isValidRecord({ version: 1, completed: [tooLong], lastPath: "", lastCourse: "" })).toBe(false);
    expect(isValidRecord({ version: 1, completed: [], lastPath: tooLong, lastCourse: "" })).toBe(false);
    expect(isValidRecord({ version: 1, completed: [], lastPath: "", lastCourse: tooLong })).toBe(false);
    expect(isValidRecord({ version: 2, completed: [], lastPath: "", lastCourse: "" })).toBe(false);
    expect(
      isValidRecord({
        version: 1,
        completed: Array.from({ length: OVER_LIMIT_COMPLETED_COUNT }, () => "go-basics/x"),
        lastPath: "",
        lastCourse: "",
      }),
    ).toBe(false);
  });

  it("serializes deterministically regardless of completion order", () => {
    const first = markComplete(markComplete(emptyRecord(), "go-basics/b"), "go-basics/a");
    const second = markComplete(markComplete(emptyRecord(), "go-basics/a"), "go-basics/b");
    expect(serializeRecord(first)).toBe(serializeRecord(second));
  });

  it("keeps visit progress with a notice when storage is blocked", () => {
    const blocked = createBlockedStore();
    const record = loadRecord(blocked.read);
    expect(record).toEqual(emptyRecord());
    saveRecord(blocked.write, markComplete(record, "go-basics/hello-world"));
    expect(loadRecord(blocked.read).completed).toEqual(["go-basics/hello-world"]);
    expect(blocked.notice().length).toBeGreaterThan(0);
  });

  it("recovers an invalid record to a valid v1 replacement", () => {
    const storage = memoryStorage({ [PROGRESS_KEY]: "not-json{" });
    expect(loadRecord(storage.read)).toEqual(emptyRecord());
    saveRecord(storage.write, markComplete(loadRecord(storage.read), "go-basics/setup"));
    const reloaded = loadRecord(storage.read);
    expect(reloaded.completed).toEqual(["go-basics/setup"]);
    expect(isValidRecord(reloaded)).toBe(true);
  });

  it("clears progress only when the reader confirms reset", () => {
    const storage = memoryStorage({ [PROGRESS_KEY]: '{"version":1}', theme: "dark" });
    expect(confirmReset(false, storage.remove)).toBe(false);
    expect(storage.snapshot()[PROGRESS_KEY]).toBe('{"version":1}');
    expect(confirmReset(true, storage.remove)).toBe(true);
    expect(storage.snapshot()).toEqual({ theme: "dark" });
    expect(RESET_CONTROL_ID).toBe("reset-control");
  });

  it("updates the other tab without reloading on storage events", () => {
    const shared = memoryStorage();
    const listeners = new Set<(key: string | null) => void>();
    let second = loadRecord(shared.read);
    subscribeCrossTab(
      (listener) => {
        listeners.add(listener);
      },
      () => loadRecord(shared.read),
      (record) => {
        second = record;
      },
    );
    saveRecord(shared.write, markComplete(loadRecord(shared.read), "go-basics/hello-world"));
    for (const listener of listeners) {
      listener(PROGRESS_KEY);
    }
    expect(second.completed).toEqual(["go-basics/hello-world"]);
    for (const listener of listeners) {
      listener("theme");
    }
    expect(second.completed).toEqual(["go-basics/hello-world"]);
  });

  it("claims the progress island once across htmx re-initialization", () => {
    const element: { dataset: Record<string, string | undefined> } = { dataset: {} };
    expect(claimProgressIsland(element)).toBe(true);
    expect(claimProgressIsland(element)).toBe(false);
  });

  it("never carries the progress record in a request", () => {
    expect(requestCarriesProgress("/en/learn/go-basics/hello-world")).toBe(false);
    expect(requestCarriesProgress("/htmx/search?q=golang&limit=20", "")).toBe(false);
    expect(requestCarriesProgress("/en/learn/go-basics", JSON.stringify({ completed: ["x"] }))).toBe(true);
    expect(requestCarriesProgress("/en", PROGRESS_KEY)).toBe(true);
  });

  it("keeps completion at the course level across paths", () => {
    let record = emptyRecord();
    record = markComplete(record, "go-basics/setup");
    record = markComplete(record, "go-basics/hello-world");
    record = { ...record, lastPath: "backend-id", lastCourse: "go-basics" };
    const reopened = { ...record, lastPath: "other-path" };
    expect(completedInCourse(reopened, "go-basics")).toEqual(["go-basics/hello-world", "go-basics/setup"]);
    expect(courseCompletedCount(reopened, "go-basics")).toBe(EXPECTED_REOPENED_COURSE_COMPLETED);
    expect(courseCompletedCount(reopened, "go-web")).toBe(0);
    expect(markIncomplete(reopened, "go-basics/setup").completed).toEqual(["go-basics/hello-world"]);
  });
});

describe("completion toggle wiring (P3 E1)", () => {
  const labels = { mark: "Mark as complete", unmark: "Mark as not complete" };

  function toggleHarness(initial: readonly string[] = []): {
    wired: boolean;
    storage: ReturnType<typeof memoryStorage>;
    handlers: (() => void)[];
    state: () => { pressed: boolean; label: string };
    notices: string[];
  } {
    const storage = memoryStorage(
      initial.length > 0
        ? {
            [PROGRESS_KEY]: JSON.stringify({
              version: 1,
              completed: initial,
              lastPath: "",
              lastCourse: "",
            }),
          }
        : {},
    );
    let pressed = false;
    let label = "";
    const handlers: (() => void)[] = [];
    const toggle: CompletionToggle = {
      pageID: "go-basics/hello-world",
      setPressed: (next, text) => {
        pressed = next;
        label = text;
      },
      onToggle: (handler) => {
        handlers.push(handler);
      },
    };
    const notices: string[] = [];
    const wired = wireCompletionToggle(
      toggle,
      {
        setText: (message) => {
          notices.push(message);
        },
      },
      { read: storage.read, write: storage.write, labels },
    );
    return {
      wired,
      storage,
      handlers,
      state: () => ({ pressed, label }),
      notices,
    };
  }

  it("toggles one page between complete and incomplete with announcements", () => {
    const { wired, storage, handlers, state, notices } = toggleHarness();
    expect(wired).toBe(true);
    expect(state()).toEqual({ pressed: false, label: "Mark as complete" });
    handlers[0]?.();
    expect(loadRecord(storage.read).completed).toEqual(["go-basics/hello-world"]);
    expect(state()).toEqual({ pressed: true, label: "Mark as not complete" });
    expect(notices).toEqual(["Mark as not complete"]);
    handlers[0]?.();
    expect(loadRecord(storage.read).completed).toEqual([]);
    expect(state()).toEqual({ pressed: false, label: "Mark as complete" });
  });

  it("syncs the initial pressed state from saved progress", () => {
    const { wired, state } = toggleHarness(["go-basics/hello-world"]);
    expect(wired).toBe(true);
    expect(state()).toEqual({ pressed: true, label: "Mark as not complete" });
  });

  it("reports a missing toggle without touching storage", () => {
    let called = false;
    expect(
      wireCompletionToggle(null, null, {
        read: () => {
          called = true;
          return null;
        },
        write: () => {
          called = true;
        },
        labels,
      }),
    ).toBe(false);
    expect(called).toBe(false);
  });

  it("toggles completion purely without storage", () => {
    const done = togglePageCompletion(emptyRecord(), "go-basics/hello-world");
    expect(done.completed).toBe(true);
    expect(done.record.completed).toEqual(["go-basics/hello-world"]);
    const undone = togglePageCompletion(done.record, "go-basics/hello-world");
    expect(undone.completed).toBe(false);
    expect(undone.record.completed).toEqual([]);
  });

  it("reports each completion change to the caller, so the course counts follow the mark (AYB-077)", () => {
    const storage = memoryStorage();
    const seen: ProgressRecord[] = [];
    let handler: (() => void) | undefined;
    wireCompletionToggle(
      {
        pageID: "go-basics/hello-world",
        setPressed: () => {
          // This fixture observes only progress records reported to the caller.
        },
        onToggle: (next) => {
          handler = next;
        },
      },
      null,
      {
        read: storage.read,
        write: storage.write,
        labels,
        onChange: (record) => {
          seen.push(record);
        },
      },
    );
    handler?.();
    expect(seen.map((record) => record.completed)).toEqual([["go-basics/hello-world"]]);
    handler?.();
    expect(seen.map((record) => record.completed)).toEqual([["go-basics/hello-world"], []]);
  });

  it("refreshes course markers and counts completed pages", () => {
    const seen = new Map<string, boolean>();
    const record = markComplete(emptyRecord(), "go-basics/hello-world");
    const done = refreshCourseDisplay(
      [
        {
          pageID: "go-basics/hello-world",
          setCompleted: (v) => {
            seen.set("go-basics/hello-world", v);
          },
        },
        {
          pageID: "go-basics/setup",
          setCompleted: (v) => {
            seen.set("go-basics/setup", v);
          },
        },
      ],
      record,
    );
    expect(done).toBe(1);
    expect(seen.get("go-basics/hello-world")).toBe(true);
    expect(seen.get("go-basics/setup")).toBe(false);
  });

  it("formats the course count from the page pattern", () => {
    expect(formatProgressCount(1, PROGRESS_TOTAL_PAGES, "{done} of {total} pages done")).toBe("1 of 2 pages done");
    expect(formatProgressCount(1, PROGRESS_TOTAL_PAGES, "{done} dari {total} halaman selesai")).toBe(
      "1 dari 2 halaman selesai",
    );
  });

  it("detects blocked storage from a throwing probe", () => {
    expect(
      detectBlockedStorage(() => {
        /* The allowed storage probe must complete without throwing. */
      }),
    ).toBe(false);
    expect(
      detectBlockedStorage(() => {
        throw new Error("blocked");
      }),
    ).toBe(true);
  });
});

describe("copy control wiring (P3 E4)", () => {
  const labels = { copy: "Copy", copied: "Copied", failed: "Copy failed" };

  function copyHarness(source = "package main"): {
    wired: boolean;
    handlers: (() => void)[];
    states: string[];
    shown: string[];
    copied: () => string;
  } {
    const handlers: (() => void)[] = [];
    const states: string[] = [];
    const shown: string[] = [];
    let copied = "";
    const control: CopyControl = {
      source,
      setState: (state, label) => {
        states.push(state);
        shown.push(label);
      },
      onActivate: (handler) => {
        handlers.push(handler);
      },
    };
    const wired = wireCopyControl(control, {
      copyText: async (text) => {
        copied = text;
      },
      labels,
    });
    return { wired, handlers, states, shown, copied: () => copied };
  }

  it("copies the code source and confirms with feedback", async () => {
    const { wired, handlers, states, shown, copied } = copyHarness("package main // source");
    expect(wired).toBe(true);
    handlers[0]?.();
    await Promise.resolve();
    expect(copied()).toBe("package main // source");
    expect(states).toEqual(["copied"]);
    expect(shown).toEqual(["Copied"]);
  });

  it("announces failures without copying", async () => {
    const states: string[] = [];
    const shown: string[] = [];
    const handlers: (() => void)[] = [];
    const wired = wireCopyControl(
      {
        source: "x",
        setState: (state, label) => {
          states.push(state);
          shown.push(label);
        },
        onActivate: (handler) => {
          handlers.push(handler);
        },
      },
      {
        copyText: async () => {
          throw new Error("denied");
        },
        labels,
      },
    );
    expect(wired).toBe(true);
    handlers[0]?.();
    await Promise.resolve();
    await Promise.resolve();
    expect(states).toEqual(["failed"]);
    expect(shown).toEqual(["Copy failed"]);
  });

  it("reports a missing copy control without touching the clipboard", () => {
    let called = false;
    expect(
      wireCopyControl(null, {
        copyText: async () => {
          called = true;
        },
        labels,
      }),
    ).toBe(false);
    expect(called).toBe(false);
  });
});

describe("tab group wiring (P3 E5)", () => {
  it("shows exactly the selected panel and reports tab order", () => {
    expect(tabLabels("first,second", TAB_FIXTURE_COUNT)).toEqual(["first", "second"]);
    expect(tabLabels("", TAB_FIXTURE_COUNT)).toEqual(["Tab 1", "Tab 2"]);
    expect(nextTabIndex(1, TAB_FIXTURE_COUNT, 1)).toBe(0);
    expect(nextTabIndex(0, TAB_FIXTURE_COUNT, -1)).toBe(1);
    const { group, selected, activated, selections } = tabHarness(TAB_FIXTURE_COUNT);
    expect(wireTabGroup(group)).toBe(true);
    expect(selected).toEqual([true, false]);
    expect(activated).toEqual([0]);
    selections[0]?.(1);
    expect(selected.slice(INITIAL_TAB_SELECTION_EVENT_COUNT)).toEqual([false, true]);
    expect(activated).toEqual([0, 1]);
  });

  it("reports a missing or empty tab group without touching panels", () => {
    expect(wireTabGroup(null)).toBe(false);
    expect(
      wireTabGroup({
        labels: [],
        panels: [],
        setActive: () => {
          /* No-op. */
        },
        onSelect: () => {
          /* No-op. */
        },
      }),
    ).toBe(false);
  });
});

describe("theme toggle wiring (P3 E7)", () => {
  it("restores the saved preference and applies each choice with persistence", () => {
    const { wired, selections, applied, stored } = themeHarness("dark");
    expect(wired).toBe(true);
    expect(applied()).toBe("dark");
    selections[0]?.("system");
    expect(applied()).toBe("system");
    expect(stored()).toBe("system");
    selections[0]?.("light");
    expect(applied()).toBe("light");
    expect(stored()).toBe("light");
  });

  it("defaults to light and keeps the system preference", () => {
    expect(parseTheme(null)).toBe("light");
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("system")).toBe("system");
    expect(parseTheme("sepia")).toBe("light");
    const { applied } = themeHarness(null);
    expect(applied()).toBe("light");
  });

  it("resolves the system preference from the operating system", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
  });

  it("survives blocked storage without throwing", () => {
    let applied: ThemePreference = "light";
    const selections: ((preference: ThemePreference) => void)[] = [];
    expect(
      wireThemeToggle(
        {
          setPreference: (preference) => {
            applied = preference;
          },
          onSelect: (handler) => {
            selections.push(handler);
          },
        },
        {
          read: () => null,
          write: () => {
            throw new Error("blocked");
          },
        },
      ),
    ).toBe(true);
    selections[0]?.("dark");
    expect(applied).toBe("dark");
  });

  it("reports a missing toggle without touching storage", () => {
    let called = false;
    expect(
      wireThemeToggle(null, {
        read: () => {
          called = true;
          return null;
        },
        write: () => {
          called = true;
        },
      }),
    ).toBe(false);
    expect(called).toBe(false);
  });
});

describe("sidebar resize wiring (P3 E7)", () => {
  it("parses and clamps persisted widths within the 15%-35% band", () => {
    expect(parseSidebarWidth(null)).toBeNull();
    expect(parseSidebarWidth("240")).toBe(REQUESTED_DESKTOP_SIDEBAR_WIDTH_PX);
    expect(parseSidebarWidth("-10")).toBeNull();
    expect(parseSidebarWidth("huge")).toBeNull();
    expect(clampSidebarWidth(REQUESTED_DESKTOP_SIDEBAR_WIDTH_PX, DESKTOP_VIEWPORT_PX)).toBe(
      REQUESTED_DESKTOP_SIDEBAR_WIDTH_PX,
    );
    expect(clampSidebarWidth(TOO_NARROW_REQUEST_PX, DESKTOP_VIEWPORT_PX)).toBe(EXPECTED_DESKTOP_MIN_WIDTH_PX);
    expect(clampSidebarWidth(TOO_WIDE_REQUEST_PX, DESKTOP_VIEWPORT_PX)).toBe(EXPECTED_DESKTOP_MAX_WIDTH_PX);
    expect(clampSidebarWidth(REQUESTED_DESKTOP_SIDEBAR_WIDTH_PX, MOBILE_VIEWPORT_PX)).toBe(
      EXPECTED_MOBILE_CLAMPED_WIDTH_PX,
    );
    expect(clampSidebarWidth(TABLET_REQUEST_WIDTH_PX, TABLET_VIEWPORT_PX)).toBe(TABLET_REQUEST_WIDTH_PX);
  });

  it("restores the saved width and persists resizes", () => {
    const written = new Map<string, string>([["ayokoding-sidebar-width", "240"]]);
    let applied = 240;
    const resizes: ((next: number) => void)[] = [];
    const control: SidebarControl = {
      getWidth: () => applied,
      setWidth: (px) => {
        applied = px;
      },
      onResize: (handler) => {
        resizes.push(handler);
      },
    };
    expect(
      wireSidebarResize(control, () => DESKTOP_VIEWPORT_PX, {
        read: (key) => written.get(key) ?? null,
        write: (key, value) => {
          written.set(key, value);
        },
      }),
    ).toBe(true);
    expect(applied).toBe(REQUESTED_DESKTOP_SIDEBAR_WIDTH_PX);
    resizes[0]?.(RESIZED_SIDEBAR_WIDTH_PX);
    expect(applied).toBe(RESIZED_SIDEBAR_WIDTH_PX);
    expect(written.get("ayokoding-sidebar-width")).toBe("260");
    resizes[0]?.(TOO_WIDE_REQUEST_PX);
    expect(applied).toBe(EXPECTED_DESKTOP_MAX_WIDTH_PX);
  });

  it("reports a missing handle without touching storage", () => {
    let called = false;
    expect(
      wireSidebarResize(null, () => DESKTOP_VIEWPORT_PX, {
        read: () => {
          called = true;
          return null;
        },
        write: () => {
          called = true;
        },
      }),
    ).toBe(false);
    expect(called).toBe(false);
  });
});

describe("reset control wiring", () => {
  it("clears only the progress key, announces, and refocuses on confirm", () => {
    const { wired, removed, notices, focused } = harness(true);
    expect(wired).toBe(true);
    expect(removed).toEqual([PROGRESS_KEY]);
    expect(notices).toEqual(["Progress reset."]);
    expect(focused()).toBe(1);
  });

  it("asks the injected confirmation and announces the injected status text", () => {
    const asked: string[] = [];
    const notices: string[] = [];
    const removed: string[] = [];
    const labels = {
      confirm:
        "Atur ulang semua progres? Ini menghapus semua halaman yang sudah selesai di browser ini. Tindakan ini tidak bisa dibatalkan.",
      done: "Progres diatur ulang.",
    };
    wireResetControl(
      {
        focus: () => {
          // This fixture checks the injected messages. Another test observes refocusing.
        },
      },
      {
        setText: (message: string) => {
          notices.push(message);
        },
      },
      {
        confirmDialog: (message: string, settle: (confirmed: boolean) => void) => {
          asked.push(message);
          settle(true);
        },
        remove: (key: string) => {
          removed.push(key);
        },
        labels,
      },
    );
    expect(asked).toEqual([labels.confirm]);
    expect(notices).toEqual(["Progres diatur ulang."]);
    expect(removed).toEqual([PROGRESS_KEY]);
  });

  it("keeps the record and still refocuses on cancel", () => {
    let focused = 0;
    const removed: string[] = [];
    const wired = wireResetControl(
      {
        focus: () => {
          focused += 1;
        },
      },
      {
        setText: () => {
          throw new Error("must not announce on cancel");
        },
      },
      {
        confirmDialog: (_message: string, settle: (confirmed: boolean) => void) => {
          settle(false);
        },
        remove: (key: string) => {
          removed.push(key);
        },
        labels: { confirm: "Reset all learning progress in this browser?", done: "Progress reset." },
      },
    );
    expect(wired).toBe(true);
    expect(removed).toEqual([]);
    expect(focused).toBe(1);
  });

  it("reports a missing reset control without touching storage", () => {
    let called = false;
    expect(
      wireResetControl(null, null, {
        confirmDialog: (_message: string, settle: (confirmed: boolean) => void) => {
          called = true;
          settle(true);
        },
        remove: () => {
          called = true;
        },
        labels: { confirm: "Reset all learning progress in this browser?", done: "Progress reset." },
      }),
    ).toBe(false);
    expect(called).toBe(false);
  });
});

describe("unit coverage edges", () => {
  it("rejects non-object records without throwing", () => {
    expect(isValidRecord("nope")).toBe(false);
    expect(isValidRecord(null)).toBe(false);
    expect(isValidRecord(INVALID_PRIMITIVE_RECORD)).toBe(false);
  });

  it("falls back to empty for a well-formed but invalid record", () => {
    const storage = memoryStorage({ [PROGRESS_KEY]: '{"version":2,"completed":[]}' });
    expect(loadRecord(storage.read)).toEqual(emptyRecord());
  });

  it("refuses new completions once the record is full", () => {
    const full = {
      ...emptyRecord(),
      completed: Array.from({ length: MAX_COMPLETED_ENTRIES_FIXTURE }, () => "go-basics/x"),
    };
    const done = markComplete(full, "go-basics/new");
    expect(done.completed).toHaveLength(MAX_COMPLETED_ENTRIES_FIXTURE);
    expect(done.completed).not.toContain("go-basics/new");
  });

  it("notices only after the progress key is written", () => {
    const blocked = createBlockedStore();
    expect(blocked.notice()).toBe("");
    blocked.write("other-key", "1");
    expect(blocked.notice()).toBe("");
  });

  it("stays put when no tabs exist", () => {
    expect(nextTabIndex(0, 0, 1)).toBe(0);
    expect(nextTabIndex(OUT_OF_RANGE_TAB_INDEX, -1, -1)).toBe(0);
  });

  it("rejects zero and unsafe persisted widths", () => {
    expect(parseSidebarWidth("0")).toBeNull();
    expect(parseSidebarWidth("9007199254740993")).toBeNull();
  });
});

describe("courseStateLabel", () => {
  // The course landing's status word: the old summary's not started, in progress, or done (P6L-03, D42).
  const labels = { statusNotStarted: "Not started", statusInProgress: "In progress", statusDone: "Done" };

  it("reads the status word for each course state from the labels the block carries", () => {
    expect(courseStateLabel("not-started", labels)).toBe("Not started");
    expect(courseStateLabel("in-progress", labels)).toBe("In progress");
    expect(courseStateLabel("done", labels)).toBe("Done");
  });

  it("uses the Indonesian labels when the block carries them", () => {
    const id = { statusNotStarted: "Belum dimulai", statusInProgress: "Sedang berjalan", statusDone: "Selesai" };
    expect(courseStateLabel("in-progress", id)).toBe("Sedang berjalan");
  });
});

// The Continue card and the course start control (AYB-096 to AYB-100). The fixtures are the catalog the server hands the
// browser: each course with its page keys and links in order, and each path with every course it holds and its core.
const goBasics: ResumeCourse = {
  id: "go-basics",
  title: "Go Basics",
  href: "/en/learn/courses/go-basics",
  keys: ["setup", "hello-world"],
  hrefs: ["/en/learn/courses/go-basics/learning/setup", "/en/learn/courses/go-basics/learning/hello-world"],
};
const goWeb: ResumeCourse = {
  id: "go-web",
  title: "Go Web",
  href: "/en/learn/courses/go-web",
  keys: ["intro"],
  hrefs: ["/en/learn/courses/go-web/learning/intro"],
};
const extension: ResumeCourse = { id: "web", title: "Web", href: "/en/learn/courses/web", keys: [], hrefs: [] };
const backend: ResumePath = {
  id: "careers/x/backend",
  title: "Backend",
  href: "/en/learn/paths/careers/x/backend",
  members: [goBasics, goWeb, extension],
  core: [goBasics, goWeb],
};
const catalog = [goBasics, goWeb, extension];
const withRecord = (overrides: Partial<ProgressRecord>): ProgressRecord => ({ ...emptyRecord(), ...overrides });

describe("recordVisit (AYB-099)", () => {
  it("records the course and no path when the course is opened without one", () => {
    expect(recordVisit(emptyRecord(), "go-basics", "")).toEqual(withRecord({ lastCourse: "go-basics" }));
  });

  it("records the path the course was opened with", () => {
    expect(recordVisit(emptyRecord(), "go-basics", "careers/x/backend")).toEqual(
      withRecord({ lastCourse: "go-basics", lastPath: "careers/x/backend" }),
    );
  });

  it("keeps the remembered path while the same course is opened without one", () => {
    const before = withRecord({ lastCourse: "go-basics", lastPath: "careers/x/backend" });
    expect(recordVisit(before, "go-basics", "").lastPath).toBe("careers/x/backend");
  });

  it("clears the remembered path when another course is opened without one", () => {
    const before = withRecord({ lastCourse: "go-web", lastPath: "careers/x/backend" });
    expect(recordVisit(before, "go-basics", "")).toEqual(withRecord({ lastCourse: "go-basics" }));
  });

  it("leaves the completed pages and never mutates its input", () => {
    const before = withRecord({ completed: ["go-basics/setup"] });
    const after = recordVisit(before, "go-basics", "careers/x/backend");
    expect(after.completed).toEqual(["go-basics/setup"]);
    expect(before.lastCourse).toBe("");
  });
});

describe("withPath and courseNextHref (AYB-096, AYB-100)", () => {
  it("keeps a link unchanged without a path and adds the path to it with one", () => {
    expect(withPath("/en/learn/courses/go-basics", "")).toBe("/en/learn/courses/go-basics");
    expect(withPath("/en/learn/courses/go-basics", "careers/x/backend")).toBe(
      "/en/learn/courses/go-basics?path=careers/x/backend",
    );
  });

  it("opens the landing of a course the reader has not started", () => {
    expect(courseNextHref(emptyRecord(), goBasics)).toBe(goBasics.href);
  });

  it("opens the first unfinished page of a course in progress", () => {
    expect(courseNextHref(withRecord({ completed: ["go-basics/setup"] }), goBasics)).toBe(goBasics.hrefs[1]);
  });

  it("falls back to the landing when the next page link is missing from the catalog", () => {
    const incomplete = { ...goBasics, hrefs: [] };
    expect(courseNextHref(withRecord({ completed: ["go-basics/setup"] }), incomplete)).toBe(goBasics.href);
  });

  it("opens the landing of a finished course", () => {
    const done = withRecord({ completed: ["go-basics/setup", "go-basics/hello-world"] });
    expect(courseNextHref(done, goBasics)).toBe(goBasics.href);
  });

  it("opens the landing of a course with no listed page", () => {
    expect(courseNextHref(withRecord({ completed: ["web/x"] }), extension)).toBe(extension.href);
  });
});

describe("resumeView (AYB-096, AYB-097, AYB-098)", () => {
  it("is the start card when nothing is remembered", () => {
    expect(resumeView(emptyRecord(), [backend], catalog)).toEqual({ kind: "start" });
  });

  it("is the start card when the remembered course has no listed page", () => {
    expect(resumeView(withRecord({ lastCourse: "web" }), [], catalog)).toEqual({ kind: "start" });
  });

  it("is the start card when the remembered course is not in the catalog", () => {
    expect(resumeView(withRecord({ lastCourse: "retired" }), [], catalog)).toEqual({ kind: "start" });
  });

  it("names the remembered course and links to its next unfinished page with no path (course mode)", () => {
    const record = withRecord({ completed: ["go-basics/setup"], lastCourse: "go-basics" });
    expect(resumeView(record, [], catalog)).toEqual({
      kind: "course",
      name: "Go Basics",
      href: goBasics.hrefs[1],
    });
  });

  it("continues the remembered course inside its path, keeping the path (path mode)", () => {
    const record = withRecord({
      completed: ["go-basics/setup"],
      lastCourse: "go-basics",
      lastPath: "careers/x/backend",
    });
    expect(resumeView(record, [backend], catalog)).toEqual({
      kind: "path-next",
      name: "Backend",
      href: `${goBasics.hrefs[1]}?path=careers/x/backend`,
      mode: "continue",
      course: "Go Basics",
    });
  });

  it("moves to the next core course when the remembered one is finished", () => {
    const record = withRecord({
      completed: ["go-basics/setup", "go-basics/hello-world"],
      lastCourse: "go-basics",
      lastPath: "careers/x/backend",
    });
    expect(resumeView(record, [backend], catalog)).toEqual({
      kind: "path-next",
      name: "Backend",
      href: `${goWeb.href}?path=careers/x/backend`,
      mode: "continue",
      course: "Go Web",
    });
  });

  it("starts the first core course when the path has no progress yet", () => {
    const record = withRecord({ lastPath: "careers/x/backend" });
    expect(resumeView(record, [backend], catalog)).toEqual({
      kind: "path-next",
      name: "Backend",
      href: `${goBasics.href}?path=careers/x/backend`,
      mode: "start",
      course: "Go Basics",
    });
  });

  it("continues the path when progress sits in another course of the path", () => {
    const record = withRecord({ completed: ["go-web/intro"], lastPath: "careers/x/backend" });
    expect(resumeView(record, [backend], catalog)).toEqual({
      kind: "path-next",
      name: "Backend",
      href: `${goBasics.href}?path=careers/x/backend`,
      mode: "continue",
      course: "Go Basics",
    });
  });

  it("reports the core finished once every core course is done", () => {
    const record = withRecord({
      completed: ["go-basics/setup", "go-basics/hello-world", "go-web/intro"],
      lastCourse: "go-basics",
      lastPath: "careers/x/backend",
    });
    expect(resumeView(record, [backend], catalog)).toEqual({
      kind: "path-finished",
      name: "Backend",
      href: backend.href,
    });
  });

  it("reports a path with no core course as finished", () => {
    const record = withRecord({ lastPath: "careers/x/backend" });
    expect(resumeView(record, [{ ...backend, core: [] }], catalog)).toEqual({
      kind: "path-finished",
      name: "Backend",
      href: backend.href,
    });
  });

  it("ignores a remembered path that is not in the catalog", () => {
    const record = withRecord({
      completed: ["go-basics/setup"],
      lastCourse: "go-basics",
      lastPath: "careers/x/retired",
    });
    expect(resumeView(record, [backend], catalog)).toEqual({
      kind: "course",
      name: "Go Basics",
      href: goBasics.hrefs[1],
    });
  });

  it("treats a remembered course outside the path as no remembered course", () => {
    const record = withRecord({ completed: ["go-web/intro"], lastCourse: "retired", lastPath: "careers/x/backend" });
    expect(resumeView(record, [backend], catalog)).toEqual({
      kind: "path-next",
      name: "Backend",
      href: `${goBasics.href}?path=careers/x/backend`,
      mode: "continue",
      course: "Go Basics",
    });
  });
});

describe("courseStartAction (AYB-100)", () => {
  const pages: CoursePage[] = [
    { key: "setup", href: goBasics.hrefs[0] ?? "", title: "Setup" },
    { key: "hello-world", href: goBasics.hrefs[1] ?? "", title: "Hello World" },
  ];

  it("keeps the start control when the course has no listed page", () => {
    const record = withRecord({ completed: ["go-basics/setup"] });
    expect(courseStartAction(record, "go-basics", [])).toBeNull();
  });

  it("keeps the start control when the reader has no page of the course done", () => {
    expect(courseStartAction(emptyRecord(), "go-basics", pages)).toBeNull();
  });

  it("continues at the next unfinished page once some pages are done", () => {
    const record = withRecord({ completed: ["go-basics/setup"] });
    expect(courseStartAction(record, "go-basics", pages)).toEqual({
      kind: "continue",
      href: goBasics.hrefs[1],
      title: "Hello World",
    });
  });

  it("reviews the first page once every page is done", () => {
    const record = withRecord({ completed: ["go-basics/setup", "go-basics/hello-world"] });
    expect(courseStartAction(record, "go-basics", pages)).toEqual({ kind: "review", href: goBasics.hrefs[0] });
  });
});

// The ResetDialogLike type is the dialog shape the reset asker accepts.
type ResetDialogLike = NonNullable<Parameters<typeof resetDialogAsker>[0]>;

// The fakeDialog helper records the questions a reset dialog is asked and lets a test close it with a choice.
function fakeDialog(): { dialog: ResetDialogLike; opened: string[]; closeWith: (value: string) => void } {
  const opened: string[] = [];
  const listeners: (() => void)[] = [];
  let returned = "";
  return {
    dialog: {
      open: (question: string) => {
        opened.push(question);
      },
      onClose: (listener: () => void) => {
        listeners.push(listener);
      },
      choice: () => returned,
    },
    opened,
    closeWith: (value: string) => {
      returned = value;
      for (const listener of listeners) {
        listener();
      }
    },
  };
}

describe("reset dialog asker", () => {
  it("opens the question and settles true when the reader confirms", () => {
    const fake = fakeDialog();
    const settled: boolean[] = [];
    resetDialogAsker(fake.dialog)("Reset all learning progress in this browser?", (confirmed) => {
      settled.push(confirmed);
    });
    expect(fake.opened).toEqual(["Reset all learning progress in this browser?"]);
    fake.closeWith("confirm");
    expect(settled).toEqual([true]);
  });

  it("settles false when the dialog closes without a choice", () => {
    const fake = fakeDialog();
    const settled: boolean[] = [];
    resetDialogAsker(fake.dialog)("Question", (confirmed) => {
      settled.push(confirmed);
    });
    fake.closeWith("");
    expect(settled).toEqual([false]);
  });

  it("settles false when the dialog is missing", () => {
    const settled: boolean[] = [];
    resetDialogAsker(null)("Question", (confirmed) => {
      settled.push(confirmed);
    });
    expect(settled).toEqual([false]);
  });

  it("settles each question once, so a later close with no question pending does nothing", () => {
    const fake = fakeDialog();
    const settled: boolean[] = [];
    resetDialogAsker(fake.dialog)("Question", (confirmed) => {
      settled.push(confirmed);
    });
    fake.closeWith("confirm");
    fake.closeWith("confirm");
    expect(settled).toEqual([true]);
  });
});
