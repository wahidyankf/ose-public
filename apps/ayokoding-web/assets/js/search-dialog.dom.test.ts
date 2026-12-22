// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { StatusMessages } from "./search-dialog";
import { arrowTarget, enterTarget, initSearchDialog, statusText, trapTarget } from "./search-dialog";

const noopCallback = (): void => undefined;

const FOCUSABLE_ITEM_COUNT = 3;
const LAST_FOCUSABLE_ITEM_INDEX = 2;

// The search dialog markup layout.html renders: a header opener, the hidden dialog with its input, Close control, results
// container, and the polite status region carrying its localised messages as data attributes.
const englishMessages: StatusMessages = { none: "No results found", one: "1 result", many: "{count} results" };

function dialogMarkup(results: string): string {
  return `
    <a href="/en/learn" id="page-link">Page link</a>
    <button type="button" data-search-opener id="opener">Search...</button>
    <button type="button" id="outside">Outside</button>
    <div data-search-dialog hidden>
      <div data-search-card role="dialog" aria-modal="true">
        <h2 class="ayk-sr-only" data-search-title>Command Palette</h2>
        <form data-search-form>
          <input type="search" name="q" data-search-input />
        </form>
        <button type="button" data-search-close id="close" aria-label="Close">x</button>
        <div data-search-results-live id="results">${results}</div>
        <div class="ayk-sr-only" role="status" aria-live="polite" aria-atomic="true" data-search-status
          data-search-status-none="No results found" data-search-status-one="1 result" data-search-status-many="{count} results"></div>
      </div>
    </div>`;
}

const twoResults = `<ul data-search-results data-query="hello">
  <li data-result="/en/a"><a href="/en/a">Alpha</a></li>
  <li data-result="/en/b"><a href="/en/b">Beta</a></li>
</ul>`;

function element(selector: string): HTMLElement {
  const found = document.querySelector(selector);
  if (!(found instanceof HTMLElement)) {
    throw new TypeError(`${selector} missing`);
  }
  return found;
}

function key(
  name: string,
  options: Readonly<Pick<KeyboardEventInit, "ctrlKey" | "metaKey" | "shiftKey" | "isComposing">> = {},
): KeyboardEvent {
  return new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...options });
}

function swap(target: Readonly<Pick<HTMLElement, "dispatchEvent">>): void {
  target.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: { elt: target } }));
}

describe("arrow keys between the input and the results", () => {
  it("moves down from the input to the first result", () => {
    expect(arrowTarget("ArrowDown", 0, FOCUSABLE_ITEM_COUNT)).toBe(1);
  });

  it("moves up from the first result back to the input", () => {
    expect(arrowTarget("ArrowUp", 1, FOCUSABLE_ITEM_COUNT)).toBe(0);
  });

  it("stays on the last result when the reader keeps pressing ArrowDown", () => {
    expect(arrowTarget("ArrowDown", LAST_FOCUSABLE_ITEM_INDEX, FOCUSABLE_ITEM_COUNT)).toBe(LAST_FOCUSABLE_ITEM_INDEX);
  });

  it("stays on the input when ArrowUp is pressed there", () => {
    expect(arrowTarget("ArrowUp", 0, FOCUSABLE_ITEM_COUNT)).toBe(0);
  });

  it("stays on the input when there are no results to move to", () => {
    expect(arrowTarget("ArrowDown", 0, 1)).toBe(0);
  });

  it("moves nothing when focus is outside the input and results", () => {
    expect(arrowTarget("ArrowDown", -1, FOCUSABLE_ITEM_COUNT)).toBeNull();
  });

  it("moves nothing for keys other than the arrows", () => {
    expect(arrowTarget("a", 0, FOCUSABLE_ITEM_COUNT)).toBeNull();
  });
});

