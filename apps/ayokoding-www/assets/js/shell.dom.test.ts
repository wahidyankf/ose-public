// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bootShell, initShell, preserveLocaleSwitchHrefs, setCopyrightYear, setMobileNav, tabStops } from "./shell";

const FIXTURE_COPYRIGHT_YEAR = 2031;
const EXPECTED_ACTIVATION_COUNT = 2;

// The shell markup layout.html renders: the header with the skip link, the navigation opener, and the language menu; the
// phone sheet with its overlay, width presets, closer, and navigation tree; and the main landmark the skip link targets.
function shellMarkup(): string {
  return `
    <header data-shell="header">
      <a class="skip-link" href="#main">Skip to content</a>
      <button type="button" data-nav-opener aria-expanded="false" aria-controls="mobile-nav" id="opener">Open</button>
      <div data-locale>
        <button type="button" data-locale-trigger aria-haspopup="menu" aria-expanded="false" aria-controls="locale-menu" id="trigger">English</button>
        <div id="locale-menu" role="menu" data-locale-menu hidden>
          <a role="menuitem" href="/en" hreflang="en" data-locale-switch data-locale-current aria-current="true" id="en">English</a>
          <a role="menuitem" href="/id" hreflang="id" data-locale-switch id="id">Bahasa Indonesia</a>
          <a role="menuitem" href="/en/no-language" data-locale-switch id="nolang">No language</a>
        </div>
      </div>
    </header>
    <div data-nav-overlay hidden id="overlay"></div>
    <div id="mobile-nav" data-nav="mobile" hidden>
      <button type="button" data-width-preset="280" aria-pressed="true" id="preset">Default</button>
      <button type="button" data-nav-closer aria-label="Close" id="closer">x</button>
      <nav aria-label="Mobile navigation">
        <a href="/en/browse" id="learn">Learn</a>
        <details id="category">
          <summary>Category <a href="/en/category" id="category-link">Category</a></summary>
          <a href="/en/hidden" id="hidden-child">Hidden child</a>
        </details>
      </nav>
    </div>
    <main id="main" tabindex="-1">Main</main>
    <footer><span data-year>0000</span></footer>`;
}

function el(id: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[id="${id}"]`);
  if (found === null) {
    throw new Error(`no element #${id}`);
  }
  return found;
}

let teardown: (() => void) | null = null;

beforeEach(() => {
  document.body.innerHTML = shellMarkup();
  teardown = bootShell(document);
});

