// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { escapeAttr, focusSelector, initSwapFocus } from "./swap-focus";

const SELECTED_TEXT_END = 3;
const SORT_SELECTION_END = 2;

// Check the actual element class before using fixture-specific properties.
function requireElement<T extends Element>(element: unknown, elementType: new () => T): T {
  if (!(element instanceof elementType)) {
    throw new TypeError("fixture element missing or has unexpected type");
  }
  return element;
}

// A calculator-like fragment: a radio group, a select, a text input with a caret, a number input with an id, a sort button
// with a focus key, and a clear control with a fallback. The module wires itself to the document when it loads.
function fragment(
  options: Readonly<{
    checked?: string;
    withClear?: boolean;
    text?: string;
    gross?: string;
    grossValue?: string;
    sort?: boolean;
  }>,
): string {
  const checked = options.checked ?? "center";
  const clear =
    options.withClear === true
      ? `<button type="button" data-clear-region data-focus-key="clear-region" data-focus-fallback="select[name=region]">Clear</button>`
      : "";
  const sort =
    options.sort === true
      ? `<button type="button" data-sort-toggle data-focus-key="sort-toggle" aria-pressed="false">Savings</button>`
      : "";
  return `<div data-fragment="calculator" class="${checked}">
    <form>
      <input type="radio" name="area" value="center" ${checked === "center" ? "checked" : ""} />
      <input type="radio" name="area" value="rural" ${checked === "rural" ? "checked" : ""} />
      <select name="region" data-focus-key="region"><option value="">All</option><option value="europe">Europe</option></select>
      <input type="text" name="target" value="${options.text ?? "3000"}" />
      <input type="number" id="${options.gross ?? "gross-salary-input"}" name="gross" value="${options.grossValue ?? "0"}" />
      <textarea name="notes" data-focus-key="notes">note</textarea>
      ${clear}
      ${sort}
    </form>
  </div>`;
}

// The `swapFragment` helper replays what htmx does for an outerHTML swap of the fragment: it announces the swap on the element being
// replaced, puts the new markup in its place, and announces the swapped result.
function swapFragment(html: string, beforeSwapped?: () => void): void {
  const old = requireElement(document.querySelector('[data-fragment="calculator"]'), globalThis.HTMLElement);
  old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: old } }));
  const template = document.createElement("template");
  template.innerHTML = html.trim();
  const next = requireElement(template.content.firstElementChild, globalThis.HTMLElement);
  old.replaceWith(next);
  beforeSwapped?.();
  next.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
}

function active(): string {
  const el = document.activeElement;
  if (!el || el === document.body) {
    return "BODY";
  }
  const focusKey = el instanceof HTMLElement ? el.dataset.focusKey : undefined;
  return el.getAttribute("name") ?? focusKey ?? el.id;
}

function mount(html: string): void {
  document.body.innerHTML = `<header><button type="button" id="opener">Search</button></header>${html}`;
}

describe("fixture element lookup", () => {
  it("returns the actual required element and rejects missing or mistyped elements", () => {
    const input = document.createElement("input");
    expect(requireElement(input, globalThis.HTMLInputElement)).toBe(input);
    expect(() => requireElement(null, globalThis.HTMLInputElement)).toThrow(
      "fixture element missing or has unexpected type",
    );
    expect(() => requireElement(document.createElement("button"), globalThis.HTMLInputElement)).toThrow(
      "fixture element missing or has unexpected type",
    );
  });
});

describe("focusSelector", () => {
  it("finds a control by its explicit focus key first", () => {
    const el = document.createElement("button");
    el.dataset.focusKey = "sort-toggle";
    el.id = "ignored";
    expect(focusSelector(el)).toBe('[data-focus-key="sort-toggle"]');
  });

  it("finds a control with an id by that id", () => {
    const el = document.createElement("input");
    el.id = "gross-salary-input";
    expect(focusSelector(el)).toBe('[id="gross-salary-input"]');
  });

  it("finds a radio by its name and value, so the checked state does not matter", () => {
    const el = document.createElement("input");
    el.type = "radio";
    el.name = "area";
    el.value = "rural";
    expect(focusSelector(el)).toBe('input[type="radio"][name="area"][value="rural"]');
  });

  it("finds any other named control by its tag and name", () => {
    const el = document.createElement("select");
    el.name = "region";
    expect(focusSelector(el)).toBe('select[name="region"]');
  });

  it("returns null for a control with no identity", () => {
    expect(focusSelector(document.createElement("button"))).toBeNull();
    const empty = document.createElement("input");
    empty.name = "";
    expect(focusSelector(empty)).toBeNull();
  });

  it("escapes quotes and backslashes in the identity it writes", () => {
    expect(escapeAttr(String.raw`a"b\c`)).toBe(String.raw`a\"b\\c`);
    const el = document.createElement("input");
    el.type = "radio";
    el.name = 'x"y';
    el.value = "v";
    expect(focusSelector(el)).toBe(String.raw`input[type="radio"][name="x\"y"][value="v"]`);
  });
});