describe("focus trap for Tab and Shift+Tab", () => {
  it("wraps Tab from the last control to the first", () => {
    expect(trapTarget(FOCUSABLE_ITEM_COUNT, LAST_FOCUSABLE_ITEM_INDEX, false)).toBe(0);
  });

  it("wraps Shift+Tab from the first control to the last", () => {
    expect(trapTarget(FOCUSABLE_ITEM_COUNT, 0, true)).toBe(LAST_FOCUSABLE_ITEM_INDEX);
  });

  it("leaves Tab between inner controls to the browser", () => {
    expect(trapTarget(FOCUSABLE_ITEM_COUNT, 1, false)).toBeNull();
  });

  it("leaves Shift+Tab between inner controls to the browser", () => {
    expect(trapTarget(FOCUSABLE_ITEM_COUNT, 1, true)).toBeNull();
  });

  it("pulls focus in at the first control when Tab starts outside the dialog", () => {
    expect(trapTarget(FOCUSABLE_ITEM_COUNT, -1, false)).toBe(0);
  });

  it("pulls focus in at the last control when Shift+Tab starts outside the dialog", () => {
    expect(trapTarget(FOCUSABLE_ITEM_COUNT, -1, true)).toBe(LAST_FOCUSABLE_ITEM_INDEX);
  });

  it("has no control to move to when the dialog holds none", () => {
    expect(trapTarget(0, -1, false)).toBeNull();
  });
});

const results = (markup: string): HTMLElement => {
  const container = document.createElement("div");
  container.innerHTML = markup;
  return container;
};

const dialog = (): HTMLElement => element("[data-search-dialog]");

const input = (): HTMLElement => element("[data-search-input]");

const opener = (): HTMLElement => element("#opener");

function open(): void {
  opener().click();
}

function renderResults(markup: string): void {
  element("#results").innerHTML = markup;
  swap(element("#results"));
}

const status = (): HTMLElement => element("[data-search-status]");

function typeQuery(value: string): void {
  const field = element("[data-search-input]");
  if (!(field instanceof HTMLInputElement)) {
    throw new TypeError("search input fixture is not an input");
  }
  field.value = value;
}

function enter(
  options: Readonly<Pick<KeyboardEventInit, "ctrlKey" | "metaKey" | "shiftKey" | "isComposing">> = {},
): KeyboardEvent {
  const event = key("Enter", options);
  element("[data-search-input]").dispatchEvent(event);
  return event;
}

describe("status text after a results swap", () => {
  it("states a single result in the singular", () => {
    const one = `<ul data-search-results data-query="go"><li data-result="/en/a"><a href="/en/a">A</a></li></ul>`;
    expect(statusText(results(one), englishMessages)).toBe("1 result");
  });

  it("states the count of several results", () => {
    expect(statusText(results(twoResults), englishMessages)).toBe("2 results");
  });

  it("states that no results were found when a query matched nothing", () => {
    const empty = `<p data-search-empty data-query="zzz">No results found</p>`;
    expect(statusText(results(empty), englishMessages)).toBe("No results found");
  });

  it("clears the status for a whitespace-only query", () => {
    const blank = `<p data-search-empty data-query="   ">No results found</p>`;
    expect(statusText(results(blank), englishMessages)).toBe("");
  });

  it("clears the status when the fragment carries no query", () => {
    expect(statusText(results(""), englishMessages)).toBe("");
  });

  it("clears the status for an invalid query that has no empty line", () => {
    const invalid = `<p data-search-invalid data-code="invalid_search" data-query="%">Invalid search.</p>`;
    expect(statusText(results(invalid), englishMessages)).toBe("");
  });
});

