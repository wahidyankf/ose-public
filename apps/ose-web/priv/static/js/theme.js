// Applies the saved colour theme before the first paint, then handles the header
// theme toggle. A same-origin file, not an inline script, so the content security
// policy needs no unsafe-inline. The storage key and values match the old site
// (next-themes): the "theme" key holds "light", "dark", or "system". "system" (and
// no saved choice) follows prefers-color-scheme through the stylesheet.
(function initializeTheme() {
  /** @typedef {"light" | "dark" | "system"} Theme */
  const KEY = "theme";
  const THEME_ATTRIBUTE = "data-theme";
  /** @type {Record<Theme, Theme>} */
  const NEXT = { light: "dark", dark: "system", system: "light" };
  const root = document.documentElement;

  root.classList.add("js");

  /** @returns {Theme} */
  function read() {
    try {
      const value = globalThis.localStorage.getItem(KEY);
      return value === "light" || value === "dark" ? value : "system";
    } catch {
      return "system";
    }
  }

  /** @param {Theme} choice */
  function apply(choice) {
    if (choice === "system") {
      root.removeAttribute(THEME_ATTRIBUTE);
    } else {
      root.setAttribute(THEME_ATTRIBUTE, choice);
    }
  }

  apply(read());

  document.addEventListener("click", (event) => {
    const { target } = event;
    const toggle = target instanceof Element ? target.closest("[data-theme-toggle]") : null;
    if (!toggle) {
      return;
    }

    const choice = NEXT[read()];
    try {
      globalThis.localStorage.setItem(KEY, choice);
    } catch {
      // Storage is unavailable (private mode): the choice still applies to this page.
    }
    apply(choice);
  });
})();
