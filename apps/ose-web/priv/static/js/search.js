// Progressive enhancement for the header search. Without JavaScript the search
// button is a plain link to the search page. With it, the button and Cmd/Ctrl+K open
// a native modal dialog whose results come from /api/search as links. Queries are
// debounced, and a response that arrives after a newer query is dropped.
(function () {
  "use strict";

  var DEBOUNCE_MS = 200;
  var MIN_QUERY = 2;

  var dialog = document.getElementById("search-dialog");
  if (!dialog || typeof dialog.showModal !== "function") return;

  var input = dialog.querySelector('input[name="q"]');
  var list = document.getElementById("search-results");
  var statusNode = dialog.querySelector('[role="status"]');
  var closeButton = dialog.querySelector("[data-search-close]");
  var timer = null;
  var sequence = 0;

  function open() {
    if (!dialog.open) dialog.showModal();
    input.focus();
    input.select();
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  function setStatus(text) {
    statusNode.textContent = text;
    statusNode.hidden = text === "";
  }

  function clearResults() {
    list.replaceChildren();
  }

  function links() {
    return Array.prototype.slice.call(list.querySelectorAll("a"));
  }

  function onResultKey(event) {
    var all = links();
    var index = all.indexOf(event.currentTarget);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (index < all.length - 1) all[index + 1].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (index > 0) all[index - 1].focus();
      else input.focus();
    }
  }

  function renderResults(results) {
    clearResults();
    results.forEach(function (result) {
      var item = document.createElement("li");
      var link = document.createElement("a");
      var title = document.createElement("span");
      var excerpt = document.createElement("span");
      link.href = result.href;
      title.className = "search-result-title";
      title.textContent = result.title;
      excerpt.className = "search-result-excerpt";
      excerpt.textContent = result.excerpt;
      link.append(title, excerpt);
      link.addEventListener("keydown", onResultKey);
      item.append(link);
      list.append(item);
    });
    setStatus(results.length === 0 ? "No results found." : "");
  }

  function search(query) {
    var current = ++sequence;
    fetch("/api/search?q=" + encodeURIComponent(query), {
      headers: { accept: "application/json" },
      credentials: "same-origin",
    })
      .then(function (response) {
        if (!response.ok) throw new Error("search failed");
        return response.json();
      })
      .then(function (results) {
        if (current === sequence) renderResults(results);
      })
      .catch(function () {
        if (current !== sequence) return;
        clearResults();
        setStatus("Search is unavailable. Try the search page.");
      });
  }

  document.querySelectorAll("[data-search-open]").forEach(function (trigger) {
    trigger.addEventListener("click", function (event) {
      // Let modified clicks (open in a new tab) and other buttons use the plain link.
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      open();
    });
  });

  if (closeButton) closeButton.addEventListener("click", close);

  document.addEventListener("keydown", function (event) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (dialog.open) close();
      else open();
    }
  });

  // A click on the dialog element itself, outside its panel, is a backdrop click.
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) close();
  });

  input.addEventListener("input", function () {
    window.clearTimeout(timer);
    var query = input.value.trim();
    if (query.length < MIN_QUERY) {
      sequence++;
      clearResults();
      setStatus("Type to search...");
      return;
    }
    timer = window.setTimeout(function () {
      search(query);
    }, DEBOUNCE_MS);
  });

  input.addEventListener("keydown", function (event) {
    var all = links();
    if (event.key === "ArrowDown" && all.length > 0) {
      event.preventDefault();
      all[0].focus();
    } else if (event.key === "Enter" && all.length > 0) {
      event.preventDefault();
      window.location.assign(all[0].href);
    }
  });
})();
