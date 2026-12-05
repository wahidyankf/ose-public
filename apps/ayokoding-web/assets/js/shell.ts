// Shell behaviour of layout.html: the phone navigation sheet as a modal dialog, the skip link's focus target, the language
// menu with its keyboard model, and the locale switch links. Every piece reads the markup when an event arrives, and a
// page without the shell markup is left alone (bootShell). The authored content hooks stay inline in the layout, because
// they take asset URLs from the template.

const MOBILE_NAV = "#mobile-nav";

// TAB_STOPS lists the controls that take Tab focus when they are rendered; a tabindex of -1 is focusable by script only.
const TAB_STOPS =
  "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex='-1'])";

// inertSiblings are the page elements the open sheet made inert, so it can restore exactly those.
let inertSiblings: Element[] = [];

// isRendered reports whether a control inside the panel is shown: no element from the control up to the panel is hidden,
// and a control inside a closed disclosure is shown only when it is that disclosure's summary.
function isRendered(control: HTMLElement, panel: HTMLElement): boolean {
  for (let node: Element | null = control; node !== null && node !== panel; node = node.parentElement) {
    if (node.hasAttribute("hidden")) return false;
    if (node.tagName === "DETAILS" && !node.hasAttribute("open")) {
      const summary = node.querySelector(":scope > summary");
      if (summary === null || !summary.contains(control)) return false;
    }
  }
  return true;
}

/** tabStops lists the controls in the panel a reader can Tab to, in page order. */
export function tabStops(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(TAB_STOPS)).filter((control) => isRendered(control, panel));
}

// setPageInert makes the page's own top-level elements inert while the sheet is open, and gives them back when it closes.
// An element the page already made inert stays as it is.
function setPageInert(doc: Document, panel: HTMLElement, overlay: HTMLElement | null, on: boolean): void {
  if (!on) {
    for (const element of inertSiblings) element.removeAttribute("inert");
    inertSiblings = [];
    return;
  }
  for (const child of Array.from(doc.body.children)) {
    if (child === panel || child === overlay || child.hasAttribute("inert")) continue;
    child.setAttribute("inert", "");
    inertSiblings.push(child);
  }
}

/**
 * setMobileNav opens or closes the phone sheet and its overlay, and keeps the opener's aria-expanded in step. Opening the
 * sheet makes the page behind it inert and moves focus to the first control in the sheet; closing gives the page back
 * its focus, and the caller returns focus to the opener.
 */
export function setMobileNav(doc: Document, open: boolean): void {
  const panel = doc.querySelector<HTMLElement>(MOBILE_NAV);
  const dim = doc.querySelector<HTMLElement>("[data-nav-overlay]");
  const opener = doc.querySelector<HTMLElement>("[data-nav-opener]");
  if (panel) {
    if (open) panel.removeAttribute("hidden");
    else panel.setAttribute("hidden", "");
  }
  if (dim) {
    if (open) dim.removeAttribute("hidden");
    else dim.setAttribute("hidden", "");
  }
  if (opener) opener.setAttribute("aria-expanded", open ? "true" : "false");
  if (panel) {
    setPageInert(doc, panel, dim, open);
    if (open) (tabStops(panel).at(0) ?? panel).focus();
  }
}

/** holdSheetTab keeps Tab and Shift+Tab inside the open sheet: past its last control, or before its first, focus wraps. */
function holdSheetTab(doc: Document, event: KeyboardEvent): void {
  const panel = doc.querySelector<HTMLElement>(MOBILE_NAV);
  if (!panel || event.key !== "Tab" || panel.hasAttribute("hidden")) return;
  const stops = tabStops(panel);
  const first = stops.at(0);
  const last = stops.at(-1);
  if (first === undefined || last === undefined) {
    event.preventDefault();
    panel.focus();
    return;
  }
  const active = doc.activeElement;
  const inside = active instanceof HTMLElement && stops.includes(active);
  if (event.shiftKey) {
    if (!inside || active === first) {
      event.preventDefault();
      last.focus();
    }
  } else if (!inside || active === last) {
    event.preventDefault();
    first.focus();
  }
}

/** preserveLocaleSwitchHrefs points each locale switch at the same page in the other locale, keeping the query string. */
export function preserveLocaleSwitchHrefs(doc: Document, location: Location): void {
  const segments = (location.pathname || "/").split("/").filter(Boolean);
  const rest = segments.slice(1).join("/");
  for (const link of doc.querySelectorAll<HTMLAnchorElement>("[data-locale-switch]")) {
    const target = link.getAttribute("hreflang") ?? "";
    if (target === "") continue;
    link.setAttribute("href", "/" + target + (rest ? "/" + rest : "") + location.search);
  }
}

/** setCopyrightYear writes the current year into each footer year slot. */
export function setCopyrightYear(doc: Document, year: number): void {
  for (const slot of doc.querySelectorAll<HTMLElement>("[data-year]")) {
    slot.textContent = String(year);
  }
}

