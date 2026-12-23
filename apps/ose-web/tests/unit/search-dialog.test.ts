import { afterEach, beforeEach, expect, it, vi } from "vitest";

const DEBOUNCE_MS = 200;
const UNAVAILABLE = "Search is unavailable. Try the search page.";
const HTTP_UNAVAILABLE = 503;
const INVALID_TITLE = 12;
const RESULT_COUNT = 2;

function response(body: unknown): Response {
  return new globalThis.Response(JSON.stringify(body));
}

function key(name: string): KeyboardEvent {
  return new globalThis.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
}

// The jsdom environment does not implement the modal methods. The actual page uses a native dialog;
// this fixture supplies its open-state contract while the browser scenarios exercise the native methods.
function dialogPort(): HTMLDialogElement {
  const dialog = globalThis.document.querySelector("#search-dialog");
  if (!(dialog instanceof globalThis.HTMLDialogElement)) {
    throw new TypeError("Search fixture dialog is missing");
  }
  dialog.showModal = (): void => {
    dialog.open = true;
  };
  dialog.close = (): void => {
    dialog.open = false;
  };
  return dialog;
}

beforeEach(() => {
  vi.resetModules();
  globalThis.document.body.replaceChildren();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  globalThis.document.body.replaceChildren();
});

it("leaves the ordinary search link usable without a dialog", async () => {
  globalThis.document.body.innerHTML = '<a href="/search" data-search-open>Search</a>';
  await expect(vi.importActual<unknown>("#ose-web/search")).resolves.toBeDefined();
  expect(globalThis.document.querySelector("[data-search-open]")?.getAttribute("href")).toBe("/search");
});

it("rejects incomplete dialog markup before registering interaction handlers", async () => {
  globalThis.document.body.innerHTML = '<dialog id="search-dialog"></dialog>';
  dialogPort();
  await expect(vi.importActual<unknown>("#ose-web/search")).rejects.toThrow("Search dialog markup is incomplete");
});

// @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: The dialog handles a malformed search response
it("reports malformed API data and recovers for later genuine interactions", async () => {
  vi.useFakeTimers();
  globalThis.document.body.innerHTML = `
    <button type="button" data-search-open>Search</button>
    <dialog id="search-dialog">
      <input name="q" type="search" />
      <button type="button" data-search-close>Close</button>
      <ul id="search-results"></ul>
      <p role="status"></p>
    </dialog>`;
  const { document } = globalThis;
  const dialog = dialogPort();
  const input = document.querySelector('input[name="q"]');
  const opener = document.querySelector("[data-search-open]");
  const close = document.querySelector("[data-search-close]");
  const status = document.querySelector('[role="status"]');
  const results = document.querySelector("#search-results");
  if (
    !(input instanceof globalThis.HTMLInputElement) ||
    !(opener instanceof globalThis.HTMLButtonElement) ||
    !(close instanceof globalThis.HTMLButtonElement) ||
    !(status instanceof globalThis.HTMLElement) ||
    !(results instanceof globalThis.HTMLElement)
  ) {
    throw new TypeError("Search fixture is incomplete");
  }
  const fetch = vi.fn<typeof globalThis.fetch>();
  const assign = vi.fn<(href: string) => void>();
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("location", { assign });
  const submit = async (query: string): Promise<void> => {
    input.value = query;
    input.dispatchEvent(new globalThis.Event("input"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
  };

  await vi.importActual<unknown>("#ose-web/search");
  opener.dispatchEvent(new globalThis.MouseEvent("click", { ctrlKey: true, bubbles: true, cancelable: true }));
  expect(dialog.open).toBe(false);
  opener.click();
  expect(dialog.open).toBe(true);
  expect(document.activeElement).toBe(input);
  close.click();
  expect(dialog.open).toBe(false);
  document.dispatchEvent(new globalThis.KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true }));
  expect(dialog.open).toBe(true);

  await submit("a");
  expect(status.textContent).toBe("Type to search...");
  expect(fetch).not.toHaveBeenCalled();
  fetch.mockResolvedValueOnce(response([{ href: "/bad", title: INVALID_TITLE, excerpt: "bad" }]));
  await submit("bad");
  expect(fetch).toHaveBeenLastCalledWith("/api/search?q=bad", {
    headers: { accept: "application/json" },
    credentials: "same-origin",
  });
  expect(status.textContent).toBe(UNAVAILABLE);
  expect(status.hidden).toBe(false);
  expect(results.childElementCount).toBe(0);

  fetch.mockResolvedValueOnce(
    response([
      { href: "/first", title: "Alpha", excerpt: "first result" },
      { href: "/second", title: "Beta", excerpt: "second result" },
    ]),
  );
  await submit("valid");
  expect(status.hidden).toBe(true);
  expect(results.childElementCount).toBe(RESULT_COUNT);
  const [first, second] = results.querySelectorAll("a");
  if (first === undefined || second === undefined) {
    throw new Error("Expected both result links");
  }
  expect(first.textContent).toBe("Alphafirst result");
  expect(second.textContent).toBe("Betasecond result");
  input.dispatchEvent(key("ArrowDown"));
  expect(document.activeElement).toBe(first);
  first.dispatchEvent(key("ArrowDown"));
  expect(document.activeElement).toBe(second);
  second.dispatchEvent(key("ArrowUp"));
  expect(document.activeElement).toBe(first);
  first.dispatchEvent(key("ArrowUp"));
  expect(document.activeElement).toBe(input);
  input.dispatchEvent(key("Enter"));
  expect(assign).toHaveBeenCalledWith(first.href);

  fetch.mockResolvedValueOnce(response([]));
  await submit("empty");
  expect(status.textContent).toBe("No results found.");
  expect(results.childElementCount).toBe(0);
  fetch.mockResolvedValueOnce(new globalThis.Response("unavailable", { status: HTTP_UNAVAILABLE }));
  await submit("failed");
  expect(status.textContent).toBe(UNAVAILABLE);

  const initialReject = vi.fn<(reason: Readonly<Error>) => void>();
  let failOld: (reason: Readonly<Error>) => void = initialReject;
  const held = new Promise<Response>((_resolve, reject) => {
    failOld = reject;
  });
  expect(failOld).not.toBe(initialReject);
  fetch.mockReturnValueOnce(held).mockResolvedValueOnce(response([]));
  await submit("older");
  await submit("newer");
  failOld(new Error("stale failed response"));
  await vi.advanceTimersByTimeAsync(0);
  expect(status.textContent).toBe("No results found.");
  dialog.click();
  expect(dialog.open).toBe(false);
  document.dispatchEvent(new globalThis.KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
  expect(dialog.open).toBe(true);
  document.dispatchEvent(new globalThis.KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
  expect(dialog.open).toBe(false);
});
