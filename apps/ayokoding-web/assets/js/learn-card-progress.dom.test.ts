// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The browser wiring registers one DOMContentLoaded listener when the progress module loads. Each test renders a fresh
// Learn home and dispatches that event, so the same pass fills every card against the record the test seeds.
import type { ProgressRecord } from "./progress";
import { PROGRESS_KEY, emptyRecord, renderContinueCard } from "./progress";

function render(html: string): void {
  document.body.innerHTML = html;
  document.dispatchEvent(new Event("DOMContentLoaded"));
}

function seedRecord(completed: readonly string[]): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...emptyRecord(), completed }));
}

// The `card` helper renders one careers card with its progress line, its meter, and its counted courses (P6L-01). Each counted course
// lists its page keys, the course's own sequence, so the card reads the same completed pages as the course (AYB-076).
function card(lessons: Readonly<{ "go-basics": string; "go-web": string }>): string {
  return `<div class="path-card">
    <p class="path-card-progress">
      <span data-path-status data-status-not-started="Not started" data-status-in-progress="In progress" data-status-done="Done">Not started</span>
      · <span data-path-count data-count-pattern="{done} of {total} core courses done">0 of 2 core courses done</span>
    </p>
    <span class="path-card-meter" data-path-meter><span class="path-card-fill" data-path-fill></span></span>
    <ul hidden data-path-courses>
      <li data-course="go-basics" data-lessons="${lessons["go-basics"]}"></li>
      <li data-course="go-web" data-lessons="${lessons["go-web"]}"></li>
    </ul>
  </div>`;
}

const page = (): string => `<main>${card({ "go-basics": "setup hello-world", "go-web": "intro" })}</main>`;

const statusWord = (): string => document.querySelector("[data-path-status]")?.textContent ?? "";
const countLine = (): string => document.querySelector("[data-path-count]")?.textContent ?? "";
const meterWidth = (): string => document.querySelector<HTMLElement>("[data-path-fill]")?.style.width ?? "";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  document.body.innerHTML = "";
});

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

// The chooseReset helper presses a button in the open reset dialog, or closes it without a choice like Escape.
function chooseReset(choice: "confirm" | "cancel" | "escape"): void {
  const dialog = document.querySelector("dialog[data-progress-reset-dialog]");
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new TypeError("reset dialog missing");
  }
  dialog.close(choice === "escape" ? undefined : choice);
}

describe("Learn card progress wiring (P6L-01)", () => {
  it("keeps a card Not started with an empty meter when no lesson is complete", () => {
    render(page());
    expect(statusWord()).toBe("Not started");
    expect(countLine()).toBe("0 of 2 core courses done");
    expect(meterWidth()).toBe("0%");
  });

  it("shows a card In progress while a course is partly read, with no course finished", () => {
    seedRecord(["go-basics/setup"]);
    render(page());
    expect(statusWord()).toBe("In progress");
    expect(countLine()).toBe("0 of 2 core courses done");
    expect(meterWidth()).toBe("0%");
  });

  it("counts the finished courses and fills the meter to their share", () => {
    seedRecord(["go-basics/setup", "go-basics/hello-world"]);
    render(page());
    expect(statusWord()).toBe("In progress");
    expect(countLine()).toBe("1 of 2 core courses done");
    expect(meterWidth()).toBe("50%");
  });

  it("never counts a completed page outside a counted course's listed pages (AYB-076)", () => {
    seedRecord(["go-basics/retired-page", "go-web/retired-page"]);
    render(page());
    expect(statusWord()).toBe("Not started");
    expect(countLine()).toBe("0 of 2 core courses done");
    expect(meterWidth()).toBe("0%");
  });

  it("shows Done once every counted course is finished", () => {
    seedRecord(["go-basics/setup", "go-basics/hello-world", "go-web/intro"]);
    render(page());
    expect(statusWord()).toBe("Done");
    expect(countLine()).toBe("2 of 2 core courses done");
    expect(meterWidth()).toBe("100%");
  });

  it("leaves a card without its progress hooks alone", () => {
    render(`<div class="path-card"><p>Plain card</p></div>`);
    expect(document.querySelector(".path-card")?.textContent).toBe("Plain card");
  });

  it("keeps a card with no counted courses Not started with an empty meter", () => {
    render(
      `<div class="path-card"><span data-path-status data-status-not-started="Not started" data-status-done="Done">Done</span>` +
        `<span data-path-count data-count-pattern="{done} of {total} courses done">x</span>` +
        `<span data-path-fill></span><ul hidden data-path-courses></ul></div>`,
    );
    expect(statusWord()).toBe("Not started");
    expect(meterWidth()).toBe("0%");
  });

  it("fills only the hooks a card has, and skips a counted list that sits outside any card", () => {
    render(
      `<div class="path-card"><ul hidden data-path-courses><li data-course="go-basics" data-lessons="setup hello-world"></li></ul></div>`,
    );
    expect(document.querySelector("[data-path-courses]")).not.toBeNull();
    render(
      `<main><ul hidden data-path-courses><li data-course="go-basics" data-lessons="setup hello-world"></li></ul></main>`,
    );
    expect(document.querySelector("[data-path-courses]")).not.toBeNull();
  });

  it("writes the count without a pattern as an empty line when the count carries none", () => {
    render(
      `<div class="path-card"><span data-path-count>0 of 2</span>` +
        `<ul hidden data-path-courses><li data-course="go-basics" data-lessons="setup hello-world"></li></ul></div>`,
    );
    expect(countLine()).toBe("");
  });
});

