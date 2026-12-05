// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { escapeAttr, focusSelector, initSwapFocus } from "./swap-focus";

// A calculator-like fragment: a radio group, a select, a text input with a caret, a number input with an id, a sort button
// with a focus key, and a clear control with a fallback. The module wires itself to the document when it loads.
function fragment(options: {
  checked?: string;
  withClear?: boolean;
  text?: string;
  gross?: string;
  grossValue?: string;
  sort?: boolean;
}): string {
  const checked = options.checked ?? "center";
  const clear = options.withClear
    ? `<button type="button" data-clear-region data-focus-key="clear-region" data-focus-fallback="select[name=region]">Clear</button>`
    : "";
  const sort = options.sort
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

// swapFragment replays what htmx does for an outerHTML swap of the fragment: it announces the swap on the element being
// replaced, puts the new markup in its place, and announces the swapped result.
function swapFragment(html: string, beforeSwapped?: () => void): void {
  const old = document.querySelector<HTMLElement>('[data-fragment="calculator"]') as HTMLElement;
  old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: old } }));
  const template = document.createElement("template");
  template.innerHTML = html.trim();
  const next = template.content.firstElementChild as HTMLElement;
  old.replaceWith(next);
  beforeSwapped?.();
  next.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
}

function active(): string {
  const el = document.activeElement;
  if (!el || el === document.body) {
    return "BODY";
  }
  return el.getAttribute("name") ?? el.getAttribute("data-focus-key") ?? el.id ?? el.tagName;
}

function mount(html: string): void {
  document.body.innerHTML = `<header><button type="button" id="opener">Search</button></header>${html}`;
}

