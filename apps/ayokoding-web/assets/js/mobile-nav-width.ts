// The phone navigation sheet offers two widths: the default 280 px and the wide 360 px. The reader's choice is stored
// under one key in local storage, and only the two presets are accepted: any other stored value falls back to the
// default. Storage can be blocked, in which case the choice applies to the current page only.

export const MOBILE_NAV_WIDTH_KEY = "ayokoding-mobilenav-width";

const DEFAULT_WIDTH = "280";
const PRESETS: readonly string[] = ["280", "360"];

function isPreset(value: string | null | undefined): value is string {
  return value !== null && value !== undefined && PRESETS.includes(value);
}

function readWidth(storage: Storage | null): string {
  let stored: string | null = null;
  try {
    stored = storage ? storage.getItem(MOBILE_NAV_WIDTH_KEY) : null;
  } catch {
    stored = null;
  }
  return isPreset(stored) ? stored : DEFAULT_WIDTH;
}

function storeWidth(storage: Storage | null, width: string): void {
  try {
    storage?.setItem(MOBILE_NAV_WIDTH_KEY, width);
  } catch {
    // Storage can be blocked; the choice still applies to this page.
  }
}

// browserStorage returns the page's local storage, or null when the browser blocks access to it.
export function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// initMobileNavWidth applies the stored width to the sheet and keeps the width presets in step with it. A page with no
// sheet is left alone.
export function initMobileNavWidth(doc: Document, storage: Storage | null): void {
  const sheet = doc.getElementById("mobile-nav");
  if (!sheet) return;
  const buttons = Array.from(doc.querySelectorAll<HTMLButtonElement>("[data-width-preset]"));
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
