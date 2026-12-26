// The search dialog opened from the header control and the Ctrl/Cmd+K shortcut. While it is open, Tab and Shift+Tab wrap
// between its controls, focus that lands outside it is pulled back to the input, and the arrow keys move between the
// input and the result links. Escape and the Close control hide it and return focus to the control that opened it. After
// each results swap, a polite status region states the result count in the page language.

export interface StatusMessages {
  none: string;
  one: string;
  many: string;
}

const focusableSelector = "input:not([disabled]), button:not([disabled]), a[href]";
const resultLinkSelector = "[data-search-results-live] a[href]";

// The `arrowTarget` helper returns the index, in the sequence of the input followed by the result links, that an arrow key moves focus
// to, or null when the key does not move focus. index is -1 when focus is not in the sequence.
export function arrowTarget(key: string, index: number, count: number): number | null {
  if (index < 0) {
    return null;
  }
  if (key === "ArrowDown") {
    return Math.min(index + 1, count - 1);
  }
  if (key === "ArrowUp") {
    return Math.max(index - 1, 0);
  }
  return null;
}

// The `trapTarget` helper returns the index of the dialog control that Tab or Shift+Tab moves focus to so that it stays inside the
// dialog, or null when the browser's own order already keeps it there. index is -1 when focus is outside the dialog.
export function trapTarget(count: number, index: number, shift: boolean): number | null {
  if (count === 0) {
    return null;
  }
  if (index < 0) {
    return shift ? count - 1 : 0;
  }
  if (shift && index === 0) {
    return count - 1;
  }
  if (!shift && index === count - 1) {
    return 0;
  }
  return null;
}

// The `statusText` helper returns the line the status region states for a results container: the one or many message for a found
// result count, the none message when a query matched nothing, and "" when the query is blank or invalid.
export function statusText(
  results: Readonly<Pick<ParentNode, "querySelector" | "querySelectorAll">>,
  messages: Readonly<StatusMessages>,
): string {
  const query = results.querySelector<HTMLElement>("[data-query]")?.dataset.query ?? "";
  if (query.trim() === "") {
    return "";
  }
  const count = results.querySelectorAll("[data-result]").length;
  if (count === 1) {
    return messages.one;
  }
  if (count > 1) {
    return messages.many.replace("{count}", String(count));
  }
  return results.querySelector("[data-search-empty]") ? messages.none : "";
}

// The `enterTarget` helper returns the first result link that Enter opens, or null when the results are not for the query now typed
// (a stale list, an empty one, or none yet). The results container names the query it answers in data-query, so a list for
// an earlier query is never opened. The typed query compares without its surrounding spaces, as the server searches it.
export function enterTarget(
  results: Readonly<Pick<ParentNode, "querySelector">>,
  typed: string,
): HTMLAnchorElement | null {
  const answered = results.querySelector<HTMLElement>("[data-query]")?.dataset.query;
  if (answered === undefined || typed.trim() === "" || answered !== typed.trim()) {
    return null;
  }
  return results.querySelector<HTMLAnchorElement>("[data-result] a[href]");
}

// The `focusItem` helper moves focus to an index the caller has already checked against the list's length.
function focusItem(items: readonly Readonly<Pick<HTMLElement, "focus">>[], index: number): void {
  items[index]?.focus();
}

// The `messagesOf` helper reads the localised result lines the template renders on the status region.
function messagesOf(status: Readonly<{ dataset: Readonly<DOMStringMap> }>): StatusMessages | null {
  const { searchStatusNone: none, searchStatusOne: one, searchStatusMany: many } = status.dataset;
  if (none === undefined || one === undefined || many === undefined) {
    return null;
  }
  return { none, one, many };
}