describe("focusSelector", () => {
  it("finds a control by its explicit focus key first", () => {
    const el = document.createElement("button");
    el.setAttribute("data-focus-key", "sort-toggle");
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
    expect(escapeAttr('a"b\\c')).toBe('a\\"b\\\\c');
    const el = document.createElement("input");
    el.type = "radio";
    el.name = 'x"y';
    el.value = "v";
    expect(focusSelector(el)).toBe('input[type="radio"][name="x\\"y"][value="v"]');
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
    const rural = document.querySelector<HTMLInputElement>('input[value="rural"]') as HTMLInputElement;
    rural.focus();
    swapFragment(fragment({ checked: "rural" }));
    const restored = document.activeElement as HTMLInputElement;
    expect(restored.value).toBe("rural");
    expect(restored.checked).toBe(true);
    expect(restored.isConnected).toBe(true);
  });

  it("returns focus to a select after it changes", () => {
    (document.querySelector('select[name="region"]') as HTMLSelectElement).focus();
    swapFragment(fragment({}));
    expect(active()).toBe("region");
  });

  it("returns focus to the sort button by its focus key", () => {
    mount(fragment({ sort: true }));
    (document.querySelector("[data-sort-toggle]") as HTMLElement).focus();
    swapFragment(fragment({ sort: true }));
    expect(active()).toBe("sort-toggle");
  });

  it("restores the caret or selection of a text input", () => {
    const text = document.querySelector<HTMLInputElement>('input[name="target"]') as HTMLInputElement;
    text.focus();
    text.setSelectionRange(1, 3);
    swapFragment(fragment({}));
    const restored = document.activeElement as HTMLInputElement;
    expect(restored.name).toBe("target");
    expect(restored.selectionStart).toBe(1);
    expect(restored.selectionEnd).toBe(3);
  });

  it("does not try to set a selection on a number input, which has none", () => {
    (document.querySelector('input[name="gross"]') as HTMLInputElement).focus();
    swapFragment(fragment({}));
    expect(active()).toBe("gross");
  });

  it("keeps the number the reader typed when the swap brings back an older number", () => {
    const gross = document.querySelector<HTMLInputElement>('input[name="gross"]') as HTMLInputElement;
    gross.focus();
    gross.value = "45";
    expect(() => swapFragment(fragment({ grossValue: "4" }))).not.toThrow();
    const restored = document.activeElement as HTMLInputElement;
    expect(restored.name).toBe("gross");
    expect(restored.value).toBe("45");
  });

  it("leaves a number the swap brings back unchanged when the reader has not typed since", () => {
    const gross = document.querySelector<HTMLInputElement>('input[name="gross"]') as HTMLInputElement;
    gross.focus();
    gross.value = "4";
    swapFragment(fragment({ grossValue: "4" }));
    const restored = document.activeElement as HTMLInputElement;
    expect(restored.name).toBe("gross");
    expect(restored.value).toBe("4");
  });

  it("keeps the typed text of a text input too when the swap brings back another value", () => {
    const text = document.querySelector<HTMLInputElement>('input[name="target"]') as HTMLInputElement;
    text.focus();
    text.value = "4500";
    swapFragment(fragment({ text: "45" }));
    const restored = document.activeElement as HTMLInputElement;
    expect(restored.name).toBe("target");
    expect(restored.value).toBe("4500");
  });

  it("restores a textarea's focus key and leaves its selection alone", () => {
    const notes = document.querySelector<HTMLTextAreaElement>("textarea") as HTMLTextAreaElement;
    notes.focus();
    swapFragment(fragment({}));
    expect(active()).toBe("notes");
  });

  it("falls back to the named control when the focused control is removed by its own action", () => {
    mount(fragment({ withClear: true }));
    (document.querySelector("[data-clear-region]") as HTMLElement).focus();
    swapFragment(fragment({}));
    expect(active()).toBe("region");
  });

  it("leaves focus on the body when neither the control nor its fallback is in the new fragment", () => {
    mount(fragment({ sort: true }));
    (document.querySelector("[data-sort-toggle]") as HTMLElement).focus();
    const without = fragment({})
      .replace('data-focus-key="region"', "")
      .replace('<select name="region"', '<select name="other"');
    swapFragment(without);
    expect(active()).toBe("BODY");
  });

  it("keeps the focus the user moved elsewhere before the new fragment was swapped in", () => {
    (document.querySelector('input[value="center"]') as HTMLInputElement).focus();
    swapFragment(fragment({}), () => {
      (document.getElementById("opener") as HTMLElement).focus();
    });
    expect(active()).toBe("opener");
  });

  it("keeps the typed number of a number input that htmx has already focused", () => {
    mount(fragment({}));
    const gross = document.querySelector<HTMLInputElement>('input[name="gross"]') as HTMLInputElement;
    gross.focus();
    gross.value = "4500";
    swapFragment(fragment({ grossValue: "4500" }), () => {
      const replaced = document.querySelector<HTMLInputElement>('input[name="gross"]') as HTMLInputElement;
      replaced.focus();
    });
    const restored = document.activeElement as HTMLInputElement;
    expect(restored.name).toBe("gross");
    expect(restored.value).toBe("4500");
  });

  it("does not write an older number back over a digit typed after the swap, when htmx settles", () => {
    mount(fragment({}));
    const gross = document.querySelector<HTMLInputElement>('input[name="gross"]') as HTMLInputElement;
    gross.focus();
    gross.value = "4500";
    swapFragment(fragment({ grossValue: "4500" }));
    const restored = document.querySelector<HTMLInputElement>('input[name="gross"]') as HTMLInputElement;
    restored.value = "45000";
    document.dispatchEvent(new CustomEvent("htmx:afterSettle", { bubbles: true, detail: {} }));
    expect(restored.value).toBe("45000");
  });

  it("writes a refocused number input back with the same value, so its caret sits at the end", () => {
    mount(fragment({}));
    const gross = document.querySelector<HTMLInputElement>('input[name="gross"]') as HTMLInputElement;
    gross.focus();
    gross.value = "4500";
    swapFragment(fragment({ grossValue: "4500" }));
    const restored = document.activeElement as HTMLInputElement;
    expect(restored.name).toBe("gross");
    expect(restored.value).toBe("4500");
  });

  it("keeps a control that htmx has already focused, and still restores its caret", () => {
    mount(fragment({ gross: "gross-salary-input" }));
    const text = document.querySelector<HTMLInputElement>('input[name="target"]') as HTMLInputElement;
    text.focus();
    text.setSelectionRange(0, 2);
    swapFragment(fragment({}), () => {
      const replaced = document.querySelector<HTMLInputElement>('input[name="target"]') as HTMLInputElement;
      replaced.focus();
    });
    const restored = document.activeElement as HTMLInputElement;
    expect(restored.name).toBe("target");
    expect(restored.selectionStart).toBe(0);
    expect(restored.selectionEnd).toBe(2);
  });

  it("does not move focus when the swap was started from a control outside the fragment", () => {
    (document.getElementById("opener") as HTMLElement).focus();
    swapFragment(fragment({}));
    expect(active()).toBe("opener");
  });

  it("forgets the record when the request fails, so a later swap does not move focus", () => {
    (document.querySelector('select[name="region"]') as HTMLSelectElement).focus();
    const old = document.querySelector<HTMLElement>('[data-fragment="calculator"]') as HTMLElement;
    old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: old } }));
    document.dispatchEvent(new CustomEvent("htmx:responseError", { bubbles: true, detail: {} }));
    const template = document.createElement("template");
    template.innerHTML = fragment({}).trim();
    old.replaceWith(template.content.firstElementChild as Element);
    document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("BODY");
  });

  it("forgets the record when the request cannot be sent or the swap fails", () => {
    (document.querySelector('select[name="region"]') as HTMLSelectElement).focus();
    const old = document.querySelector<HTMLElement>('[data-fragment="calculator"]') as HTMLElement;
    old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: old } }));
    document.dispatchEvent(new CustomEvent("htmx:sendError", { bubbles: true, detail: {} }));
    document.dispatchEvent(new CustomEvent("htmx:swapError", { bubbles: true, detail: {} }));
    const template = document.createElement("template");
    template.innerHTML = fragment({}).trim();
    old.replaceWith(template.content.firstElementChild as Element);
    document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("BODY");
  });

  it("ignores a swap announced without a target element", () => {
    (document.querySelector('select[name="region"]') as HTMLSelectElement).focus();
    document.dispatchEvent(new Event("htmx:beforeSwap"));
    document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("region");
  });

  it("ignores a swap that no request announced", () => {
    document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("BODY");
  });

  it("ignores a focused control that has no identity", () => {
    const plain = document.createElement("button");
    plain.type = "button";
    plain.textContent = "Plain";
    document.querySelector("form")?.appendChild(plain);
    plain.focus();
    swapFragment(fragment({}));
    expect(active()).toBe("BODY");
  });

  it("does nothing when the fragment it should restore into is gone", () => {
    (document.querySelector('select[name="region"]') as HTMLSelectElement).focus();
    const old = document.querySelector<HTMLElement>('[data-fragment="calculator"]') as HTMLElement;
    old.dispatchEvent(new CustomEvent("htmx:beforeSwap", { bubbles: true, detail: { target: old } }));
    old.removeAttribute("data-fragment");
    old.setAttribute("data-fragment", "other");
    document.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: {} }));
    expect(active()).toBe("region");
  });

  it("restores into the document when the swapped element names no fragment", () => {
    document.body.innerHTML = '<section id="plain"><select name="region"><option>A</option></select></section>';
    (document.querySelector('select[name="region"]') as HTMLSelectElement).focus();
    const plain = document.getElementById("plain") as HTMLElement;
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
    const names = remove.mock.calls.map((call) => call[0]);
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
