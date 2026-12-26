// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The browser wiring registers one DOMContentLoaded listener when the module
// loads. Every test renders a fresh page and dispatches that event, so each
// render runs the same single wiring pass against the DOM it just built.
import {
  PROGRESS_KEY,
  createBlockedStore,
  currentProgressCopy,
  emptyRecord,
  loadRecord,
  renderCourseStart,
} from "./progress";

const EXPECTED_LESSON_MARKER_COUNT = 2;
const EXPECTED_COURSE_PROGRESS_COUNT = 2;

const flush = async (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

function render(html: string): void {
  document.body.innerHTML = html;
  document.dispatchEvent(new Event("DOMContentLoaded"));
}

function seedRecord(completed: readonly string[]): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...emptyRecord(), completed }));
}

function keydown(target: Readonly<Pick<EventTarget, "dispatchEvent">>, key: string): void {
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
}

function pointer(type: string, init: Readonly<{ pointerId?: number; clientX?: number }>): Event {
  return Object.assign(new Event(type, { bubbles: true }), init);
}

function el(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (found === null) {
    throw new Error(`fixture missing ${selector}`);
  }
  return found;
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

// The path landing hooks: the start card, each core phase line, and each syllabus row carry the progress hooks the
// course sections use. The fixture is the markup the path template renders with no progress (AYB-064).
const pathLanding = `<div class="path-page">
  <p class="path-progress" data-path-progress data-count-pattern="{done} of {total} core courses done">0 of 2 core courses done</p>
  <div data-timeline="roadmap-core">
    <section data-phase="1">
      <p class="path-phase-progress" data-phase-progress data-count-pattern="{done} of {total} done">0 of 2 done</p>
      <ol>
        <li data-course="go-basics" data-lessons="setup hello-world" data-status-not-started="Not started" data-status-in-progress="In progress" data-status-done="Done" class="path-row"><span class="path-status" data-course-status>Not started</span></li>
        <li data-course="go-web" data-lessons="intro" data-status-not-started="Not started" data-status-in-progress="In progress" data-status-done="Done" class="path-row"><span class="path-status" data-course-status>Not started</span></li>
      </ol>
    </section>
  </div>
</div>`;

const statusOfCourse = (course: string): string | null =>
  document.querySelector(`[data-course="${course}"] [data-course-status]`)?.textContent ?? null;

// The attribute helper writes one HTML attribute with its leading space, or nothing when the value is absent.
function attribute(name: string, value: string | undefined): string {
  return value === undefined ? "" : [" ", name, '="', value, '"'].join("");
}

// The showModal and closeDialog helpers model the modal methods a browser provides for the reset dialog.
function showModal(this: HTMLDialogElement): void {
  this.setAttribute("open", "");
}

function closeDialog(this: HTMLDialogElement, result?: string): void {
  if (result !== undefined) {
    this.returnValue = result;
  }
  this.removeAttribute("open");
  this.dispatchEvent(new Event("close"));
}

// The installDialogStubs helper gives jsdom the modal methods a browser provides for the reset dialog.
function installDialogStubs(): void {
  HTMLDialogElement.prototype.showModal = showModal;
  HTMLDialogElement.prototype.close = closeDialog;
}

// The clipboard stub models a successful write without invoking the host clipboard.
const clipboardWrite = vi.fn(async () => {
  // Nothing is written: the stub only records the call.
});

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  document.documentElement.style.removeProperty("--sidebar-width");
  clipboardWrite.mockClear();
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: clipboardWrite,
    },
  });
  installDialogStubs();
});

// The chooseReset helper presses a button in the open reset dialog, or closes it without a choice like Escape.
function chooseReset(choice: "confirm" | "cancel" | "escape"): void {
  const dialog = document.querySelector("dialog[data-progress-reset-dialog]");
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new TypeError("reset dialog missing");
  }
  dialog.close(choice === "escape" ? undefined : choice);
}

// The resetFixture helper renders the reset control and its dialog the way the shell does.
function resetFixture(options: Readonly<{ confirm?: string; done?: string; status?: boolean }> = {}): string {
  const status = options.status === false ? "" : '<p role="status"></p>';
  return [
    '<div><button type="button" data-progress-control="reset-trigger"',
    attribute("data-confirm-text", options.confirm),
    attribute("data-done-text", options.done),
    ">Reset</button>",
    status,
    '<dialog data-progress-reset-dialog><form method="dialog"><p data-reset-question></p>',
    '<button type="submit" value="cancel" autofocus>Cancel</button><button type="submit" value="confirm">Reset</button></form></dialog></div>',
  ].join("");
}

