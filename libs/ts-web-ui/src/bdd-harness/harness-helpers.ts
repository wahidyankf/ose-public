import { HUES } from "#ui/index";
import { optionalFixtureChoice } from "#ui/utils/fixture-choice";
// Shared state helpers for the BDD verification harness: URL parameters, labels, and tab fixtures.

type HueName = (typeof HUES)[number];

export const VIEW_LABEL = "View";

export const SHOW_HIDDEN_LABEL = "Show hidden";

export const SMALL_LABEL = "Small";

export const LARGE_LABEL = "Large";

export const CARD_TITLE_LABEL = "Card Title";

export const CARD_DESCRIPTION = "Card description text";

export const CARD_CONTENT = "Card content here";

export const CARD_FOOTER = "Card footer here";

export const OPEN_LABEL = "Open";

export const TEST_DIALOG_LABEL = "Test Dialog";

export const DIALOG_VERIFICATION_CONTENT = "Dialog verification content";

export const EMAIL_LABEL = "Email";

export const SHEET_CONTENT = "Sheet content";

export const PANEL_CONTENT = "Panel content";

export const EMPTY_COMMAND_MESSAGE = "No matching commands";

export const ACCOUNT_LABEL = "Account";

export const PROFILE_LABEL = "Profile";

export const BILLING_LABEL = "Billing";

export const LOG_OUT_LABEL = "Log out";

export const OVERVIEW_LABEL = "Overview";

export const DETAILS_LABEL = "Details";

export const OVERVIEW_PANEL_TEXT = "Overview panel";

export const DETAILS_PANEL_TEXT = "Details panel";

export const LONG_SCROLL_CONTENT = "Long content";

export const LONG_PAGE_TEXT = "Long page";

export const tabs = [
  { id: "home", label: "Home", icon: "home" },
  { id: "history", label: "History", icon: "history" },
  { id: "settings", label: "Settings", icon: "settings" },
];

export function query(): globalThis.URLSearchParams {
  return new globalThis.URLSearchParams(typeof window === "undefined" ? "" : globalThis.window.location.search);
}

export function updateURL(next: string): void {
  const url = new globalThis.URL(globalThis.location.href);
  if (next) {
    url.searchParams.set("q", next);
  } else {
    url.searchParams.delete("q");
  }
  globalThis.history.replaceState(null, "", url.toString());
}

export function initialHarnessHue(caseName: string, value: string | null): HueName {
  if (caseName !== "hue-picker") {
    return "teal";
  }
  return optionalFixtureChoice(HUES, value, "hue picker value") ?? "teal";
}
