// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// The browser wiring registers one DOMContentLoaded listener when the progress module loads. Each test renders a fresh
// Learn home and dispatches that event, so the same pass fills every card against the record the test seeds.
import { PROGRESS_KEY, emptyRecord } from "./progress";

function render(html: string): void {
  document.body.innerHTML = html;
  document.dispatchEvent(new Event("DOMContentLoaded"));
}

function seedRecord(completed: string[]): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...emptyRecord(), completed }));
}

// card renders one careers card with its progress line, its meter, and its counted courses (P6L-01). Each counted course
// lists its page keys, the course's own sequence, so the card reads the same completed pages as the course (AYB-076).
function card(lessons: { "go-basics": string; "go-web": string }): string {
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