describe("focus after an htmx swap of a fragment", () => {
  beforeEach(() => {
    mount(fragment({}));
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("returns focus to the radio with the same name and value after an arrow key swap", () => {
    const rural = requireElement(document.querySelector('input[value="rural"]'), globalThis.HTMLInputElement);
    rural.focus();
    swapFragment(fragment({ checked: "rural" }));
    const restored = requireElement(document.activeElement, globalThis.HTMLInputElement);
    expect(restored.value).toBe("rural");
    expect(restored.checked).toBe(true);
    expect(restored.isConnected).toBe(true);
  });

  it("returns focus to a select after it changes", () => {
    requireElement(document.querySelector('select[name="region"]'), globalThis.HTMLSelectElement).focus();
    swapFragment(fragment({}));
    expect(active()).toBe("region");
  });

  it("returns focus to the sort button by its focus key", () => {
    mount(fragment({ sort: true }));
    requireElement(document.querySelector("[data-sort-toggle]"), globalThis.HTMLElement).focus();
    swapFragment(fragment({ sort: true }));
    expect(active()).toBe("sort-toggle");
  });

  it("restores the caret or selection of a text input", () => {
    const text = requireElement(document.querySelector('input[name="target"]'), globalThis.HTMLInputElement);
    text.focus();
    text.setSelectionRange(1, SELECTED_TEXT_END);
    swapFragment(fragment({}));
    const restored = requireElement(document.activeElement, globalThis.HTMLInputElement);
    expect(restored.name).toBe("target");
    expect(restored.selectionStart).toBe(1);
    expect(restored.selectionEnd).toBe(SELECTED_TEXT_END);
  });

  it("does not try to set a selection on a number input, which has none", () => {
    requireElement(document.querySelector('input[name="gross"]'), globalThis.HTMLInputElement).focus();
    swapFragment(fragment({}));
    expect(active()).toBe("gross");
  });

  it("keeps the number the reader typed when the swap brings back an older number", () => {
    const gross = requireElement(document.querySelector('input[name="gross"]'), globalThis.HTMLInputElement);
    gross.focus();
    gross.value = "45";
    expect(() => {
      swapFragment(fragment({ grossValue: "4" }));
    }).not.toThrow();
    const restored = requireElement(document.activeElement, globalThis.HTMLInputElement);
    expect(restored.name).toBe("gross");
    expect(restored.value).toBe("45");
  });

  it("leaves a number the swap brings back unchanged when the reader has not typed since", () => {
    const gross = requireElement(document.querySelector('input[name="gross"]'), globalThis.HTMLInputElement);
    gross.focus();
    gross.value = "4";
    swapFragment(fragment({ grossValue: "4" }));
    const restored = requireElement(document.activeElement, globalThis.HTMLInputElement);
    expect(restored.name).toBe("gross");
    expect(restored.value).toBe("4");
  });

  it("keeps the typed text of a text input too when the swap brings back another value", () => {
    const text = requireElement(document.querySelector('input[name="target"]'), globalThis.HTMLInputElement);
    text.focus();
    text.value = "4500";
    swapFragment(fragment({ text: "45" }));
    const restored = requireElement(document.activeElement, globalThis.HTMLInputElement);
    expect(restored.name).toBe("target");
    expect(restored.value).toBe("4500");
  });

  it("restores a textarea's focus key and leaves its selection alone", () => {
    const notes = requireElement(document.querySelector("textarea"), globalThis.HTMLTextAreaElement);
    notes.focus();
    swapFragment(fragment({}));
    expect(active()).toBe("notes");
  });

  it("falls back to the named control when the focused control is removed by its own action", () => {
    mount(fragment({ withClear: true }));
    requireElement(document.querySelector("[data-clear-region]"), globalThis.HTMLElement).focus();
    swapFragment(fragment({}));
    expect(active()).toBe("region");
  });

  it("leaves focus on the body when neither the control nor its fallback is in the new fragment", () => {
    mount(fragment({ sort: true }));
    requireElement(document.querySelector("[data-sort-toggle]"), globalThis.HTMLElement).focus();
    const without = fragment({})
      .replace('data-focus-key="region"', "")
      .replace('<select name="region"', '<select name="other"');
    swapFragment(without);
    expect(active()).toBe("BODY");
  });

  it("keeps the focus the user moved elsewhere before the new fragment was swapped in", () => {
    requireElement(document.querySelector('input[value="center"]'), globalThis.HTMLInputElement).focus();
    swapFragment(fragment({}), () => {
      requireElement(document.querySelector("#opener"), globalThis.HTMLElement).focus();
    });
    expect(active()).toBe("opener");
  });

  it("keeps the typed number of a number input that htmx has already focused", () => {
    mount(fragment({}));
    const gross = requireElement(document.querySelector('input[name="gross"]'), globalThis.HTMLInputElement);
    gross.focus();
    gross.value = "4500";
    swapFragment(fragment({ grossValue: "4500" }), () => {
      const replaced = requireElement(document.querySelector('input[name="gross"]'), globalThis.HTMLInputElement);
      replaced.focus();
    });
    const restored = requireElement(document.activeElement, globalThis.HTMLInputElement);
    expect(restored.name).toBe("gross");
    expect(restored.value).toBe("4500");
  });

  it("does not write an older number back over a digit typed after the swap, when htmx settles", () => {
    mount(fragment({}));
    const gross = requireElement(document.querySelector('input[name="gross"]'), globalThis.HTMLInputElement);
    gross.focus();
    gross.value = "4500";
    swapFragment(fragment({ grossValue: "4500" }));
    const restored = requireElement(document.querySelector('input[name="gross"]'), globalThis.HTMLInputElement);
    restored.value = "45000";
    document.dispatchEvent(new CustomEvent("htmx:afterSettle", { bubbles: true, detail: {} }));
    expect(restored.value).toBe("45000");
  });

  it("writes a refocused number input back with the same value, so its caret sits at the end", () => {
    mount(fragment({}));
    const gross = requireElement(document.querySelector('input[name="gross"]'), globalThis.HTMLInputElement);
    gross.focus();
    gross.value = "4500";
    swapFragment(fragment({ grossValue: "4500" }));
    const restored = requireElement(document.activeElement, globalThis.HTMLInputElement);
    expect(restored.name).toBe("gross");
    expect(restored.value).toBe("4500");
  });

  it("keeps a control that htmx has already focused, and still restores its caret", () => {
    mount(fragment({ gross: "gross-salary-input" }));
    const text = requireElement(document.querySelector('input[name="target"]'), globalThis.HTMLInputElement);
    text.focus();
    text.setSelectionRange(0, SORT_SELECTION_END);
    swapFragment(fragment({}), () => {
      const replaced = requireElement(document.querySelector('input[name="target"]'), globalThis.HTMLInputElement);
      replaced.focus();
    });
    const restored = requireElement(document.activeElement, globalThis.HTMLInputElement);
    expect(restored.name).toBe("target");
    expect(restored.selectionStart).toBe(0);
    expect(restored.selectionEnd).toBe(SORT_SELECTION_END);
  });

  it("does not move focus when the swap was started from a control outside the fragment", () => {
    requireElement(document.querySelector("#opener"), globalThis.HTMLElement).focus();
    swapFragment(fragment({}));
    expect(active()).toBe("opener");
  });

  it("forgets the record when the request fails, so a later swap does not move focus", () => {
    requireElement(document.querySelector('select[name="region"]'), globalThis.HTMLSelectElement).focus();
    const old = requireElement(document.querySelector('[data-fragment="calculator"]'), globalThis.HTMLElement);
    old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: old } }));
    document.dispatchEvent(new CustomEvent("htmx:responseError", { bubbles: true, detail: {} }));
    const template = document.createElement("template");
    template.innerHTML = fragment({}).trim();
    old.replaceWith(requireElement(template.content.firstElementChild, globalThis.Element));
    document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("BODY");
  });

  it("forgets the record when the request cannot be sent or the swap fails", () => {
    requireElement(document.querySelector('select[name="region"]'), globalThis.HTMLSelectElement).focus();
    const old = requireElement(document.querySelector('[data-fragment="calculator"]'), globalThis.HTMLElement);
    old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: old } }));
    document.dispatchEvent(new CustomEvent("htmx:sendError", { bubbles: true, detail: {} }));
    document.dispatchEvent(new CustomEvent("htmx:swapError", { bubbles: true, detail: {} }));
    const template = document.createElement("template");
    template.innerHTML = fragment({}).trim();
    old.replaceWith(requireElement(template.content.firstElementChild, globalThis.Element));
    document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("BODY");
  });

  it("ignores a swap announced without a target element", () => {
    requireElement(document.querySelector('select[name="region"]'), globalThis.HTMLSelectElement).focus();
    document.dispatchEvent(new Event("htmx:beforeSwap"));
    document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("region");
  });

  it.each([null, "unrelated", {}])(
    "forgets an earlier swap when a later announcement carries malformed details %j",
    (detail) => {
      const selected = requireElement(document.querySelector('select[name="region"]'), globalThis.HTMLSelectElement);
      const old = requireElement(document.querySelector('[data-fragment="calculator"]'), globalThis.HTMLElement);
      selected.focus();
      old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: old } }));
      old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail }));
      const template = document.createElement("template");
      template.innerHTML = fragment({}).trim();
      old.replaceWith(requireElement(template.content.firstElementChild, globalThis.Element));
      document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
      expect(active()).toBe("BODY");
    },
  );
  it("ignores a swap that no request announced", () => {
    document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("BODY");
  });

  it("ignores a focused control that has no identity", () => {
    const plain = document.createElement("button");
    plain.type = "button";
    plain.textContent = "Plain";
    document.querySelector("form")?.append(plain);
    plain.focus();
    swapFragment(fragment({}));
    expect(active()).toBe("BODY");
  });

  it("does nothing when the fragment it should restore into is gone", () => {
    requireElement(document.querySelector('select[name="region"]'), globalThis.HTMLSelectElement).focus();
    const old = requireElement(document.querySelector('[data-fragment="calculator"]'), globalThis.HTMLElement);
    old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: old } }));
    delete old.dataset.fragment;
    old.dataset.fragment = "other";
    document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("region");
  });

  it("restores into the document when the swapped element names no fragment", () => {
    document.body.innerHTML = '<section id="plain"><select name="region"><option>A</option></select></section>';
    requireElement(document.querySelector('select[name="region"]'), globalThis.HTMLSelectElement).focus();
    const plain = requireElement(document.querySelector("#plain"), globalThis.HTMLElement);
    plain.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: plain } }));
    plain.innerHTML = '<select name="region"><option>B</option></select>';
    document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("region");
  });
});

