// Keeps keyboard focus inside a tool after htmx replaces its fragment. The swap removes the control that held focus, so focus
// falls to the body and a second arrow key or the next Tab starts from the top. Before the swap this script records the
// focused control's identity; after the swap it focuses the control with the same identity in the new fragment, or the
// fragment's named fallback, and restores the caret or selection of a text input. A swap that a control outside the
// fragment starts never moves focus, and focus the user has moved elsewhere is left where it is.

const selectableTextTypes = new Set(["text", "search", "url", "tel", "password"]);

type Pending = {
  selector: string;
  fallback: string | null;
  scope: string | null;
  start: number | null;
  end: number | null;
};

// escapeAttr escapes a value for use inside a double-quoted CSS attribute selector.
export function escapeAttr(value: string): string {
  return value.replace(/["\\]/g, "\\$&");
}

// focusSelector returns a selector that finds the same control in a re-rendered fragment, or null when the control carries
// no identity. The identity is the explicit data-focus-key, else the id, else the radio's name and value, else the name.
export function focusSelector(el: HTMLElement): string | null {
  const key = el.getAttribute("data-focus-key");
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

// initSwapFocus wires the focus restoration into the document and returns a function that removes its listeners.
export function initSwapFocus(doc: Document): () => void {
  let pending: Pending | null = null;

  // onBeforeSwap records the focused control when it sits inside the element htmx is about to replace.
  function onBeforeSwap(event: Event): void {
    const target = (event as CustomEvent<{ target?: unknown }>).detail?.target;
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
    pending = {
      selector,
      fallback: active.getAttribute("data-focus-fallback"),
      scope: target.getAttribute("data-fragment"),
      start: textual ? (active as HTMLInputElement).selectionStart : null,
      end: textual ? (active as HTMLInputElement).selectionEnd : null,
    };
  }

  // onAfterSettle restores focus once the new fragment is in place. Focus that sits elsewhere is only restored when htmx has
  // already focused the same control, so the caret can still be restored.
  function onAfterSettle(): void {
    const record = pending;
    pending = null;
    if (record === null) {
      return;
    }
    const root: ParentNode | null =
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
    if (record.start !== null && record.end !== null && next instanceof HTMLInputElement) {
      next.setSelectionRange(record.start, record.end);
    }
  }

  // onSwapFailed forgets the record of a swap that did not happen, so a later swap starts clean.
  function onSwapFailed(): void {
    pending = null;
  }

  doc.addEventListener("htmx:beforeSwap", onBeforeSwap);
  doc.addEventListener("htmx:afterSettle", onAfterSettle);
  doc.addEventListener("htmx:responseError", onSwapFailed);
  doc.addEventListener("htmx:sendError", onSwapFailed);
  doc.addEventListener("htmx:swapError", onSwapFailed);
  return () => {
    doc.removeEventListener("htmx:beforeSwap", onBeforeSwap);
    doc.removeEventListener("htmx:afterSettle", onAfterSettle);
    doc.removeEventListener("htmx:responseError", onSwapFailed);
    doc.removeEventListener("htmx:sendError", onSwapFailed);
    doc.removeEventListener("htmx:swapError", onSwapFailed);
  };
}

initSwapFocus(document);