/**
 * setupLocaleMenu wires the language menu. The trigger opens it, and the current language takes focus; ArrowDown on the
 * trigger opens it too. Inside the menu, ArrowDown and ArrowUp move with wrap, Home and End jump, and Enter or Space
 * activates the focused language. Escape closes it and returns focus to the trigger; Tab closes it and lets the page order
 * continue after the trigger; a press outside it closes it. The menu is a floating layer, so its right edge follows the
 * trigger's. Returns the function that removes its document listeners.
 */
function setupLocaleMenu(doc: Document): () => void {
  const trigger = doc.querySelector<HTMLElement>("[data-locale-trigger]");
  const menu = doc.querySelector<HTMLElement>("[data-locale-menu]");
  if (!trigger || !menu) return () => {};
  const items = (): HTMLElement[] => Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  const placeMenu = (): void => {
    const wrapper = menu.offsetParent as HTMLElement | null;
    if (!wrapper) return;
    menu.style.right = "auto";
    menu.style.left = "0px";
    const left = Math.round(trigger.getBoundingClientRect().right - menu.offsetWidth);
    menu.style.left = left - wrapper.getBoundingClientRect().left + "px";
  };
  const setOpen = (open: boolean): void => {
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) placeMenu();
  };
  const openAndFocus = (): void => {
    setOpen(true);
    (menu.querySelector<HTMLElement>("[data-locale-current]") ?? items().at(0) ?? trigger).focus();
  };
  trigger.addEventListener("click", () => {
    if (menu.hidden) openAndFocus();
    else setOpen(false);
  });
  trigger.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    openAndFocus();
  });
  const onDocumentClick = (event: Event): void => {
    if (menu.hidden) return;
    const target = event.target as Node;
    if (!menu.contains(target) && !trigger.contains(target)) setOpen(false);
  };
  const onDocumentKeydown = (event: KeyboardEvent): void => {
    // The trigger has already answered this key (ArrowDown opens the menu), so the document does not answer it again.
    if (event.defaultPrevented || menu.hidden) return;
    if (event.key === "Escape") {
      setOpen(false);
      trigger.focus();
      return;
    }
    const active = doc.activeElement;
    if (event.key === "Tab") {
      if (active === trigger || menu.contains(active)) {
        setOpen(false);
        trigger.focus();
      }
      return;
    }
    const list = items();
    const index = list.indexOf(active as HTMLElement);
    if (index < 0) return;
    const last = list.length - 1;
    let target: number;
    switch (event.key) {
      case "Enter":
      case " ":
        event.preventDefault();
        list[index]?.click();
        return;
      case "ArrowDown":
        target = index === last ? 0 : index + 1;
        break;
      case "ArrowUp":
        target = index === 0 ? last : index - 1;
        break;
      case "Home":
        target = 0;
        break;
      case "End":
        target = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    list[target]?.focus();
  };
  doc.addEventListener("click", onDocumentClick);
  doc.addEventListener("keydown", onDocumentKeydown);
  return () => {
    doc.removeEventListener("click", onDocumentClick);
    doc.removeEventListener("keydown", onDocumentKeydown);
  };
}

/** initShell wires the shell into the document and returns a function that removes the listeners it added. */
export function initShell(doc: Document): () => void {
  const onClick = (event: Event): void => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(".skip-link")) {
      // A bare href="#main" only scrolls. Focus moves to the article when the page has one (the sidebar tree sits before
      // it in the page), else to the main content; both carry tabindex="-1", so the next Tab continues from there.
      const focusTarget = doc.getElementById("content") ?? doc.getElementById("main");
      if (focusTarget) {
        event.preventDefault();
        focusTarget.focus();
        try {
          window.history.replaceState(null, "", "#main");
        } catch {
          // A blocked history leaves the hash as it was; focus has already moved.
        }
      }
      return;
    }
    if (target?.closest("[data-nav-opener]")) {
      setMobileNav(doc, true);
      return;
    }
    if (target?.closest("[data-nav-closer], [data-nav-overlay]")) {
      setMobileNav(doc, false);
      doc.querySelector<HTMLElement>("[data-nav-opener]")?.focus();
    }
  };
  const onKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      const panel = doc.querySelector<HTMLElement>(MOBILE_NAV);
      if (panel && !panel.hasAttribute("hidden")) {
        setMobileNav(doc, false);
        doc.querySelector<HTMLElement>("[data-nav-opener]")?.focus();
      }
      return;
    }
    holdSheetTab(doc, event);
  };
  doc.addEventListener("click", onClick);
  doc.addEventListener("keydown", onKeydown);
  preserveLocaleSwitchHrefs(doc, window.location);
  setCopyrightYear(doc, new Date().getFullYear());
  const disposeMenu = setupLocaleMenu(doc);
  return () => {
    doc.removeEventListener("click", onClick);
    doc.removeEventListener("keydown", onKeydown);
    disposeMenu();
  };
}

/** bootShell wires the shell on a page that renders it; any other document is left alone. */
export function bootShell(doc: Document): (() => void) | null {
  if (doc.querySelector('header[data-shell="header"]') === null) return null;
  return initShell(doc);
}

bootShell(document);