// The Continue card (AYB-096 to AYB-098). The server renders the start card and the catalog of courses and paths as data
// hooks; the browser fills the card from the stored record without a request, in the same fixed box.
const continueCardPage = `<main><section class="learn-home">
  <div data-progress-slot="continue-learning" class="continue-card" data-continue-card data-continue-choose-label="Choose a path" data-continue-start-href="/en/learn#career-paths" data-continue-start-label="Start: {title}" data-continue-next-label="Continue: {title}" data-continue-finished-label="You finished the core of {title}." data-continue-view-label="View path">
    <div data-continue-view="start"><p class="continue-title">Start learning</p><p class="continue-hint">Pick a path below, or browse all courses.</p></div>
    <div data-continue-view="resume" hidden>
      <p class="continue-title">Continue learning</p>
      <p class="continue-name" data-continue-name></p>
      <p class="continue-hint" data-continue-note hidden></p>
    </div>
    <a href="/en/learn#career-paths" data-progress-control="continue-primary" class="continue-action">Choose a path</a>
    <ul hidden data-continue-paths>
      <li data-continue-path="careers/x/backend" data-continue-title="Backend" data-continue-href="/en/learn/paths/careers/x/backend" data-continue-members="go-basics go-web web" data-continue-core="go-basics go-web"></li>
    </ul>
    <ul hidden data-continue-courses>
      <li data-continue-course="go-basics" data-continue-title="Go Basics" data-continue-href="/en/learn/courses/go-basics" data-continue-keys="setup hello-world" data-continue-hrefs="/en/learn/courses/go-basics/learning/setup /en/learn/courses/go-basics/learning/hello-world"></li>
      <li data-continue-course="go-web" data-continue-title="Go Web" data-continue-href="/en/learn/courses/go-web" data-continue-keys="intro" data-continue-hrefs="/en/learn/courses/go-web/learning/intro"></li>
      <li data-continue-course="web" data-continue-title="Web" data-continue-href="/en/learn/courses/web" data-continue-keys="" data-continue-hrefs=""></li>
    </ul>
  </div>
  <button type="button" id="reset-control" data-progress-control="reset-trigger" data-confirm-text="Reset all learning progress in this browser?" data-done-text="Progress reset.">Reset progress</button>
  <p role="status" aria-live="polite"></p>
</section></main>`;

const seedWith = (record: Partial<ProgressRecord>): void => {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...emptyRecord(), ...record }));
};
const visibleTitle = (): string =>
  document.querySelector("[data-continue-card] [data-continue-view]:not([hidden]) .continue-title")?.textContent ?? "";
const resumeName = (): string => document.querySelector("[data-continue-name]")?.textContent ?? "";
const resumeNote = (): string => document.querySelector<HTMLElement>("[data-continue-note]")?.textContent ?? "";
const noteHidden = (): boolean => Boolean(document.querySelector<HTMLElement>("[data-continue-note]")?.hidden);
const primary = (): HTMLAnchorElement => {
  const anchor = document.querySelector("[data-progress-control='continue-primary']");
  if (!(anchor instanceof HTMLAnchorElement)) {
    throw new TypeError("fixture missing continue-card primary link");
  }
  return anchor;
};