type SearchDocument = Readonly<Pick<Document, "querySelector" | "addEventListener" | "removeEventListener">> & {
  readonly activeElement: unknown;
  readonly body: object;
};
type FocusTarget = Readonly<Pick<HTMLElement, "focus">>;
// The `initSearchDialog` helper wires the search dialog found in the document and returns a function that removes every listener it
// added. A document without the dialog is left alone.
export function initSearchDialog(doc: SearchDocument): () => void {
  const found = doc.querySelector("[data-search-dialog]");
  const inputElement = doc.querySelector("[data-search-input]");
  const resultsElement = doc.querySelector("[data-search-results-live]");
  const statusElement = doc.querySelector("[data-search-status]");
  if (
    !(found instanceof HTMLElement) ||
    !(inputElement instanceof HTMLInputElement) ||
    !(resultsElement instanceof HTMLElement) ||
    !(statusElement instanceof HTMLElement)
  ) {
    return () => {
      // The incomplete dialog has no installed listeners to remove.
    };
  }
  const dialog: HTMLElement = found;
  const input = inputElement;
  const results = resultsElement;
  const status = statusElement;
  const openerElement = doc.querySelector("[data-search-opener]");
  const opener = openerElement instanceof HTMLElement ? openerElement : null;
  let lastOpener: FocusTarget | null = null;

  const isOpen = (): boolean => !dialog.hasAttribute("hidden");
  const activeIndex = (items: readonly object[]): number => {
    const active = doc.activeElement;
    return active instanceof Element ? items.indexOf(active) : -1;
  };
  const controls = (): HTMLElement[] => [...dialog.querySelectorAll<HTMLElement>(focusableSelector)];
  const inputAndResults = (): HTMLElement[] => [input, ...dialog.querySelectorAll<HTMLElement>(resultLinkSelector)];

  // The `restoreTarget` helper is the control focus returns to when the dialog closes: the one that holds focus when the dialog opens,
  // or the header opener when the page itself holds focus.
  function restoreTarget(): HTMLElement | null {
    const active = doc.activeElement;
    return active instanceof HTMLElement && active !== doc.body ? active : opener;
  }

  // The `open` helper shows the dialog and focuses its input. Only an opening from the closed state records where focus returns.
  function open(restoreTo: FocusTarget | null): void {
    if (!isOpen()) {
      lastOpener = restoreTo;
    }
    dialog.removeAttribute("hidden");
    input.focus();
  }

  // The `close` helper hides the dialog and returns focus to the control that opened it.
  function close(): void {
    dialog.setAttribute("hidden", "");
    if (lastOpener) {
      lastOpener.focus();
    }
  }

  function onKeydown(
    event: Readonly<Pick<KeyboardEvent, "ctrlKey" | "isComposing" | "key" | "metaKey" | "preventDefault" | "shiftKey">>,
  ): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      // Another open dialog, such as the reset confirmation, keeps the shortcut quiet.
      if (doc.querySelector("dialog[open]") !== null) {
        return;
      }
      event.preventDefault();
      open(restoreTarget());
      return;
    }
    if (event.key === "Escape" && isOpen()) {
      close();
      return;
    }
    if (!isOpen()) {
      return;
    }
    if (event.key === "Enter" && !event.isComposing && doc.activeElement === input) {
      const first = enterTarget(results, input.value);
      if (first) {
        event.preventDefault();
        first.click();
      }
      return;
    }
    if (event.key === "Tab") {
      const items = controls();
      const target = trapTarget(items.length, activeIndex(items), event.shiftKey);
      if (target !== null) {
        event.preventDefault();
        focusItem(items, target);
      }
      return;
    }
    const sequence = inputAndResults();
    const index = activeIndex(sequence);
    const next = arrowTarget(event.key, index, sequence.length);
    if (next === null || next === index) {
      return;
    }
    event.preventDefault();
    focusItem(sequence, next);
  }

  function onClick(event: { readonly target: unknown }): void {
    if (!(event.target instanceof Element)) {
      return;
    }
    const clicked = event.target.closest<HTMLElement>("[data-search-opener]");
    if (clicked) {
      open(clicked);
      return;
    }
    if (event.target.closest("[data-search-close]")) {
      close();
    }
  }

  // Focus that lands outside the open dialog is pulled back to its input, so the dialog keeps focus while it is open.
  function onFocusIn(event: { readonly target: unknown }): void {
    if (isOpen() && (!(event.target instanceof Node) || !dialog.contains(event.target))) {
      input.focus();
    }
  }

  // The htmx library fires htmx:afterSwap on each swapped target; only the results container's swap updates the status region.
  function onSwap(event: { readonly target: unknown }): void {
    if (event.target === results) {
      const messages = messagesOf(status);
      status.textContent = messages ? statusText(results, messages) : "";
    }
  }

  doc.addEventListener("keydown", onKeydown);
  doc.addEventListener("click", onClick);
  doc.addEventListener("focusin", onFocusIn);
  doc.addEventListener("htmx:afterSwap", onSwap);
  return () => {
    doc.removeEventListener("keydown", onKeydown);
    doc.removeEventListener("click", onClick);
    doc.removeEventListener("focusin", onFocusIn);
    doc.removeEventListener("htmx:afterSwap", onSwap);
  };
}

initSearchDialog(document);