afterEach(() => {
  teardown?.();
  teardown = null;
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("bootShell", () => {
  it("leaves a document without the shell header alone", () => {
    document.body.innerHTML = "<main>Plain</main>";
    expect(bootShell(document)).toBeNull();
  });

  it("wires the shell on a page that renders it and returns the teardown", () => {
    expect(teardown).toEqual(expect.any(Function));
  });
});

describe("setMobileNav", () => {
  it("opens the sheet and its overlay and sets the opener's aria-expanded", () => {
    setMobileNav(document, true);
    expect(el("mobile-nav").hasAttribute("hidden")).toBe(false);
    expect(el("overlay").hasAttribute("hidden")).toBe(false);
    expect(el("opener").getAttribute("aria-expanded")).toBe("true");
  });

  it("closes the sheet and its overlay and clears the opener's aria-expanded", () => {
    setMobileNav(document, true);
    setMobileNav(document, false);
    expect(el("mobile-nav").hasAttribute("hidden")).toBe(true);
    expect(el("overlay").hasAttribute("hidden")).toBe(true);
    expect(el("opener").getAttribute("aria-expanded")).toBe("false");
  });

  it("tolerates a document without the sheet, the overlay, or the opener", () => {
    document.body.innerHTML = "";
    expect(() => {
      setMobileNav(document, true);
    }).not.toThrow();
    expect(() => {
      setMobileNav(document, false);
    }).not.toThrow();
  });
});

describe("skip link", () => {
  it("focuses the main content, prevents the bare jump, and keeps the hash on #main", () => {
    const replace = vi.spyOn(globalThis.history, "replaceState");
    const link = document.querySelector(".skip-link");
    if (!(link instanceof globalThis.HTMLElement)) {
      throw new TypeError("missing skip link fixture");
    }
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(el("main"));
    expect(replace).toHaveBeenCalledWith(null, "", "#main");
  });

  it("moves focus even when the browser blocks the history update", () => {
    vi.spyOn(globalThis.history, "replaceState").mockImplementation(() => {
      throw new Error("blocked");
    });
    el("main").blur();
    document.querySelector<HTMLElement>(".skip-link")?.click();
    expect(document.activeElement).toBe(el("main"));
  });

  it("leaves the click alone when the page has no main content", () => {
    el("main").remove();
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    document.querySelector<HTMLElement>(".skip-link")?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe("mobile navigation sheet", () => {
  it("opens from the opener and closes from the closer, returning focus to the opener", () => {
    el("opener").click();
    expect(el("mobile-nav").hasAttribute("hidden")).toBe(false);
    el("closer").click();
    expect(el("mobile-nav").hasAttribute("hidden")).toBe(true);
    expect(document.activeElement).toBe(el("opener"));
  });

  it("closes from the overlay and returns focus to the opener", () => {
    el("opener").click();
    el("overlay").click();
    expect(el("mobile-nav").hasAttribute("hidden")).toBe(true);
    expect(document.activeElement).toBe(el("opener"));
  });

  it("closes on Escape only while open, and returns focus to the opener", () => {
    el("opener").click();
    el("learn").focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(el("mobile-nav").hasAttribute("hidden")).toBe(true);
    expect(document.activeElement).toBe(el("opener"));
    expect(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))).not.toThrow();
  });

  it("ignores other keys and clicks that are not on the shell controls", () => {
    el("opener").click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(el("mobile-nav").hasAttribute("hidden")).toBe(false);
    el("main").click();
    expect(el("mobile-nav").hasAttribute("hidden")).toBe(false);
    document.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(el("mobile-nav").hasAttribute("hidden")).toBe(false);
  });

  it("still returns focus to the opener on an overlay press while the sheet is closed", () => {
    el("overlay").click();
    expect(document.activeElement).toBe(el("opener"));
    expect(el("mobile-nav").hasAttribute("hidden")).toBe(true);
  });
});

describe("language menu", () => {
  it("opens from its trigger, reports aria-expanded, and closes on the second press", () => {
    el("trigger").click();
    expect(el("locale-menu").hidden).toBe(false);
    expect(el("trigger").getAttribute("aria-expanded")).toBe("true");
    el("trigger").click();
    expect(el("locale-menu").hidden).toBe(true);
    expect(el("trigger").getAttribute("aria-expanded")).toBe("false");
  });

  it("closes on an outside press and keeps the menu open for a press inside it", () => {
    el("trigger").click();
    el("locale-menu").click();
    expect(el("locale-menu").hidden).toBe(false);
    el("main").click();
    expect(el("locale-menu").hidden).toBe(true);
  });

  it("closes on Escape and returns focus to the trigger, and ignores Escape while closed", () => {
    el("trigger").click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(el("locale-menu").hidden).toBe(true);
    expect(document.activeElement).toBe(el("trigger"));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(el("locale-menu").hidden).toBe(true);
  });

  it("places the menu only when it has a positioned wrapper", () => {
    el("trigger").click();
    expect(el("locale-menu").style.left).toBe("");
    el("trigger").click();
    Object.defineProperty(el("locale-menu"), "offsetParent", { configurable: true, get: () => el("main") });
    el("trigger").click();
    expect(el("locale-menu").style.right).toBe("auto");
    expect(el("locale-menu").style.left).toMatch(/px$/u);
  });
});

describe("preserveLocaleSwitchHrefs", () => {
  it("points each switch at the same page in the other locale, keeping the rest of the path and the query", () => {
    preserveLocaleSwitchHrefs(document, { pathname: "/en/browse/go", search: "?q=go" });
    expect(el("id").getAttribute("href")).toBe("/id/browse/go?q=go");
    expect(el("en").getAttribute("href")).toBe("/en/browse/go?q=go");
  });

  it("uses the locale root when the path has no rest, and treats an empty path as the root", () => {
    preserveLocaleSwitchHrefs(document, { pathname: "/en", search: "" });
    expect(el("id").getAttribute("href")).toBe("/id");
    preserveLocaleSwitchHrefs(document, { pathname: "", search: "" });
    expect(el("id").getAttribute("href")).toBe("/id");
  });

  it("leaves a switch without a target language alone", () => {
    preserveLocaleSwitchHrefs(document, { pathname: "/en/x", search: "" });
    expect(el("nolang").getAttribute("href")).toBe("/en/no-language");
  });
});

describe("setCopyrightYear", () => {
  it("writes the year into each footer slot", () => {
    setCopyrightYear(document, FIXTURE_COPYRIGHT_YEAR);
    expect(document.querySelector("[data-year]")?.textContent).toBe("2031");
  });
});

describe("initShell", () => {
  it("writes the current year and the locale links when the shell starts", () => {
    teardown?.();
    teardown = null;
    document.body.innerHTML = shellMarkup();
    const dispose = initShell(document);
    expect(document.querySelector("[data-year]")?.textContent).toBe(String(new Date().getFullYear()));
    expect(el("id").getAttribute("href")).toBe("/id");
    dispose();
  });

  it("removes its document listeners when the teardown runs", () => {
    teardown?.();
    teardown = null;
    document.body.innerHTML = shellMarkup();
    const dispose = initShell(document);
    dispose();
    el("opener").click();
    expect(el("mobile-nav").hasAttribute("hidden")).toBe(true);
  });
});

// The new shell behaviour (P8T-06, P8T-07, P8T-15): the phone sheet is a modal that moves focus in, contains Tab, and makes
// the page behind it inert; the skip link lands on the article; and the language menu has a keyboard model.
function key(
  target: Readonly<Pick<EventTarget, "dispatchEvent">>,
  name: string,
  init: Readonly<Pick<KeyboardEventInit, "shiftKey">> = {},
): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

describe("phone sheet as a modal", () => {
  it("moves focus to the first control in the sheet when it opens", () => {
    el("opener").click();
    expect(document.activeElement).toBe(el("preset"));
  });

  it("makes the page behind the sheet inert while it is open and restores it when it closes", () => {
    el("opener").click();
    expect(el("main").hasAttribute("inert")).toBe(true);
    expect(el("opener").closest("header")?.hasAttribute("inert")).toBe(true);
    expect(el("mobile-nav").hasAttribute("inert")).toBe(false);
    el("closer").click();
    expect(el("main").hasAttribute("inert")).toBe(false);
    expect(el("opener").closest("header")?.hasAttribute("inert")).toBe(false);
  });

  it("keeps an inert the page set on its own content", () => {
    document.querySelector("footer")?.setAttribute("inert", "");
    el("opener").click();
    el("closer").click();
    expect(document.querySelector("footer")?.hasAttribute("inert")).toBe(true);
  });

  it("holds Tab on the last control and wraps it to the first", () => {
    el("opener").click();
    el("category-link").focus();
    const event = key(el("category-link"), "Tab");
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(el("preset"));
  });

  it("holds Shift+Tab on the first control and wraps it to the last visible control", () => {
    el("opener").click();
    el("preset").focus();
    const event = key(el("preset"), "Tab", { shiftKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(el("category-link"));
  });

  it("brings focus back inside the sheet from outside it on Tab", () => {
    el("opener").click();
    el("opener").focus();
    const event = key(el("opener"), "Tab");
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(el("preset"));
  });

  it("lets Tab move between controls in the middle of the sheet", () => {
    el("opener").click();
    el("learn").focus();
    const event = key(el("learn"), "Tab");
    expect(event.defaultPrevented).toBe(false);
  });

  it("ignores Tab while the sheet is closed", () => {
    el("opener").focus();
    expect(key(el("opener"), "Tab").defaultPrevented).toBe(false);
  });

  it("keeps focus on the sheet when it holds no control", () => {
    el("opener").click();
    el("mobile-nav").innerHTML = "<p>Nothing to press</p>";
    el("mobile-nav").setAttribute("tabindex", "-1");
    const event = key(el("opener"), "Tab");
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(el("mobile-nav"));
  });
});

describe("skip link target", () => {
  it("focuses the article when the page renders one, so the next Tab stays in the content", () => {
    document
      .querySelector("main")
      ?.insertAdjacentHTML(
        "afterbegin",
        '<article id="content" tabindex="-1"><a href="/en" id="crumb">Crumb</a></article>',
      );
    document.querySelector<HTMLElement>(".skip-link")?.click();
    expect(document.activeElement).toBe(el("content"));
  });
});

describe("language menu keyboard model", () => {
  it("moves focus to the current language when the menu opens from a click", () => {
    el("trigger").click();
    expect(document.activeElement).toBe(el("en"));
  });

  it("opens from ArrowDown on the trigger and moves focus to the current language", () => {
    el("trigger").focus();
    const event = key(el("trigger"), "ArrowDown");
    expect(event.defaultPrevented).toBe(true);
    expect(el("locale-menu").hidden).toBe(false);
    expect(document.activeElement).toBe(el("en"));
  });

  it("moves focus with ArrowDown and ArrowUp, wrapping at both ends", () => {
    el("trigger").click();
    key(el("en"), "ArrowDown");
    expect(document.activeElement).toBe(el("id"));
    key(el("id"), "ArrowDown");
    expect(document.activeElement).toBe(el("nolang"));
    key(el("nolang"), "ArrowDown");
    expect(document.activeElement).toBe(el("en"));
    key(el("en"), "ArrowUp");
    expect(document.activeElement).toBe(el("nolang"));
  });

  it("jumps to the first and last language with Home and End", () => {
    el("trigger").click();
    key(el("en"), "End");
    expect(document.activeElement).toBe(el("nolang"));
    key(el("nolang"), "Home");
    expect(document.activeElement).toBe(el("en"));
  });

  it("activates the focused language with Enter and Space", () => {
    el("trigger").click();
    const onActivate = vi.fn((event: Readonly<Pick<Event, "preventDefault">>) => {
      event.preventDefault();
    });
    el("id").addEventListener("click", onActivate);
    key(el("en"), "ArrowDown");
    const enter = key(el("id"), "Enter");
    expect(enter.defaultPrevented).toBe(true);
    key(el("id"), " ");
    expect(onActivate).toHaveBeenCalledTimes(EXPECTED_ACTIVATION_COUNT);
  });

  it("closes on Tab from a language and returns focus to the trigger, leaving Tab to continue the page", () => {
    el("trigger").click();
    const event = key(el("en"), "Tab");
    expect(el("locale-menu").hidden).toBe(true);
    expect(document.activeElement).toBe(el("trigger"));
    expect(event.defaultPrevented).toBe(false);
  });

  it("closes on Shift+Tab from the trigger when the menu is open", () => {
    el("trigger").click();
    el("trigger").focus();
    key(el("trigger"), "Tab", { shiftKey: true });
    expect(el("locale-menu").hidden).toBe(true);
  });

  it("ignores the menu keys when focus is outside the menu and the trigger", () => {
    el("trigger").click();
    el("main").focus();
    key(el("main"), "ArrowDown");
    expect(document.activeElement).toBe(el("main"));
    expect(el("locale-menu").hidden).toBe(false);
  });

  it("leaves a focused SVG outside the language menu alone on navigation keys", () => {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("tabindex", "0");
    el("main").append(icon);
    el("trigger").click();
    icon.focus();
    expect(document.activeElement).toBe(icon);
    expect(key(icon, "ArrowDown").defaultPrevented).toBe(false);
    expect(key(icon, "Tab").defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(icon);
    expect(el("locale-menu").hidden).toBe(false);
  });
  it("leaves the language menu open when a removed external control loses focus", () => {
    const button = document.createElement("button");
    el("main").append(button);
    el("trigger").click();
    button.focus();
    expect(document.activeElement).toBe(button);
    button.remove();
    expect(document.activeElement).toBe(document.body);
    expect(key(document.body, "Tab").defaultPrevented).toBe(false);
    expect(el("locale-menu").hidden).toBe(false);
  });
  it("ignores Home and End on the trigger while the menu is closed", () => {
    el("trigger").focus();
    expect(key(el("trigger"), "Home").defaultPrevented).toBe(false);
    expect(key(el("trigger"), "End").defaultPrevented).toBe(false);
    expect(el("locale-menu").hidden).toBe(true);
  });
});

describe("shell edge cases", () => {
  it("lists only the controls a reader can reach: not hidden ones, and not those in a closed disclosure", () => {
    el("mobile-nav").insertAdjacentHTML(
      "beforeend",
      '<a href="/en/hidden-link" id="hidden-link" hidden>Hidden link</a>',
    );
    const names = tabStops(el("mobile-nav")).map(
      (control: Readonly<Pick<Element, "id" | "tagName">>) => control.id || control.tagName.toLowerCase(),
    );
    expect(names).toEqual(["preset", "closer", "learn", "summary", "category-link"]);
  });

  it("lists the controls inside an open disclosure", () => {
    el("category").setAttribute("open", "");
    const names = tabStops(el("mobile-nav")).map(
      (control: Readonly<Pick<Element, "id" | "tagName">>) => control.id || control.tagName.toLowerCase(),
    );
    expect(names).toContain("hidden-child");
  });

  it("lets Shift+Tab move between controls in the middle of the sheet", () => {
    el("opener").click();
    el("closer").focus();
    expect(key(el("closer"), "Tab", { shiftKey: true }).defaultPrevented).toBe(false);
  });

  it("focuses the sheet itself when it opens with no control to focus", () => {
    el("mobile-nav").innerHTML = "<p>Nothing to press</p>";
    el("mobile-nav").setAttribute("tabindex", "-1");
    el("opener").click();
    expect(document.activeElement).toBe(el("mobile-nav"));
  });

  it("starts without the language menu and returns a teardown that is safe to call", () => {
    teardown?.();
    teardown = null;
    document.body.innerHTML =
      '<header data-shell="header"><button type="button" data-nav-opener>Open</button></header>';
    const dispose = initShell(document);
    expect(() => {
      dispose();
    }).not.toThrow();
    expect(() => key(document.body, "ArrowDown")).not.toThrow();
  });

  it("focuses the first language when no language is marked current", () => {
    delete el("en").dataset.localeCurrent;
    el("trigger").click();
    expect(document.activeElement).toBe(el("en"));
  });

  it("focuses the trigger when the language menu holds no language", () => {
    el("locale-menu").innerHTML = "";
    el("trigger").click();
    expect(document.activeElement).toBe(el("trigger"));
  });

  it("leaves the menu open for a Tab press while focus is elsewhere on the page", () => {
    el("trigger").click();
    el("main").focus();
    key(el("main"), "Tab");
    expect(el("locale-menu").hidden).toBe(false);
  });

  it("ignores keys other than the menu keys inside the menu", () => {
    el("trigger").click();
    const event = key(el("en"), "a");
    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(el("en"));
  });

  it("moves ArrowUp one language at a time when it is not at the first language", () => {
    el("trigger").click();
    el("nolang").focus();
    key(el("nolang"), "ArrowUp");
    expect(document.activeElement).toBe(el("id"));
    key(el("id"), "ArrowUp");
    expect(document.activeElement).toBe(el("en"));
  });
});
