// The phone navigation sheet offers two widths: the default 280 px and the wide 360 px. The reader's choice is stored
// under one key in local storage, and only the two presets are accepted: any other stored value falls back to the
// default. Storage can be blocked, in which case the choice applies to the current page only.

export const MOBILE_NAV_WIDTH_KEY = "ayokoding-mobilenav-width";

const DEFAULT_WIDTH = "280";
const PRESETS: ReadonlySet<string> = new Set(["280", "360"]);

function isPreset(value: string | null | undefined): value is string {
  return value !== null && value !== undefined && PRESETS.has(value);
}

function readStoredWidth(storage: Readonly<Pick<Storage, "getItem">> | null): string | null {
  try {
    return storage ? storage.getItem(MOBILE_NAV_WIDTH_KEY) : null;
  } catch {
    return null;
  }
}

function readWidth(storage: Readonly<Pick<Storage, "getItem">> | null): string {
  const stored = readStoredWidth(storage);
  return isPreset(stored) ? stored : DEFAULT_WIDTH;
}

function storeWidth(storage: Readonly<Pick<Storage, "setItem">> | null, width: string): void {
  try {
    storage?.setItem(MOBILE_NAV_WIDTH_KEY, width);
  } catch {
    // Storage can be blocked; the choice still applies to this page.
  }
}

// The `browserStorage` helper returns the page's local storage, or null when the browser blocks access to it.
export function browserStorage(): Storage | null {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

// The `initMobileNavWidth` helper applies the stored width to the sheet and keeps the width presets in step with it. A page with no
// sheet is left alone.
export function initMobileNavWidth(
  doc: Readonly<Pick<Document, "querySelector" | "querySelectorAll">>,
  storage: Readonly<Pick<Storage, "getItem" | "setItem">> | null,
): void {
  const sheet = doc.querySelector<HTMLElement>("#mobile-nav");
  if (!sheet) {
    return;
  }
  const buttons = [...doc.querySelectorAll<HTMLButtonElement>("[data-width-preset]")];
  const apply = (width: string): void => {
    sheet.dataset.width = width;
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.widthPreset === width));
    }
  };
  apply(readWidth(storage));
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const width = String(button.dataset.widthPreset);
      storeWidth(storage, width);
      apply(width);
    });
  }
}

initMobileNavWidth(document, browserStorage());
