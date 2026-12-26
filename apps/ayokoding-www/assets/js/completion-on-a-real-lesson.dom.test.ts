// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import type { CompletionToggle, Reader, Writer } from "./progress";
import { loadRecord, wireCompletionToggle } from "./progress";

// Browser-helper unit for the browser-progress scenario "Completion on a real lesson survives a reload" (AC-22, P7-FE).
// The lesson markup is the completion region the lesson template renders (layout of [data-lesson-nav] with its
// complete trigger and live status). The storage is an in-memory double shared by the first render and the reload, so
// the reload proof reads only what the first visit stored.
const PAGE = "double-course/first-step";
const labels = { mark: "Mark complete", unmark: "Mark as not complete" };

function lessonMarkup(page: string): string {
  return (
    `<nav aria-label="Page navigation" data-lesson-nav data-progress-region ` +
    `data-course="double-course" data-lesson="first-step" class="lesson-nav">` +
    `<button type="button" class="lesson-nav-toggle" data-progress-control="complete-trigger" data-page="${page}" ` +
    `data-mark-label="${labels.mark}" data-unmark-label="${labels.unmark}" aria-pressed="false">${labels.mark}</button>` +
    `<p data-progress-status role="status" aria-live="polite" class="ayk-sr-only"></p>` +
    `</nav>`
  );
}

// The `storageDouble` helper is the in-memory browser storage the progress helper reads and writes through.
function storageDouble(): { read: Reader; write: Writer } {
  const values = new Map<string, string>();
  return {
    read: (key) => values.get(key) ?? null,
    write: (key, value) => {
      values.set(key, value);
    },
  };
}

// The `toggleOf` helper adapts the rendered completion button to the progress helper's toggle contract.
function toggleOf(button: HTMLElement): CompletionToggle {
  return {
    pageID: button.dataset.page ?? "",
    setPressed(pressed, label) {
      button.setAttribute("aria-pressed", String(pressed));
      button.textContent = label;
    },
    onToggle(handler) {
      button.addEventListener("click", handler);
    },
  };
}

// The `openLesson` helper renders the lesson markup as a fresh page load would, and wires its completion toggle to the storage.
function openLesson(storage: Readonly<{ read: Reader; write: Writer }>): HTMLElement {
  document.body.innerHTML = lessonMarkup(PAGE);
  const button = document.querySelector<HTMLElement>("[data-progress-control='complete-trigger']");
  if (button === null) {
    throw new Error("the lesson markup has no completion trigger");
  }
  wireCompletionToggle(toggleOf(button), null, { read: storage.read, write: storage.write, labels });
  return button;
}

describe("browser progress on a real lesson (P7-FE, AC-22)", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("Completion on a real lesson survives a reload", () => {
    const storage = storageDouble();

    const first = openLesson(storage);
    expect(first.getAttribute("aria-pressed")).toBe("false");
    first.click();
    expect(first.getAttribute("aria-pressed")).toBe("true");

    const reloaded = openLesson(storage);
    expect(reloaded.getAttribute("aria-pressed")).toBe("true");
    expect(loadRecord(storage.read).completed).toEqual([PAGE]);
  });
});