describe("Continue card (AYB-096 to AYB-098)", () => {
  const incompleteRecord: ProgressRecord = {
    ...emptyRecord(),
    completed: ["go-basics/setup"],
    lastCourse: "go-basics",
  };

  it.each([
    "[data-continue-view='start']",
    "[data-continue-view='resume']",
    "[data-continue-name]",
    "[data-continue-note]",
    "[data-progress-control='continue-primary']",
  ])("leaves the incomplete continue card unchanged when %s is missing", (selector: string) => {
    document.body.innerHTML = continueCardPage;
    const continueCard = document.querySelector("[data-continue-card]");
    const missing = continueCard?.querySelector(selector);
    if (continueCard === null || missing === null || missing === undefined) {
      throw new TypeError("fixture missing required continue-card control");
    }
    missing.remove();
    const before = continueCard.outerHTML;
    expect(() => {
      renderContinueCard(document, incompleteRecord);
    }).not.toThrow();
    expect(continueCard.outerHTML).toBe(before);
  });

  it("leaves the continue card unchanged when its primary control is not an anchor", () => {
    document.body.innerHTML = continueCardPage;
    const continueCard = document.querySelector("[data-continue-card]");
    if (continueCard === null) {
      throw new TypeError("fixture missing continue card");
    }
    const replacement = document.createElement("span");
    replacement.dataset.progressControl = "continue-primary";
    primary().replaceWith(replacement);
    const before = continueCard.outerHTML;
    expect(() => {
      renderContinueCard(document, incompleteRecord);
    }).not.toThrow();
    expect(continueCard.outerHTML).toBe(before);
  });

  it("keeps the start card when nothing is remembered (AYB-098)", () => {
    render(continueCardPage);
    expect(visibleTitle()).toBe("Start learning");
    expect(primary().getAttribute("href")).toBe("/en/learn#career-paths");
    expect(primary().textContent).toBe("Choose a path");
  });

  it("names the course the reader was last in and links to its next unfinished page (AYB-096)", () => {
    seedWith({ completed: ["go-basics/setup"], lastCourse: "go-basics" });
    render(continueCardPage);
    expect(visibleTitle()).toBe("Continue learning");
    expect(resumeName()).toBe("Go Basics");
    expect(primary().getAttribute("href")).toBe("/en/learn/courses/go-basics/learning/hello-world");
    expect(primary().textContent).toBe("Continue: Go Basics");
  });

  it("links a finished remembered course to its landing (AYB-096)", () => {
    seedWith({ completed: ["go-basics/setup", "go-basics/hello-world"], lastCourse: "go-basics" });
    render(continueCardPage);
    expect(primary().getAttribute("href")).toBe("/en/learn/courses/go-basics");
    expect(primary().textContent).toBe("Continue: Go Basics");
  });

  it("resumes the remembered path and keeps the path in its link (AYB-097)", () => {
    seedWith({ completed: ["go-basics/setup"], lastCourse: "go-basics", lastPath: "careers/x/backend" });
    render(continueCardPage);
    expect(visibleTitle()).toBe("Continue learning");
    expect(resumeName()).toBe("Backend");
    expect(primary().getAttribute("href")).toBe(
      "/en/learn/courses/go-basics/learning/hello-world?path=careers/x/backend",
    );
    expect(primary().textContent).toBe("Continue: Go Basics");
  });

  it("starts a remembered path nobody has begun, labelled Start (AYB-097)", () => {
    seedWith({ lastPath: "careers/x/backend" });
    render(continueCardPage);
    expect(resumeName()).toBe("Backend");
    expect(primary().getAttribute("href")).toBe("/en/learn/courses/go-basics?path=careers/x/backend");
    expect(primary().textContent).toBe("Start: Go Basics");
  });

  it("says the core is finished and links to the path page (AYB-097)", () => {
    seedWith({
      completed: ["go-basics/setup", "go-basics/hello-world", "go-web/intro"],
      lastCourse: "go-basics",
      lastPath: "careers/x/backend",
    });
    render(continueCardPage);
    expect(resumeName()).toBe("Backend");
    expect(noteHidden()).toBe(false);
    expect(resumeNote()).toBe("You finished the core of Backend.");
    expect(primary().getAttribute("href")).toBe("/en/learn/paths/careers/x/backend");
    expect(primary().textContent).toBe("View path");
  });

  it("keeps the start card when storage refuses reads (AYB-098)", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage is blocked");
    });
    render(continueCardPage);
    expect(visibleTitle()).toBe("Start learning");
    expect(primary().getAttribute("href")).toBe("/en/learn#career-paths");
    vi.restoreAllMocks();
  });

  it("returns to the start card after the reader resets progress (AYB-044, AYB-096)", () => {
    installDialogStubs();
    seedWith({ completed: ["go-basics/setup"], lastCourse: "go-basics" });
    document.body.innerHTML = continueCardPage;
    document
      .querySelector("[data-progress-control='reset-trigger']")
      ?.parentElement?.insertAdjacentHTML(
        "beforeend",
        '<dialog data-progress-reset-dialog><form method="dialog"><p data-reset-question></p><button type="submit" value="cancel" autofocus>Cancel</button><button type="submit" value="confirm">Reset</button></form></dialog>',
      );
    document.dispatchEvent(new Event("DOMContentLoaded"));
    expect(visibleTitle()).toBe("Continue learning");
    const reset = document.querySelector("[data-progress-control='reset-trigger']");
    if (!(reset instanceof HTMLButtonElement)) {
      throw new TypeError("fixture missing reset button");
    }
    reset.click();
    chooseReset("confirm");
    expect(visibleTitle()).toBe("Start learning");
    expect(primary().getAttribute("href")).toBe("/en/learn#career-paths");
    expect(primary().textContent).toBe("Choose a path");
  });
});
