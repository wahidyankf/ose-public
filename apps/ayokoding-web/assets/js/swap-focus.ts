// Keeps keyboard focus inside a tool after htmx replaces its fragment. The swap removes the control that held focus, so focus
// falls to the body and a second arrow key or the next Tab starts from the top. Before the swap this script records the
// focused control's identity; after the swap it focuses the control with the same identity in the new fragment, or the
// fragment's named fallback, and restores the caret or selection of a text input. A reader's typed text survives the swap:
// when the swap brings back a different value for the focused field, the typed value is written back. A number input
// exposes no selection, so a number input refocused by the swap takes its caret at the end of its value, where a reader keeps
// typing. All of this runs on htmx:afterSwap, the moment the new markup is in place, so a key pressed after the swap lands in
// the restored control and is never overwritten by a later write-back. A swap that a control outside the fragment starts
// never moves focus, and focus the user has moved elsewhere is left where it is.

const selectableTextTypes = new Set(["text", "search", "url", "tel", "password"]);

interface Pending {
  selector: string;
  fallback: string | null;
  scope: string | null;
  value: string | null;
  start: number | null;
  end: number | null;
}

// The `escapeAttr` helper escapes a value for use inside a double-quoted CSS attribute selector.
export function escapeAttr(value: string): string {
  return value.replaceAll(/["\\]/gu, String.raw`\$&`);
}

// The `focusSelector` helper returns a selector that finds the same control in a re-rendered fragment, or null when the control carries
// no identity. The identity is the explicit data-focus-key, else the id, else the radio's name and value, else the name.
export function focusSelector(
  el: Readonly<Pick<HTMLElement, "getAttribute" | "id" | "tagName"> & { readonly dataset: Readonly<DOMStringMap> }>,
): string | null {
  const key = el.dataset.focusKey ?? null;
  if (key !== null) {
    return `[data-focus-key="${escapeAttr(key)}"]`;
  }
  if (el.id !== "") {
    return `[id="${escapeAttr(el.id)}"]`;
  }
  const name = el.getAttribute("name");
  if (name === null || name === "") {
    return null;
  }
  if (el instanceof HTMLInputElement && el.type === "radio") {
    return `input[type="radio"][name="${escapeAttr(name)}"][value="${escapeAttr(el.value)}"]`;
  }
  return `${el.tagName.toLowerCase()}[name="${escapeAttr(name)}"]`;
}

// The `placeCaretAtEnd` helper moves the caret of a number input to the end of its value. Writing the value again is the only way to place
// that caret, since a number input has no selection to set and focus() leaves the caret at the start.
function placeCaretAtEnd(el: HTMLInputElement): void {
  const { value } = el;
  el.value = "";
  el.value = value;
}

type SwapDocument = Readonly<Pick<Document, "querySelector" | "addEventListener" | "removeEventListener">> & {
  readonly activeElement: unknown;
  readonly body: object;
};
// The `scopeOf` helper returns the fragment a swapped element names, or null when it names none. Any element can name one,
// including MathML, which has no dataset.
function scopeOf(target: Element): string | null {
  return target.attributes.getNamedItem("data-fragment")?.value ?? null;
}

// The `initSwapFocus` helper wires the focus restoration into the document and returns a function that removes its listeners.
export function initSwapFocus(doc: SwapDocument): () => void {
  let pending: Pending | null = null;

  // The `onBeforeSwap` helper records the focused control when it sits inside the element htmx is about to replace.
  function onBeforeSwap(event: unknown): void {
    const detail: unknown = event instanceof CustomEvent ? event.detail : undefined;
    const target = typeof detail === "object" && detail !== null && "target" in detail ? detail.target : undefined;
    const active = doc.activeElement;
    if (!(target instanceof Element) || !(active instanceof HTMLElement) || !target.contains(active)) {
      pending = null;
      return;
    }
    const selector = focusSelector(active);
    if (selector === null) {
      pending = null;
      return;
    }
    const textual = active instanceof HTMLInputElement && selectableTextTypes.has(active.type);
    const typed = active instanceof HTMLInputElement && (textual || active.type === "number");
    pending = {
      selector,
      fallback: active.dataset.focusFallback ?? null,
      scope: scopeOf(target),
      value: typed ? active.value : null,
      start: textual ? active.selectionStart : null,
      end: textual ? active.selectionEnd : null,
    };
  }

  // The `onAfterSwap` helper restores focus as soon as the new fragment is in place. Focus that sits elsewhere is only restored when htmx
  // has already focused the same control, so the caret can still be restored.
  function onAfterSwap(): void {
    const record = pending;
    pending = null;
    if (record === null) {
      return;
    }
    const root: Readonly<Pick<ParentNode, "querySelector">> | null =
      record.scope === null ? doc : doc.querySelector(`[data-fragment="${escapeAttr(record.scope)}"]`);
    if (root === null) {
      return;
    }
    const next =
      root.querySelector<HTMLElement>(record.selector) ??
      (record.fallback === null ? null : root.querySelector<HTMLElement>(record.fallback));
    if (next === null) {
      return;
    }
    const current = doc.activeElement;
    const lost = current === null || current === doc.body;
    if (lost) {
      next.focus({ preventScroll: true });
    } else if (current !== next) {
      return;
    }
    if (record.value !== null && next instanceof HTMLInputElement && next.value !== record.value) {
      next.value = record.value;
    }
    if (next instanceof HTMLInputElement && next.type === "number") {
      placeCaretAtEnd(next);
    } else if (record.start !== null && record.end !== null && next instanceof HTMLInputElement) {
      next.setSelectionRange(record.start, record.end);
    }
  }

  // The `onSwapFailed` helper forgets the record of a swap that did not happen, so a later swap starts clean.
  function onSwapFailed(): void {
    pending = null;
  }

  doc.addEventListener("htmx:beforeSwap", onBeforeSwap);
  doc.addEventListener("htmx:afterSwap", onAfterSwap);
  doc.addEventListener("htmx:responseError", onSwapFailed);
  doc.addEventListener("htmx:sendError", onSwapFailed);
  doc.addEventListener("htmx:swapError", onSwapFailed);
  return () => {
    doc.removeEventListener("htmx:beforeSwap", onBeforeSwap);
    doc.removeEventListener("htmx:afterSwap", onAfterSwap);
    doc.removeEventListener("htmx:responseError", onSwapFailed);
    doc.removeEventListener("htmx:sendError", onSwapFailed);
    doc.removeEventListener("htmx:swapError", onSwapFailed);
  };
}

initSwapFocus(document);
