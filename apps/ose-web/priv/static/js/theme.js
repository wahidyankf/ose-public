// Applies the saved colour theme before the first paint, then handles the header
// theme toggle. A same-origin file, not an inline script, so the content security
// policy needs no unsafe-inline. The storage key and values match the old site
// (next-themes): the "theme" key holds "light", "dark", or "system". "system" (and
// no saved choice) follows prefers-color-scheme through the stylesheet.
(function () {
  "use strict";

  const KEY = "theme";
  const THEME_ATTRIBUTE = "data-theme";
  const NEXT = { light: "dark", dark: "system", system: "light" };
  const root = document.documentElement;

  root.classList.add("js");

  function read() {
    try {
      const value = window.localStorage.getItem(KEY);
      return value === "light" || value === "dark" ? value : "system";
    } catch {
      return "system";
    }
  }

  function apply(choice) {
    if (choice === "system") {
      root.removeAttribute(THEME_ATTRIBUTE);
    } else {
      root.setAttribute(THEME_ATTRIBUTE, choice);
    }
  }

  apply(read());

  document.addEventListener("click", function (event) {
    const target = event.target;
    const toggle = target && target.closest ? target.closest("[data-theme-toggle]") : null;
    if (!toggle) return;

    const choice = NEXT[read()];
    try {
      window.localStorage.setItem(KEY, choice);
    } catch {
      // Storage is unavailable (private mode): the choice still applies to this page.
    }
    apply(choice);
  });
})();