describe("initSwapFocus cleanup", () => {
  it("removes every listener it added", () => {
    const remove = vi.spyOn(document, "removeEventListener");
    const cleanup = initSwapFocus(document);
    cleanup();
    const names = remove.mock.calls.map((call: readonly [string, ...unknown[]]) => call[0]);
    expect(names).toEqual(
      expect.arrayContaining([
        "htmx:beforeSwap",
        "htmx:afterSwap",
        "htmx:responseError",
        "htmx:sendError",
        "htmx:swapError",
      ]),
    );
    remove.mockRestore();
  });
});

describe("focus after an htmx swap of a non-HTML element", () => {
  const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

  // An SVG chart whose filter is an HTML input inside a foreignObject, the one place an HTML control sits inside SVG.
  function chart(filterValue: string): string {
    return `<svg xmlns="${SVG_NAMESPACE}" data-fragment="chart" width="200" height="60"><foreignObject width="200" height="40"><input type="text" name="filter" value="${filterValue}" /></foreignObject></svg>`;
  }

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("restores focus to the control with the same identity when the swap replaces an SVG fragment", () => {
    mount(chart("a"));
    requireElement(document.querySelector('input[name="filter"]'), globalThis.HTMLInputElement).focus();
    const old = requireElement(document.querySelector('[data-fragment="chart"]'), globalThis.Element);
    old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: old } }));
    const template = document.createElement("template");
    template.innerHTML = chart("a");
    const next = requireElement(template.content.firstElementChild, globalThis.Element);
    old.replaceWith(next);
    next.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("filter");
    expect(requireElement(document.activeElement, globalThis.HTMLInputElement).isConnected).toBe(true);
  });

  it("restores focus inside a MathML fragment, not to a control with the same name elsewhere", () => {
    mount(
      '<form><input type="text" name="term" value="outside" /></form><math data-fragment="formula"><mtext><input type="text" name="term" value="a" /></mtext></math>',
    );
    requireElement(document.querySelector('math input[name="term"]'), globalThis.HTMLInputElement).focus();
    const old = requireElement(document.querySelector('[data-fragment="formula"]'), globalThis.Element);
    old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: old } }));
    const template = document.createElement("template");
    template.innerHTML =
      '<math data-fragment="formula"><mtext><input type="text" name="term" value="a" /></mtext></math>';
    const next = requireElement(template.content.firstElementChild, globalThis.Element);
    old.replaceWith(next);
    next.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    const restored = requireElement(document.activeElement, globalThis.HTMLInputElement);
    expect(next.contains(restored)).toBe(true);
    expect(restored.name).toBe("term");
  });
});