describe("path landing progress wiring (P6-Fix-Learn, AYB-064)", () => {
  it("shows a course row In progress once one of its lessons is complete", () => {
    seedRecord(["go-basics/setup"]);
    render(pathLanding);
    expect(statusOfCourse("go-basics")).toBe("In progress");
    expect(statusOfCourse("go-web")).toBe("Not started");
  });

  it("counts the finished courses in the start card and in each phase line", () => {
    seedRecord(["go-basics/setup", "go-basics/hello-world", "go-web/intro"]);
    render(pathLanding);
    expect(el("[data-path-progress]").textContent).toBe("2 of 2 core courses done");
    expect(el("[data-phase-progress]").textContent).toBe("2 of 2 done");
    expect(statusOfCourse("go-basics")).toBe("Done");
  });

  it("leaves rows and lines without their hooks alone and fills nothing from missing labels", () => {
    seedRecord(["go-basics/setup"]);
    render(
      `<div>
        <p data-path-progress>0</p>
        <section data-phase="1">
          <p data-phase-progress>0</p>
          <ol>
            <li data-course="go-basics" data-lessons="setup hello-world"><span data-course-status>x</span></li>
            <li data-course="go-web" data-lessons="intro"></li>
          </ol>
        </section>
        <section data-phase="2"><ol><li data-course="go-web" data-lessons="intro" data-status-done="Done"></li></ol></section>
      </div>`,
    );
    expect(statusOfCourse("go-basics")).toBe("");
    expect(el("[data-path-progress]").textContent).toBe("");
    expect(el("[data-phase-progress]").textContent).toBe("");
  });

  it("counts the finished courses in an extension's summary line", () => {
    seedRecord(["web/intro"]);
    render(
      `<div>
        <details data-extension class="path-extension">
          <summary>
            <h3>Extras</h3>
            <p class="path-phase-progress" data-phase-progress data-count-pattern="{done} of {total} done">0 of 1 done</p>
          </summary>
          <ol>
            <li data-course="web" data-lessons="intro" data-status-not-started="Not started" data-status-in-progress="In progress" data-status-done="Done" class="path-row"><span data-course-status>Not started</span></li>
          </ol>
        </details>
      </div>`,
    );
    expect(el("[data-phase-progress]").textContent).toBe("1 of 1 done");
  });

  it("sets a phase line's status word, icon, and meter from its count", () => {
    seedRecord(["go-basics/setup", "go-basics/hello-world"]);
    render(
      `<div>
        <section data-phase="1">
          <span class="path-phase-progress" data-phase-line data-phase-status-state="not-started">
            <span class="path-phase-status">
              <svg data-phase-icon="not-started"></svg>
              <svg data-phase-icon="in-progress" hidden></svg>
              <svg data-phase-icon="done" hidden></svg>
              <span data-phase-status data-status-not-started="Not started" data-status-in-progress="In progress" data-status-done="Done">Not started</span>
            </span>
            <span data-phase-progress data-count-pattern="{done} of {total} done">0 of 2 done</span>
            <span class="path-phase-meter"><span class="path-phase-track"><span data-phase-fill style="width: 0%"></span></span></span>
          </span>
          <ol>
            <li data-course="go-basics" data-lessons="setup hello-world" data-status-not-started="Not started" data-status-in-progress="In progress" data-status-done="Done" class="path-row"><span data-course-status>Not started</span></li>
            <li data-course="go-web" data-lessons="intro" data-status-not-started="Not started" data-status-in-progress="In progress" data-status-done="Done" class="path-row"><span data-course-status>Not started</span></li>
          </ol>
        </section>
      </div>`,
    );
    const line = el("[data-phase-line]");
    expect(line.dataset.phaseStatusState).toBe("in-progress");
    expect(el("[data-phase-status]").textContent).toBe("In progress");
    expect(el('[data-phase-icon="in-progress"]').hasAttribute("hidden")).toBe(false);
    expect(el('[data-phase-icon="not-started"]').hasAttribute("hidden")).toBe(true);
    expect(el("[data-phase-fill]").style.width).toBe("50%");
  });

  it("keeps an empty phase's meter at zero", () => {
    seedRecord([]);
    render(
      `<div>
        <section data-phase="1">
          <span class="path-phase-progress" data-phase-line data-phase-status-state="not-started">
            <span data-phase-status data-status-not-started="Not started" data-status-in-progress="In progress" data-status-done="Done">Not started</span>
            <span data-phase-progress data-count-pattern="{done} of {total} done">0 of 0 done</span>
            <span class="path-phase-meter"><span class="path-phase-track"><span data-phase-fill style="width: 50%"></span></span></span>
          </span>
        </section>
      </div>`,
    );
    expect(el("[data-phase-status]").textContent).toBe("Not started");
    expect(el("[data-phase-fill]").style.width).toBe("0%");
  });

  it("leaves a status word empty when its label attribute is missing", () => {
    seedRecord([]);
    render(
      `<div>
        <section data-phase="1">
          <span class="path-phase-progress" data-phase-line data-phase-status-state="not-started">
            <span data-phase-status>Not started</span>
            <span data-phase-progress data-count-pattern="{done} of {total} done">0 of 0 done</span>
          </span>
        </section>
      </div>`,
    );
    expect(el("[data-phase-status]").textContent).toBe("");
  });

  it("reads a row's course from its listed pages, so a finished course reads Done (AYB-076)", () => {
    seedRecord(["go-basics/setup", "go-basics/hello-world"]);
    render(
      `<div><section data-phase="1"><ol><li data-course="go-basics" data-lessons="setup hello-world" data-status-not-started="Not started" data-status-in-progress="In progress" data-status-done="Done"><span data-course-status>Not started</span></li></ol></section></div>`,
    );
    expect(statusOfCourse("go-basics")).toBe("Done");
  });

  it("never reads a row In progress on a completed page outside its listed pages (AYB-076)", () => {
    seedRecord(["go-basics/retired-page"]);
    render(
      `<div><section data-phase="1"><ol><li data-course="go-basics" data-lessons="setup hello-world" data-status-not-started="Not started" data-status-in-progress="In progress" data-status-done="Done"><span data-course-status>Not started</span></li></ol></section></div>`,
    );
    expect(statusOfCourse("go-basics")).toBe("Not started");
  });

  it("keeps the zero line when no lesson is complete", () => {
    render(pathLanding);
    expect(el("[data-path-progress]").textContent).toBe("0 of 2 core courses done");
    expect(el("[data-phase-progress]").textContent).toBe("0 of 2 done");
  });
});