describe("search dialog behaviour", () => {
  let dispose: () => void = noopCallback;

  beforeEach(() => {
    document.body.innerHTML = dialogMarkup("");
    dispose = initSearchDialog(document);
  });

  afterEach(() => {
    dispose();
    document.body.innerHTML = "";
  });

  describe("opening and closing", () => {
    it.each(["[data-search-input]", "[data-search-results-live]", "[data-search-status]"])(
      "does not intercept search when the required %s is missing",
      (selector) => {
        dispose();
        element(selector).remove();
        dispose = initSearchDialog(document);
        const shortcut = key("k", { ctrlKey: true });
        document.dispatchEvent(shortcut);
        expect(shortcut.defaultPrevented).toBe(false);
        expect(dialog().hasAttribute("hidden")).toBe(true);
      },
    );

    it("does not intercept search when its input marker is on the wrong element type", () => {
      dispose();
      element("[data-search-input]").outerHTML = '<div data-search-input tabindex="0"></div>';
      dispose = initSearchDialog(document);
      const shortcut = key("k", { ctrlKey: true });
      document.dispatchEvent(shortcut);
      expect(shortcut.defaultPrevented).toBe(false);
      expect(dialog().hasAttribute("hidden")).toBe(true);
    });

    it("ignores Ctrl+K while another dialog is open", () => {
      const other = document.createElement("dialog");
      other.setAttribute("open", "");
      document.body.append(other);
      const shortcut = key("k", { ctrlKey: true });
      document.dispatchEvent(shortcut);
      expect(shortcut.defaultPrevented).toBe(false);
      expect(dialog().hasAttribute("hidden")).toBe(true);
      other.remove();
    });

    it("opens from the header control and focuses the input", () => {
      open();
      expect(dialog().hasAttribute("hidden")).toBe(false);
      expect(document.activeElement).toBe(input());
    });

    it("opens with Ctrl+K and focuses the input", () => {
      document.dispatchEvent(key("k", { ctrlKey: true }));
      expect(dialog().hasAttribute("hidden")).toBe(false);
      expect(document.activeElement).toBe(input());
    });

    it("opens with Cmd+K on the Mac layout", () => {
      document.dispatchEvent(key("K", { metaKey: true }));
      expect(dialog().hasAttribute("hidden")).toBe(false);
    });

    it("ignores other shortcut combinations", () => {
      document.dispatchEvent(key("j", { ctrlKey: true }));
      expect(dialog().hasAttribute("hidden")).toBe(true);
    });

    it("hides on Escape and returns focus to the control that opened it", () => {
      open();
      document.dispatchEvent(key("Escape"));
      expect(dialog().hasAttribute("hidden")).toBe(true);
      expect(document.activeElement).toBe(opener());
    });

    it("hides from the Close control and returns focus to the opener", () => {
      open();
      element("#close").click();
      expect(dialog().hasAttribute("hidden")).toBe(true);
      expect(document.activeElement).toBe(opener());
    });

    it("returns focus to the page control that had it when the shortcut opened the dialog", () => {
      element("#page-link").focus();
      document.dispatchEvent(key("k", { ctrlKey: true }));
      document.dispatchEvent(key("Escape"));
      expect(document.activeElement).toBe(element("#page-link"));
    });

    it("returns focus to the header opener when the shortcut was pressed with nothing focused", () => {
      document.body.focus();
      document.dispatchEvent(key("k", { ctrlKey: true }));
      document.dispatchEvent(key("Escape"));
      expect(document.activeElement).toBe(opener());
    });

    it("keeps the first opener when the shortcut is pressed again while the dialog is open", () => {
      open();
      document.dispatchEvent(key("k", { ctrlKey: true }));
      expect(document.activeElement).toBe(input());
      document.dispatchEvent(key("Escape"));
      expect(document.activeElement).toBe(opener());
    });

    it("ignores Escape while the dialog is closed", () => {
      element("#page-link").focus();
      document.dispatchEvent(key("Escape"));
      expect(document.activeElement).toBe(element("#page-link"));
    });

    it("closes on Escape without a control to return focus to", () => {
      document.body.innerHTML = dialogMarkup("")
        .replace('id="opener"', 'id="no-opener"')
        .replace("data-search-opener", "");
      dispose();
      dispose = initSearchDialog(document);
      document.dispatchEvent(key("k", { ctrlKey: true }));
      document.dispatchEvent(key("Escape"));
      expect(dialog().hasAttribute("hidden")).toBe(true);
    });

    it("ignores clicks on the page that are neither the opener nor the Close control", () => {
      open();
      element("#outside").click();
      expect(dialog().hasAttribute("hidden")).toBe(false);
    });

    it("ignores clicks whose target is not an element", () => {
      open();
      document.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      expect(dialog().hasAttribute("hidden")).toBe(false);
    });
  });

  describe("focus trap", () => {
    it("wraps Tab from the Close control, the last control, back to the input", () => {
      open();
      element("#close").focus();
      const event = key("Tab");
      element("#close").dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(input());
    });

    it("wraps Shift+Tab from the input, the first control, to the Close control", () => {
      open();
      const event = key("Tab", { shiftKey: true });
      input().dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(element("#close"));
    });

    it("leaves Tab between the input and the Close control to the browser", () => {
      open();
      const event = key("Tab");
      input().dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it("pulls focus back into the dialog when it lands outside", () => {
      open();
      element("#outside").focus();
      element("#outside").dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
      expect(document.activeElement).toBe(input());
    });

    it("does not pull focus while the dialog is closed", () => {
      element("#outside").focus();
      element("#outside").dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
      expect(document.activeElement).toBe(element("#outside"));
    });

    it("does not treat focus inside the dialog as outside", () => {
      open();
      element("#close").focus();
      element("#close").dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
      expect(document.activeElement).toBe(element("#close"));
    });

    it("keeps a dialog with no focusable control from trapping anything", () => {
      document.body.innerHTML = `<div data-search-dialog><p>empty</p></div>`;
      dispose();
      dispose = initSearchDialog(document);
      const event = key("Tab");
      element("[data-search-dialog]").dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe("arrow keys", () => {
    beforeEach(() => {
      open();
      renderResults(twoResults);
    });

    it("moves from the input to the first result link", () => {
      const event = key("ArrowDown");
      input().dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(element('[data-search-results-live] a[href="/en/a"]'));
    });

    it("moves from one result link to the next", () => {
      element('a[href="/en/a"]').focus();
      element('a[href="/en/a"]').dispatchEvent(key("ArrowDown"));
      expect(document.activeElement).toBe(element('a[href="/en/b"]'));
    });

    it("stays on the last result link", () => {
      element('a[href="/en/b"]').focus();
      const event = key("ArrowDown");
      element('a[href="/en/b"]').dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(element('a[href="/en/b"]'));
    });

    it("returns from the first result link to the input", () => {
      element('a[href="/en/a"]').focus();
      const event = key("ArrowUp");
      element('a[href="/en/a"]').dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(input());
    });

    it("does nothing for ArrowUp on the input", () => {
      const event = key("ArrowUp");
      input().dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(input());
    });

    it("does nothing for an arrow pressed on the Close control", () => {
      element("#close").focus();
      const event = key("ArrowDown");
      element("#close").dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(element("#close"));
    });

    it("does nothing for an arrow key with no results", () => {
      renderResults(`<p data-search-empty data-query="zzz">No results found</p>`);
      const event = key("ArrowDown");
      input().dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(input());
    });

    it("ignores keys other than the arrows and Tab", () => {
      const event = key("a");
      input().dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe("polite status region", () => {
    it("is a polite, atomic live status region that stays visually hidden", () => {
      expect(status().getAttribute("role")).toBe("status");
      expect(status().getAttribute("aria-live")).toBe("polite");
      expect(status().getAttribute("aria-atomic")).toBe("true");
      expect(status().classList.contains("ayk-sr-only")).toBe(true);
    });

    it("states the count after results arrive", () => {
      open();
      renderResults(twoResults);
      expect(status().textContent).toBe("2 results");
    });

    for (const attribute of ["data-search-status-none", "data-search-status-one", "data-search-status-many"]) {
      it(`clears the status when the localised ${attribute} is missing`, () => {
        open();
        renderResults(twoResults);
        expect(status().textContent).toBe("2 results");
        status().removeAttribute(attribute);
        renderResults(twoResults);
        expect(status().textContent).toBe("");
      });
    }

    it("states a single result in the singular", () => {
      open();
      renderResults(`<ul data-search-results data-query="go"><li data-result="/en/a"><a href="/en/a">A</a></li></ul>`);
      expect(status().textContent).toBe("1 result");
    });

    it("states no results when the query matched nothing", () => {
      open();
      renderResults(`<p data-search-empty data-query="zzz">No results found</p>`);
      expect(status().textContent).toBe("No results found");
    });

    it("clears the status for a whitespace-only query", () => {
      open();
      renderResults(twoResults);
      renderResults(`<p data-search-empty data-query="   ">No results found</p>`);
      expect(status().textContent).toBe("");
    });

    it("ignores swaps into other targets", () => {
      open();
      const other = document.createElement("div");
      document.body.append(other);
      other.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: { elt: other } }));
      expect(status().textContent).toBe("");
    });

    it("ignores an event with no detail", () => {
      open();
      element("#results").dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true }));
      expect(status().textContent).toBe("");
    });

    it("uses the localised messages the template renders", () => {
      const indonesian = element("[data-search-status]");
      indonesian.dataset.searchStatusOne = "1 hasil";
      indonesian.dataset.searchStatusMany = "{count} hasil";
      indonesian.dataset.searchStatusNone = "Tidak ada hasil";
      open();
      renderResults(twoResults);
      expect(status().textContent).toBe("2 hasil");
      renderResults(`<p data-search-empty data-query="zzz">Tidak ada hasil</p>`);
      expect(status().textContent).toBe("Tidak ada hasil");
    });
  });

  describe("disposal", () => {
    it("stops reacting to the shortcut once disposed", () => {
      dispose();
      document.dispatchEvent(key("k", { ctrlKey: true }));
      expect(dialog().hasAttribute("hidden")).toBe(true);
    });
  });
});

describe("a page without the search dialog", () => {
  it("is left alone", () => {
    document.body.innerHTML = `<p>No search here</p>`;
    const dispose = initSearchDialog(document);
    expect(() => document.dispatchEvent(key("k", { ctrlKey: true }))).not.toThrow();
    dispose();
  });
});

describe("enterTarget: the first result Enter opens", () => {
  it("is the first result link when the results are for the typed query", () => {
    expect(enterTarget(results(twoResults), "hello")?.getAttribute("href")).toBe("/en/a");
  });

  it("compares the typed query without its surrounding spaces", () => {
    expect(enterTarget(results(twoResults), "  hello  ")?.getAttribute("href")).toBe("/en/a");
  });

  it("is null when the results are for an earlier query", () => {
    expect(enterTarget(results(twoResults), "hellp")).toBeNull();
  });

  it("is null when the typed query is blank", () => {
    expect(enterTarget(results(twoResults), "   ")).toBeNull();
  });

  it("is null when the query matched nothing", () => {
    expect(enterTarget(results(`<p data-search-empty data-query="zzz">No results found</p>`), "zzz")).toBeNull();
  });

  it("is null when the results container holds no query yet", () => {
    expect(enterTarget(results(""), "hello")).toBeNull();
  });
});

describe("Enter in the search input", () => {
  let dispose: () => void = noopCallback;

  let clicked: string[] = [];
  function recordClick(event: Readonly<Pick<Event, "preventDefault">> & { readonly target: unknown }): void {
    const link = event.target;
    if (link instanceof HTMLAnchorElement) {
      clicked.push(link.getAttribute("href") ?? "");
      event.preventDefault();
    }
  }

  beforeEach(() => {
    document.body.innerHTML = dialogMarkup("");
    dispose = initSearchDialog(document);
    element("#opener").click();
    // The first result link navigates on click; the test cancels the jsdom navigation and records the click.
    document.addEventListener("click", recordClick, true);
  });

  afterEach(() => {
    document.removeEventListener("click", recordClick, true);
    clicked = [];
    dispose();
    document.body.innerHTML = "";
  });

  it("opens the first result without arrowing to it when its results are for the typed query", () => {
    typeQuery("hello");
    element("#results").innerHTML = twoResults;
    swap(element("#results"));
    const event = enter();
    expect(event.defaultPrevented).toBe(true);
    expect(clicked).toEqual(["/en/a"]);
  });

  it("searches again, leaving the default submit, when the results are for an earlier query", () => {
    typeQuery("hellp");
    element("#results").innerHTML = twoResults;
    swap(element("#results"));
    const event = enter();
    expect(event.defaultPrevented).toBe(false);
    expect(clicked).toEqual([]);
  });

  it("searches again when the results are empty", () => {
    typeQuery("zzz");
    element("#results").innerHTML = `<p data-search-empty data-query="zzz">No results found</p>`;
    swap(element("#results"));
    const event = enter();
    expect(event.defaultPrevented).toBe(false);
    expect(clicked).toEqual([]);
  });

  it("does nothing when the dialog is closed", () => {
    element("[data-search-close]").click();
    element("#results").innerHTML = twoResults;
    typeQuery("hello");
    const event = key("Enter");
    element("#page-link").dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(clicked).toEqual([]);
  });

  it("leaves Enter on a result link to the browser", () => {
    typeQuery("hello");
    element("#results").innerHTML = twoResults;
    swap(element("#results"));
    element('a[href="/en/b"]').focus();
    const event = key("Enter");
    element('a[href="/en/b"]').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(clicked).toEqual([]);
  });

  it("does not act on Enter while an input method is composing text", () => {
    typeQuery("hello");
    element("#results").innerHTML = twoResults;
    swap(element("#results"));
    const event = enter({ isComposing: true });
    expect(event.defaultPrevented).toBe(false);
    expect(clicked).toEqual([]);
  });

  it("keeps the arrow keys working after the results change", () => {
    typeQuery("hello");
    element("#results").innerHTML = twoResults;
    swap(element("#results"));
    const event = key("ArrowDown");
    element("[data-search-input]").dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(element('a[href="/en/a"]'));
  });
});
