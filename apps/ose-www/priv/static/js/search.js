// Progressive enhancement for the header search. Without JavaScript the search
// button is a plain link to the search page. With it, the button and Cmd/Ctrl+K open
// a native modal dialog whose results come from /api/search as links. Queries are
// debounced, and a response that arrives after a newer query is dropped.
(function initializeSearch() {
  const DEBOUNCE_MS = 200;
  const MIN_QUERY = 2;

  const dialogElement = document.querySelector("#search-dialog");
  if (
    typeof HTMLDialogElement === "undefined" ||
    !(dialogElement instanceof HTMLDialogElement) ||
    typeof dialogElement.showModal !== "function"
  ) {
    return;
  }
  const dialog = dialogElement;

  const inputElement = dialog.querySelector('input[name="q"]');
  const listElement = document.querySelector("#search-results");
  const statusElement = dialog.querySelector('[role="status"]');
  const closeButton = document.querySelector("[data-search-close]");
  if (
    !(inputElement instanceof HTMLInputElement) ||
    !(listElement instanceof HTMLElement) ||
    !(statusElement instanceof HTMLElement)
  ) {
    throw new TypeError("Search dialog markup is incomplete");
  }
  const input = inputElement;
  const list = listElement;
  const statusNode = statusElement;
  /** @type {ReturnType<typeof globalThis.setTimeout> | undefined} */
  let timer;
  let sequence = 0;

  /** @typedef {{ href: string, title: string, excerpt: string }} SearchResult */

  /**
   * @param {unknown} value
   * @returns {value is SearchResult}
   */
  function isSearchResult(value) {
    return (
      typeof value === "object" &&
      value !== null &&
      "href" in value &&
      "title" in value &&
      "excerpt" in value &&
      typeof value.href === "string" &&
      typeof value.title === "string" &&
      typeof value.excerpt === "string"
    );
  }

  function open() {
    if (!dialog.open) {
      dialog.showModal();
    }
    input.focus();
    input.select();
  }

  function close() {
    if (dialog.open) {
      dialog.close();
    }
  }

  /** @param {string} text */
  function setStatus(text) {
    statusNode.textContent = text;
    statusNode.hidden = text === "";
  }

  function clearResults() {
    list.replaceChildren();
  }

  function links() {
    return [...list.querySelectorAll("a")];
  }

  /** @param {KeyboardEvent} event */
  function onResultKey(event) {
    const all = links();
    const index = event.currentTarget instanceof HTMLAnchorElement ? all.indexOf(event.currentTarget) : -1;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = all[index + 1];
      if (next !== undefined) {
        next.focus();
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (index > 0) {
        all[index - 1]?.focus();
      } else {
        input.focus();
      }
    }
  }

  /** @param {SearchResult[]} results */
  function renderResults(results) {
    clearResults();
    for (const result of results) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      const title = document.createElement("span");
      const excerpt = document.createElement("span");
      link.href = result.href;
      title.className = "search-result-title";
      title.textContent = result.title;
      excerpt.className = "search-result-excerpt";
      excerpt.textContent = result.excerpt;
      link.append(title, excerpt);
      link.addEventListener("keydown", onResultKey);
      item.append(link);
      list.append(item);
    }
    setStatus(results.length === 0 ? "No results found." : "");
  }

  /** @param {string} query */
  async function search(query) {
    const current = ++sequence;
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
        headers: { accept: "application/json" },
        credentials: "same-origin",
      });
      if (!response.ok) {
        throw new Error("search failed");
      }
      /** @type {unknown} */
      const results = await response.json();
      if (!Array.isArray(results) || !results.every((result) => isSearchResult(result))) {
        throw new TypeError("Invalid search response");
      }
      if (current === sequence) {
        renderResults(results);
      }
    } catch {
      if (current !== sequence) {
        return;
      }
      clearResults();
      setStatus("Search is unavailable. Try the search page.");
    }
  }

  for (const trigger of document.querySelectorAll("[data-search-open]")) {
    trigger.addEventListener("click", (event) => {
      // Let modified clicks (open in a new tab) and other buttons use the plain link.
      if (
        !(event instanceof MouseEvent) ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey
      ) {
        return;
      }
      event.preventDefault();
      open();
    });
  }

  if (closeButton) {
    closeButton.addEventListener("click", close);
  }

  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (dialog.open) {
        close();
      } else {
        open();
      }
    }
  });

  // A click on the dialog element itself, outside its panel, is a backdrop click.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      close();
    }
  });

  input.addEventListener("input", () => {
    globalThis.clearTimeout(timer);
    const query = input.value.trim();
    if (query.length < MIN_QUERY) {
      sequence++;
      clearResults();
      setStatus("Type to search...");
      return;
    }
    timer = globalThis.setTimeout(async () => {
      await search(query);
    }, DEBOUNCE_MS);
  });

  input.addEventListener("keydown", (event) => {
    const [first] = links();
    if (event.key === "ArrowDown" && first !== undefined) {
      event.preventDefault();
      first.focus();
    } else if (event.key === "Enter" && first !== undefined) {
      event.preventDefault();
      globalThis.location.assign(first.href);
    }
  });
})();