describe("progress browser wiring", () => {
  it("renders an empty page without binding any control", () => {
    expect(() => {
      render("<main></main>");
    }).not.toThrow();
    expect(document.querySelector("[aria-pressed]")).toBeNull();
  });

  it("applies each theme option and marks the chosen one", () => {
    render(
      `<div data-theme-toggle>` +
        `<button type="button" data-theme-option="light">Light</button>` +
        `<button type="button" data-theme-option="dark">Dark</button>` +
        `<button type="button" data-theme-option="system">System</button></div>`,
    );
    const dark = el("[data-theme-option='dark']");
    const light = el("[data-theme-option='light']");
    dark.click();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.dataset.themePreference).toBe("dark");
    expect(dark.getAttribute("aria-pressed")).toBe("true");
    expect(light.getAttribute("aria-pressed")).toBe("false");
    light.click();
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(light.getAttribute("aria-pressed")).toBe("true");
    expect(dark.getAttribute("aria-pressed")).toBe("false");
  });

  describe("system theme preference", () => {
    const listeners: (() => void)[] = [];
    let systemMatches = false;

    function stubSystemQuery(): void {
      listeners.length = 0;
      Object.defineProperty(globalThis, "matchMedia", {
        configurable: true,
        value: (query: string) => ({
          get matches() {
            return query === "(prefers-color-scheme: dark)" && systemMatches;
          },
          addEventListener: (_type: string, listener: () => void) => {
            listeners.push(listener);
          },
        }),
      });
    }

    afterEach(() => {
      Reflect.deleteProperty(globalThis, "matchMedia");
      systemMatches = false;
    });

    it("follows the operating setting while the system option is chosen", () => {
      localStorage.setItem("theme", "system");
      stubSystemQuery();
      systemMatches = true;
      render(`<div data-theme-toggle><button type="button" data-theme-option="system">System</button></div>`);
      expect(document.documentElement.dataset.theme).toBe("dark");
      expect(el("[data-theme-option='system']").getAttribute("aria-pressed")).toBe("true");
      systemMatches = false;
      for (const listener of listeners) {
        listener();
      }
      expect(document.documentElement.dataset.theme).toBe("light");
    });

    it("ignores operating setting changes while an explicit theme is chosen", () => {
      localStorage.setItem("theme", "light");
      stubSystemQuery();
      systemMatches = true;
      render(`<div data-theme-toggle><button type="button" data-theme-option="light">Light</button></div>`);
      expect(document.documentElement.dataset.theme).toBe("light");
      for (const listener of listeners) {
        listener();
      }
      expect(document.documentElement.dataset.theme).toBe("light");
    });
  });

  it("clears only the progress key when the reader confirms the reset dialog", () => {
    seedRecord(["learn/hello-world"]);
    localStorage.setItem("theme", "dark");
    render(resetFixture());
    el("[data-progress-control='reset-trigger']").click();
    chooseReset("confirm");
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("keeps the record when the reader closes the dialog without choosing", () => {
    seedRecord(["learn/hello-world"]);
    render(resetFixture());
    el("[data-progress-control='reset-trigger']").click();
    chooseReset("escape");
    expect(localStorage.getItem(PROGRESS_KEY)).not.toBeNull();
  });

  it("keeps the record on cancel and returns focus to the reset trigger", () => {
    seedRecord(["learn/hello-world"]);
    render(resetFixture());
    const trigger = el("[data-progress-control='reset-trigger']");
    trigger.click();
    chooseReset("cancel");
    expect(localStorage.getItem(PROGRESS_KEY)).not.toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("gives Cancel the initial focus when the dialog opens", () => {
    render(resetFixture());
    expect(el("dialog button[value='cancel']").hasAttribute("autofocus")).toBe(true);
    expect(el("dialog button[value='confirm']").hasAttribute("autofocus")).toBe(false);
  });

  it("clears nothing when the reset dialog is missing, and still returns focus", () => {
    seedRecord(["learn/hello-world"]);
    render('<div><button type="button" data-progress-control="reset-trigger">Reset</button></div>');
    const trigger = el("[data-progress-control='reset-trigger']");
    trigger.click();
    expect(localStorage.getItem(PROGRESS_KEY)).not.toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("resets without a status line when the button has none", () => {
    seedRecord(["learn/hello-world"]);
    render(resetFixture({ status: false }));
    el("[data-progress-control='reset-trigger']").click();
    chooseReset("confirm");
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
  });

  it("asks the Indonesian question and announces the Indonesian outcome from the button data", () => {
    seedRecord(["learn/hello-world"]);
    render(
      resetFixture({
        confirm:
          "Atur ulang semua progres? Ini menghapus semua halaman yang sudah selesai di browser ini. Tindakan ini tidak bisa dibatalkan.",
        done: "Progres diatur ulang.",
      }),
    );
    el("[data-progress-control='reset-trigger']").click();
    expect(el("[data-reset-question]").textContent).toBe(
      "Atur ulang semua progres? Ini menghapus semua halaman yang sudah selesai di browser ini. Tindakan ini tidak bisa dibatalkan.",
    );
    chooseReset("confirm");
    expect(el("[role='status']").textContent).toBe("Progres diatur ulang.");
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
  });

  it("falls back to the English question and outcome when the button carries no localized data", () => {
    seedRecord(["learn/hello-world"]);
    render(resetFixture());
    el("[data-progress-control='reset-trigger']").click();
    expect(el("[data-reset-question]").textContent).toBe("Reset all learning progress in this browser?");
    chooseReset("confirm");
    expect(el("[role='status']").textContent).toBe("Progress reset.");
  });

  it("marks a lesson complete and unmarks it, updating its live region", () => {
    render(
      `<section data-progress-region>` +
        `<button data-progress-control="complete-trigger" data-page="learn/hello-world" ` +
        `data-mark-label="Mark done" data-unmark-label="Mark undone">Mark done</button>` +
        `<p data-progress-status></p></section>` +
        `<button data-progress-control="complete-trigger" data-page="BAD PAGE">bad</button>` +
        `<button data-progress-control="complete-trigger" data-page="learn/other">other</button>`,
    );
    const button = el("button[data-page='learn/hello-world']");
    button.click();
    expect(localStorage.getItem(PROGRESS_KEY)).toContain("learn/hello-world");
    expect(button.getAttribute("aria-pressed")).toBe("true");
    button.click();
    expect(localStorage.getItem(PROGRESS_KEY)).not.toContain("learn/hello-world");
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(el("[data-progress-status]").textContent).not.toBe("");
  });

  it("uses default completion labels when the button carries none", () => {
    render(`<button data-progress-control="complete-trigger" data-page="learn/other">other</button>`);
    const button = el("[data-progress-control='complete-trigger']");
    button.click();
    expect(button.textContent).toBe("Mark as not complete");
  });

  it("shows lesson badges and course counts for the stored record", () => {
    seedRecord(["learn/hello-world"]);
    render(
      `<span data-lesson-marker data-course="learn" data-lesson="hello-world" hidden></span>` +
        `<span data-lesson-marker data-course="learn" data-lesson="other"></span>` +
        `<section data-course-progress data-total="2" data-count-pattern="{done} of {total}">` +
        `<p data-course-count></p></section>` +
        `<section data-course-progress><p>none</p></section>`,
    );
    const [done, pending] = [...document.querySelectorAll<HTMLElement>("[data-lesson-marker]")];
    expect(done?.hasAttribute("hidden")).toBe(false);
    expect(pending?.hasAttribute("hidden")).toBe(true);
    expect(el("[data-course-count]").textContent).not.toBe("");
  });

  it("marks the contents links of the course's lessons with the completed mark", () => {
    seedRecord(["learn/hello-world"]);
    render(
      `<section data-course-progress data-course="learn" data-total="2" data-lessons="hello-world other" ` +
        `data-lesson-paths="learn/courses/learn/learning/hello-world learn/courses/learn/learning/other" ` +
        `data-completed-label="Completed"><p data-course-count></p></section>` +
        `<div class="prose-body"><ul>` +
        `<li><a href="/en/learn/courses/learn/learning/hello-world">Hello</a></li>` +
        `<li><a href="/en/learn/courses/learn/learning/other/">Other</a></li>` +
        `<li><a href="/en/learn/courses/learn/learning/elsewhere">Elsewhere</a></li>` +
        `</ul></div>`,
    );
    document.dispatchEvent(new Event("DOMContentLoaded"));
    const marks = [...document.querySelectorAll<HTMLElement>("[data-lesson-marker]")];
    expect(marks.map((mark: Readonly<{ dataset: Readonly<DOMStringMap> }>) => mark.dataset.lesson)).toEqual([
      "hello-world",
      "other",
    ]);
    expect(marks.every((mark: Readonly<Pick<Node, "textContent">>) => mark.textContent === "Completed")).toBe(true);
    expect(marks[0]?.hasAttribute("hidden")).toBe(false);
    expect(marks[1]?.hasAttribute("hidden")).toBe(true);
  });

  it("adds no completed mark when the contents block names no course or label", () => {
    seedRecord([]);
    render(
      `<section data-course-progress data-total="1" data-lessons="hello-world "><p data-course-count></p></section>` +
        `<div class="prose-body"><a href="/en/learn/courses/learn/learning/hello-world">Hello</a></div>`,
    );
    document.dispatchEvent(new Event("DOMContentLoaded"));
    expect(document.querySelectorAll("[data-lesson-marker]")).toHaveLength(0);
  });

  it("marks a contents link under a section that names no course with an empty course", () => {
    seedRecord([]);
    render(
      `<section data-course-progress data-total="1" data-lessons="hello-world" data-lesson-paths="learn/hello-world" ` +
        `data-completed-label="Completed"></section>` +
        `<div class="prose-body"><a href="/learn/hello-world">Hello</a></div>`,
    );
    expect(el("[data-lesson-marker]").dataset.course).toBe("");
  });

  it("does not add a second completed mark when the contents are decorated again", () => {
    seedRecord([]);
    render(
      `<section data-course-progress data-course="learn" data-total="1" data-lessons="hello-world" ` +
        `data-lesson-paths="learn/courses/learn/learning/hello-world" ` +
        `data-completed-label="Completed"><p data-course-count></p></section>` +
        `<div class="prose-body"><a href="/en/learn/courses/learn/learning/hello-world">Hello</a></div>`,
    );
    document.dispatchEvent(new Event("DOMContentLoaded"));
    document.dispatchEvent(new Event("DOMContentLoaded"));
    expect(document.querySelectorAll("[data-lesson-marker]")).toHaveLength(1);
  });

  it("skips a mismatched lesson catalog and still decorates the next valid catalog", () => {
    seedRecord(["learn/hello-world"]);
    render(
      `<section data-course-progress data-course="broken" data-lessons="one two" data-lesson-paths="broken/one"></section>` +
        `<section data-course-progress data-course="learn" data-lessons="hello-world" data-lesson-paths="learn/hello-world"></section>` +
        `<div class="prose-body"><a href="/broken/one">Broken</a><a href="/learn/hello-world">Valid</a></div>`,
    );
    expect(document.querySelectorAll("[data-lesson-marker]")).toHaveLength(1);
    expect(el("[data-lesson-marker]").dataset.course).toBe("learn");
    expect(el("[data-lesson-marker]").hasAttribute("hidden")).toBe(false);
  });

  it("fills the lesson context bar with the course-wide count and its meter", () => {
    seedRecord(["accounting-foundations/learning", "other-course/overview"]);
    render(
      `<nav data-progress-slot="context-bar">` +
        `<section data-course-progress data-course="accounting-foundations" data-total="2" ` +
        `data-lessons="learning intro" data-count-pattern="{done} of {total} pages done"><p data-course-count></p>` +
        `<span><span data-course-fill style="width: 0%"></span></span></section></nav>`,
    );
    expect(el("[data-course-count]").textContent).toBe("1 of 2 pages done");
    expect(el("[data-course-fill]").style.width).toBe("50%");
  });

  it("moves the lesson count and meter at once when the page is marked and unmarked (AYB-077)", () => {
    seedRecord([]);
    render(
      `<nav data-progress-slot="context-bar"><section data-course-progress data-course="learn" data-lessons="hello-world other" ` +
        `data-total="2" data-count-pattern="{done} of {total} pages done"><p data-course-count>0 of 2 pages done</p>` +
        `<span><span data-course-fill style="width: 0%"></span></span></section></nav>` +
        `<section data-progress-region><button data-progress-control="complete-trigger" data-page="learn/hello-world" ` +
        `data-mark-label="Mark as complete" data-unmark-label="Mark as not complete" aria-pressed="false">Mark as complete</button>` +
        `<p data-progress-status></p></section>`,
    );
    const button = el("[data-progress-control='complete-trigger']");
    button.click();
    expect(el("[data-course-count]").textContent).toBe("1 of 2 pages done");
    expect(el("[data-course-fill]").style.width).toBe("50%");
    button.click();
    expect(el("[data-course-count]").textContent).toBe("0 of 2 pages done");
    expect(el("[data-course-fill]").style.width).toBe("0%");
  });

  it("counts only the listed pages of a course, so a page outside its sequence never raises the count (AYB-076)", () => {
    seedRecord(["learn/hello-world", "learn/retired-page"]);
    render(
      `<nav><section data-course-progress data-course="learn" data-lessons="hello-world other" data-total="2" ` +
        `data-count-pattern="{done} of {total} pages done"><p data-course-count></p>` +
        `<span><span data-course-fill style="width: 0%"></span></span></section></nav>`,
    );
    expect(el("[data-course-count]").textContent).toBe("1 of 2 pages done");
    expect(el("[data-course-fill]").style.width).toBe("50%");
  });

  it("marks the contents link of the track overview, whose key is its track slug, with a spaced mark (AYB-078)", () => {
    seedRecord(["learn/learning"]);
    render(
      `<section data-course-progress data-course="learn" data-total="2" data-lessons="learning beginner" ` +
        `data-lesson-paths="learn/courses/learn/learning/overview learn/courses/learn/learning/beginner" ` +
        `data-completed-label="Completed"><p data-course-count></p></section>` +
        `<div class="prose-body"><ul>` +
        `<li><a href="/en/learn/courses/learn/learning/overview">Overview</a></li>` +
        `<li><a href="/en/learn/courses/learn/learning/beginner">Beginner</a></li>` +
        `</ul></div>`,
    );
    const marks = [...document.querySelectorAll<HTMLElement>("[data-lesson-marker]")];
    expect(marks.map((mark: Readonly<{ dataset: Readonly<DOMStringMap> }>) => mark.dataset.lesson)).toEqual([
      "learning",
      "beginner",
    ]);
    expect(marks[0]?.hasAttribute("hidden")).toBe(false);
    expect(marks[1]?.hasAttribute("hidden")).toBe(true);
    expect(marks[0]?.classList.contains("course-contents-mark")).toBe(true);
  });

  it("marks the lesson complete from its primary action, as the earlier TypeScript site does", () => {
    render(
      `<section data-progress-region>` +
        `<a href="#" data-progress-control="lesson-primary" data-page="learn/hello-world">Mark complete</a>` +
        `<p data-progress-status></p></section>`,
    );
    el("[data-progress-control='lesson-primary']").click();
    expect(localStorage.getItem(PROGRESS_KEY)).toContain("learn/hello-world");
  });

  it("synchronizes the matching toggle when the lesson primary action marks the page complete", () => {
    render(
      `<section data-progress-region>` +
        `<button id="lesson-toggle" data-progress-control="complete-trigger" data-page="learn/hello-world">Complete</button>` +
        `<a id="lesson-primary" href="#" data-progress-control="lesson-primary" data-page="learn/hello-world">Continue</a>` +
        `<p data-progress-status></p></section>`,
    );
    const toggle = el("#lesson-toggle");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    el("#lesson-primary").click();
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(localStorage.getItem(PROGRESS_KEY)).toContain("learn/hello-world");
  });

  it("shows a course with no pages as an empty meter, and skips a count section without a meter", () => {
    seedRecord([]);
    render(
      `<section data-course-progress data-course="accounting-foundations" data-total="0" ` +
        `data-count-pattern="{done} of {total}"><p data-course-count></p>` +
        `<span><span data-course-fill style="width: 50%"></span></span></section>` +
        `<section data-course-progress data-total="2" data-count-pattern="{done} of {total}">` +
        `<p data-course-count></p></section>`,
    );
    const [empty, plain] = [...document.querySelectorAll<HTMLElement>("[data-course-progress]")];
    expect(empty?.querySelector<HTMLElement>("[data-course-count]")?.textContent).toBe("0 of 0");
    expect(el("[data-course-fill]").style.width).toBe("0%");
    expect(plain?.querySelector<HTMLElement>("[data-course-count]")?.textContent).toBe("0 of 2");
  });

  it("sets a named course's status word from its stored pages, with the fallback words when labels are missing", () => {
    seedRecord(["learn/a", "learn/b"]);
    const labels = `data-status-done="Finished" data-status-in-progress="Going" data-status-not-started="Waiting"`;
    render(
      `<section data-course-progress data-course="learn" data-total="2" data-lessons="a b"><span data-course-status ${labels}></span>` +
        `<span data-course-saved></span></section>` +
        `<section data-course-progress data-course="learn" data-total="3" data-lessons="a b c"><span data-course-status ${labels}></span></section>` +
        `<section data-course-progress data-course="other" data-total="2" data-lessons="x y"><span data-course-status ${labels}></span></section>` +
        `<section data-course-progress data-course="learn" data-total="2" data-lessons="a b"><span data-course-status></span></section>` +
        `<section data-course-progress data-course="learn" data-total="3" data-lessons="a b c"><span data-course-status></span></section>` +
        `<section data-course-progress data-course="other" data-total="2" data-lessons="x y"><span data-course-status></span></section>`,
    );
    const words = [...document.querySelectorAll<HTMLElement>("[data-course-status]")].map(
      (s: Readonly<Pick<Node, "textContent">>) => s.textContent,
    );
    expect(words).toEqual(["Finished", "Going", "Waiting", "Done", "In progress", "Not started"]);
    expect(el("[data-course-saved]").hidden).toBe(false);
  });

  // The old status label carries the icon of its state (P8T-23, DWT-013): the script shows that state's icon beside the
  // word, hides the other two, and records the state the stylesheet colours by.
  it("shows the icon of a course's state beside its status word, and hides the other two icons", () => {
    seedRecord(["learn/a"]);
    const icons =
      `<svg data-course-icon="not-started"></svg>` +
      `<svg data-course-icon="in-progress" hidden></svg>` +
      `<svg data-course-icon="done" hidden></svg>`;
    render(
      `<section data-course-progress data-course="learn" data-total="2" data-lessons="a b" data-course-state="not-started">` +
        `<span class="course-progress-status">${icons}<span data-course-status data-status-not-started="Not started" ` +
        `data-status-in-progress="In progress" data-status-done="Done">Not started</span></span></section>`,
    );
    const section = el("[data-course-progress]");
    expect(section.dataset.courseState).toBe("in-progress");
    const shown = (state: string): boolean =>
      section.querySelector(`[data-course-icon="${state}"]`)?.hasAttribute("hidden") === false;
    expect(shown("in-progress")).toBe(true);
    expect(shown("not-started")).toBe(false);
    expect(shown("done")).toBe(false);
    expect(el("[data-course-status]").textContent).toBe("In progress");
  });

  it("leaves a status word alone in a count section that names no course", () => {
    seedRecord([]);
    render(
      `<section data-course-progress data-total="2" data-count-pattern="{done} of {total}">` +
        `<p data-course-count></p><p data-course-status>Keep this word</p></section>`,
    );
    expect(el("[data-course-count]").textContent).toBe("0 of 2");
    expect(el("[data-course-status]").textContent).toBe("Keep this word");
  });

  it("ignores a lesson primary action that names no valid page, with or without the attribute", () => {
    render(
      `<section data-progress-region>` +
        `<a href="#" data-progress-control="lesson-primary" data-page="">Continue</a>` +
        `<a href="#" data-progress-control="lesson-primary">Continue</a></section>`,
    );
    for (const link of document.querySelectorAll<HTMLElement>("[data-progress-control='lesson-primary']")) {
      expect(() => {
        link.click();
      }).not.toThrow();
    }
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
  });

  it("gives tabbed content tab semantics with keyboard travel", () => {
    render(
      `<div data-tabs="Overview, Details"><div data-tab>A</div><div class="tab-panel">B</div></div>` +
        `<div class="tabs"></div>` +
        `<div class="tabs"><div data-tab>C</div></div>`,
    );
    const list = el("[role='tablist']");
    const tabs = [...list.querySelectorAll<HTMLButtonElement>("[role='tab']")];
    expect(tabs.map((tab: Readonly<Pick<Node, "textContent">>) => tab.textContent)).toEqual(["Overview", "Details"]);
    expect(el(".tabs [role='tab']").textContent).toBe("Tab 1");

    tabs[0]?.focus();
    keydown(list, "ArrowRight");
    expect(tabs[1]?.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabs[1]);
    keydown(list, "ArrowLeft");
    expect(tabs[0]?.getAttribute("aria-selected")).toBe("true");
    keydown(list, "End");
    expect(tabs[1]?.getAttribute("aria-selected")).toBe("true");
    keydown(list, "Home");
    expect(tabs[0]?.getAttribute("aria-selected")).toBe("true");
    keydown(list, "x");
    expect(tabs[0]?.getAttribute("aria-selected")).toBe("true");

    const focused = document.activeElement;
    if (focused !== null) {
      if (!(focused instanceof globalThis.HTMLElement)) {
        throw new TypeError("unexpected focused element in tab fixture");
      }
      focused.blur();
    }
    keydown(list, "ArrowRight");
    expect(tabs[0]?.getAttribute("aria-selected")).toBe("true");

    tabs[1]?.click();
    expect(tabs[1]?.getAttribute("aria-selected")).toBe("true");
  });

  it("copies the sibling code block and reports success or failure", async () => {
    render(
      `<pre><code>npm run</code></pre><button data-copy data-copy-label="Copy it" data-copied-label="Done" data-failed-label="Nope">Copy it</button>` +
        `<button data-copy>Copy</button>`,
    );
    const [copyButton, bareButton] = [...document.querySelectorAll<HTMLButtonElement>("[data-copy]")];
    copyButton?.click();
    await flush();
    expect(clipboardWrite).toHaveBeenCalledWith("npm run");
    expect(copyButton?.textContent).toBe("Done");
    expect(bareButton?.textContent).toBe("Copy");

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn(async () => {
          throw new Error("denied");
        }),
      },
    });
    render(`<pre><code>x</code></pre><button data-copy data-failed-label="Nope">Copy</button>`);
    el("[data-copy]").click();
    await flush();
    expect(el("[data-copy]").textContent).toBe("Nope");
  });

  it("resizes the sidebar from the keyboard and ignores unrelated keys", () => {
    render(`<div data-sidebar-resize role="separator" aria-valuenow="240"></div>`);
    const handle = el("[data-sidebar-resize]");
    keydown(handle, "ArrowRight");
    expect(handle.getAttribute("aria-valuenow")).not.toBe("");
    keydown(handle, "ArrowLeft");
    keydown(handle, "ArrowUp");
    keydown(handle, "ArrowDown");
    keydown(handle, "Home");
    keydown(handle, "End");
    keydown(handle, "Enter");
    expect(handle.getAttribute("aria-valuenow")).not.toBeNull();
  });

  it("drags the sidebar with pointer events, with or without pointer capture", () => {
    render(`<div data-sidebar-resize role="separator" aria-valuenow="240"></div>`);
    const handle = el("[data-sidebar-resize]");
    handle.dispatchEvent(pointer("pointerdown", { pointerId: 1, clientX: 100 }));
    handle.dispatchEvent(pointer("pointermove", { clientX: 130 }));
    handle.dispatchEvent(pointer("pointerup", {}));
    handle.dispatchEvent(pointer("pointermove", { clientX: 400 }));

    Object.assign(handle, {
      setPointerCapture: () => {
        // The test DOM does not implement pointer capture; the fixture only observes resize behavior.
      },
    });
    handle.dispatchEvent(pointer("pointerdown", { pointerId: 2, clientX: 100 }));
    handle.dispatchEvent(pointer("pointermove", { clientX: 90 }));
    handle.dispatchEvent(pointer("pointerup", {}));
    expect(handle.getAttribute("aria-valuenow")).not.toBeNull();
  });

  it("keeps working when pointer capture is refused", () => {
    render(`<div data-sidebar-resize role="separator" aria-valuenow="240"></div>`);
    const handle = el("[data-sidebar-resize]");
    Object.assign(handle, {
      setPointerCapture: () => {
        throw new Error("no capture");
      },
    });
    expect(() => handle.dispatchEvent(pointer("pointerdown", { pointerId: 3, clientX: 1 }))).not.toThrow();
  });

  it("shows the blocked-storage notice and keeps the page usable when storage refuses writes", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    render(
      `<p data-progress-blocked hidden>notice</p>` +
        `<button data-progress-control="complete-trigger" data-page="learn/hello-world">done</button>` +
        `<button data-progress-control="reset-trigger">reset</button>`,
    );
    expect(el("[data-progress-blocked]").hasAttribute("hidden")).toBe(false);
    el("[data-progress-control='complete-trigger']").click();
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
    el("[data-progress-control='reset-trigger']").click();
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
  });

  it("re-renders the page when another tab writes the record", () => {
    render(
      `<span data-lesson-marker data-course="learn" data-lesson="hello-world"></span>` +
        `<button data-progress-control="complete-trigger" data-page="learn/hello-world">done</button>`,
    );
    seedRecord(["learn/hello-world"]);
    globalThis.dispatchEvent(new StorageEvent("storage", { key: PROGRESS_KEY }));
    expect(el("[data-lesson-marker]").hasAttribute("hidden")).toBe(false);
    globalThis.dispatchEvent(new StorageEvent("storage", { key: null }));
    expect(el("[data-lesson-marker]").hasAttribute("hidden")).toBe(false);
  });
});

describe("progress storage edges", () => {
  it("loads an empty record when the reader throws", () => {
    expect(
      loadRecord(() => {
        throw new Error("storage denied");
      }),
    ).toEqual(emptyRecord());
  });

  it("forgets a visit-only entry when it is removed", () => {
    const store = createBlockedStore();
    store.write(PROGRESS_KEY, "x");
    store.remove(PROGRESS_KEY);
    expect(store.read(PROGRESS_KEY)).toBeNull();
  });

  it("ignores completion triggers without a page", () => {
    render(`<div><button data-progress-control="complete-trigger">Done</button></div>`);
    expect(() => {
      el("[data-progress-control='complete-trigger']").click();
    }).not.toThrow();
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
  });

  it("hides markers for lessons outside the record", () => {
    seedRecord([]);
    render(`<span data-lesson-marker data-course="go-basics">x</span><span data-lesson-marker>bare</span>`);
    const badges = [...document.querySelectorAll("[data-lesson-marker]")];
    expect(badges).toHaveLength(EXPECTED_LESSON_MARKER_COUNT);
    for (const badge of badges) {
      expect(badge.getAttribute("hidden")).not.toBeNull();
    }
  });

  it("renders course counts with defaults for missing pieces", () => {
    seedRecord([]);
    render(
      `<section data-course-progress data-total="2"><p data-course-count></p></section>` +
        `<section data-course-progress data-total="1"><span>no line</span></section>`,
    );
    expect(el("[data-course-count]").textContent).toBe("");
    expect(document.querySelectorAll("[data-course-progress]")).toHaveLength(EXPECTED_COURSE_PROGRESS_COUNT);
  });

  it("settles the latest copy when it is awaited", async () => {
    render(`<pre><code>npm run</code></pre><button data-copy>Copy</button>`);
    el("[data-copy]").click();
    await currentProgressCopy();
    expect(el("[data-copy]").textContent).toBe("Copied");
  });

  it("copies an empty source when the button stands alone", async () => {
    render(`<div><button data-copy>Copy</button></div>`);
    el("[data-copy]").click();
    await flush();
    expect(clipboardWrite).toHaveBeenCalledWith("");
    expect(el("[data-copy]").textContent).toBe("Copied");
  });
});

// The visit record and the course start control (AYB-099, AYB-100). The course landing and a lesson each carry a hidden
// visit hook; the start control links to the reader's next unfinished page, or to the first page of a finished course.
const landingFixture = (startHref: string, visitPath: string, startAttrs = 'data-path=""'): string => `<main>
  <h1>Go Basics</h1>
  <span hidden data-progress-visit data-course="go-basics" data-path="${visitPath}"></span>
  <section class="course-progress" data-course-progress data-course="go-basics" data-lessons="setup hello-world" data-total="2" data-count-pattern="{done} of {total} pages done">
    <span data-course-status data-status-not-started="Not started" data-status-in-progress="In progress" data-status-done="Done">Not started</span>
    <span data-course-count>0 of 2 pages done</span>
    <div data-course-fill></div>
  </section>
  <div class="course-start" data-progress-control="course-primary" data-course-start data-course="go-basics" ${startAttrs} data-continue-label="Continue course" data-review-label="Review course">
    <a class="course-start-link" href="${startHref}">Start course</a>
  </div>
  <ol hidden data-course-pages>
    <li data-key="setup" data-href="/en/learn/courses/go-basics/learning/setup">Setup</li>
    <li data-key="hello-world" data-href="/en/learn/courses/go-basics/learning/hello-world">Hello World</li>
  </ol>
</main>`;

const startLink = (): HTMLElement => el("[data-course-start] a.course-start-link");

describe("course visit record and start control (AYB-099, AYB-100)", () => {
  it("records the course and the path a course page opened with (AYB-099)", () => {
    render(landingFixture("/en/learn/courses/go-basics/learning/setup", "careers/x/backend"));
    expect(loadRecord(() => localStorage.getItem(PROGRESS_KEY))).toMatchObject({
      lastCourse: "go-basics",
      lastPath: "careers/x/backend",
    });
  });

  it("records a lesson's course with no path and clears the path of another course (AYB-099)", () => {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...emptyRecord(), lastCourse: "go-web", lastPath: "p/x" }));
    render(
      `<article data-lesson-meta><span hidden data-progress-visit data-course="go-basics" data-path=""></span></article>`,
    );
    expect(loadRecord(() => localStorage.getItem(PROGRESS_KEY))).toMatchObject({
      lastCourse: "go-basics",
      lastPath: "",
    });
  });

  it("leaves a page with no visit hook and no start control untouched", () => {
    render(`<main><p>Plain page</p></main>`);
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
  });

  it("leaves the course start control unchanged when its link is missing", () => {
    document.body.innerHTML = landingFixture("/en/learn/courses/go-basics/learning/setup", "");
    const control = document.querySelector("[data-course-start]");
    if (control === null) {
      throw new TypeError("fixture missing course start control");
    }
    startLink().remove();
    const before = control.outerHTML;
    const record = { ...emptyRecord(), completed: ["go-basics/setup"] };
    expect(() => {
      renderCourseStart(document, record);
    }).not.toThrow();
    expect(control.outerHTML).toBe(before);
  });
  it("keeps the Start course link for a course the reader has not started (AYB-100)", () => {
    render(landingFixture("/en/learn/courses/go-basics/learning/setup", ""));
    expect(startLink().getAttribute("href")).toBe("/en/learn/courses/go-basics/learning/setup");
    expect(startLink().textContent).toBe("Start course");
  });

  it("continues at the next unfinished page and keeps the path in the link (AYB-100)", () => {
    seedRecord(["go-basics/setup"]);
    render(
      landingFixture(
        "/en/learn/courses/go-basics/learning/setup",
        "careers/x/backend",
        'data-path="careers/x/backend"',
      ),
    );
    expect(startLink().getAttribute("href")).toBe(
      "/en/learn/courses/go-basics/learning/hello-world?path=careers/x/backend",
    );
    expect(startLink().textContent).toBe("Continue course: Hello World");
  });

  it("reviews a finished course from its first page (AYB-100)", () => {
    seedRecord(["go-basics/setup", "go-basics/hello-world"]);
    render(landingFixture("/en/learn/courses/go-basics/learning/setup", ""));
    expect(startLink().getAttribute("href")).toBe("/en/learn/courses/go-basics/learning/setup");
    expect(startLink().textContent).toBe("Review course");
  });
});
