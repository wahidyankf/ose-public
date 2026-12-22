// The calculator address follows the state the page shows. The server encodes the canonical query for the state it decoded
// (defaults are omitted, invalid values fall back), and the page root carries it. When the address the reader opened differs,
// the address is rewritten in place with replaceState, so no history entry is added (old www URL-001, URL-002, URL-012).
// The empty savings state also moves focus to the gross salary input, so the reader can type a salary straight away (row 59).

type AddressLocation = Readonly<Pick<Location, "pathname" | "search" | "hash">>;
type AddressHistory = Readonly<{ replaceState: History["replaceState"]; state: unknown }>;

/**
 * The `syncCalculatorAddress` helper rewrites the address to the canonical query. It returns true when it rewrote the address.
 * @param {AddressLocation} location - The current address, including its path, query and fragment.
 * @param {AddressHistory} history - The history state and replacement operation used to update the current entry.
 * @param {string | null} canonicalQuery - The server's query without a leading question mark, or null when unavailable.
 * @returns {boolean} True when the current history entry was replaced, otherwise false.
 */
export function syncCalculatorAddress(
  location: AddressLocation,
  history: AddressHistory,
  canonicalQuery: string | null,
): boolean {
  if (canonicalQuery === null) {
    return false;
  }
  if (location.search.replace(/^\?/u, "") === canonicalQuery) {
    return false;
  }
  const search = canonicalQuery === "" ? "" : `?${canonicalQuery}`;
  history.replaceState(history.state, "", `${location.pathname}${search}${location.hash}`);
  return true;
}

/**
 * The `focusEmptyGrossInput` helper moves focus to the gross salary input when the empty savings state marks it.
 * @param {Readonly<Pick<Document, "querySelector">>} doc - The document searched for the input marked for initial focus.
 * @returns {boolean} True when the marked input was found and focused, otherwise false.
 */
export function focusEmptyGrossInput(doc: Readonly<Pick<Document, "querySelector">>): boolean {
  const input = doc.querySelector<HTMLInputElement>('[data-focus-when-empty="true"]');
  if (input === null) {
    return false;
  }
  input.focus();
  return true;
}

/**
 * The `initCalculatorAddress` helper applies the canonical address and the empty-state focus once, when the page loads.
 * @param {Readonly<Pick<Document, "querySelector">>} doc - The calculator document providing its canonical-query and focus markers.
 * @param {Readonly<{ location: AddressLocation; history: AddressHistory }>} win - The address and history operations used to synchronize the current entry.
 */
export function initCalculatorAddress(
  doc: Readonly<Pick<Document, "querySelector">>,
  win: Readonly<{ location: AddressLocation; history: AddressHistory }>,
): void {
  const root = doc.querySelector<HTMLElement>("[data-canonical-query]");
  syncCalculatorAddress(win.location, win.history, root?.dataset.canonicalQuery ?? null);
  focusEmptyGrossInput(doc);
}
