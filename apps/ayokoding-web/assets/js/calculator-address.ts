// The calculator address follows the state the page shows. The server encodes the canonical query for the state it decoded
// (defaults are omitted, invalid values fall back), and the page root carries it. When the address the reader opened differs,
// the address is rewritten in place with replaceState, so no history entry is added (old www URL-001, URL-002, URL-012).
// The empty savings state also moves focus to the gross salary input, so the reader can type a salary straight away (row 59).

/** syncCalculatorAddress rewrites the address to the canonical query. It returns true when it rewrote the address. */
export function syncCalculatorAddress(
  location: Pick<Location, "pathname" | "search" | "hash">,
  history: Pick<History, "replaceState" | "state">,
  canonicalQuery: string | null,
): boolean {
  if (canonicalQuery === null) return false;
  if (location.search.replace(/^\?/, "") === canonicalQuery) return false;
  const search = canonicalQuery === "" ? "" : `?${canonicalQuery}`;
  history.replaceState(history.state, "", `${location.pathname}${search}${location.hash}`);
  return true;
}

/** focusEmptyGrossInput moves focus to the gross salary input when the empty savings state marks it. */
export function focusEmptyGrossInput(doc: Document): boolean {
  const input = doc.querySelector<HTMLInputElement>('[data-focus-when-empty="true"]');
  if (input === null) return false;
  input.focus();
  return true;
}

/** initCalculatorAddress applies the canonical address and the empty-state focus once, when the page loads. */
export function initCalculatorAddress(doc: Document, win: Pick<Window, "location" | "history">): void {
  const root = doc.querySelector<HTMLElement>("[data-canonical-query]");
  syncCalculatorAddress(win.location, win.history, root?.dataset["canonicalQuery"] ?? null);
  focusEmptyGrossInput(doc);
}
