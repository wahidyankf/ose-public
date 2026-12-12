// Applies the saved colour theme before the first paint, then handles the header
// theme toggle. A same-origin file, not an inline script, so the content security
// policy needs no unsafe-inline. The storage key and values match the old site
// (next-themes): the "theme" key holds "light", "dark", or "system". "system" (and
// no saved choice) follows prefers-color-scheme through the stylesheet.
(function () {
  "use strict";

  var KEY = "theme";
  var NEXT = { light: "dark", dark: "system", system: "light" };
  var root = document.documentElement;

  root.classList.add("js");

  function read() {
    try {
      var value = window.localStorage.getItem(KEY);
      return value === "light" || value === "dark" ? value : "system";
    } catch (error) {
      return "system";
    }
  }

  function apply(choice) {
    if (choice === "system") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", choice);
    }
  }

  apply(read());

  document.addEventListener("click", function (event) {
    var target = event.target;
    var toggle = target && target.closest ? target.closest("[data-theme-toggle]") : null;
    if (!toggle) return;

    var choice = NEXT[read()];
    try {
      window.localStorage.setItem(KEY, choice);
    } catch (error) {
      // Storage is unavailable (private mode): the choice still applies to this page.
    }
    apply(choice);
  });
})();
