// Design-parity harness support (AC-20, P6-Harness). This is test-support code for the dedicated
// `test:e2e:design-parity` target. It has no Unit or Integration adapter, because the dedicated E2E row of
// the BDD standard allows only its owner's corpus. Its pixel comparison runs in the owning app, as
// `parity pixel-diff`, through the spawn below.
import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import { type ClipBox, cropClip } from "./parity-crop.ts";
import { oldSitePort } from "./parity-ports.ts";
import { readStructure, type Structure } from "./parity-structure.ts";

const run = promisify(execFile);

// The old app's port comes from DESIGN_PARITY_OLD_PORT (default 3101), the same value the config starts it on.
export const OLD_ORIGIN = `http://localhost:${oldSitePort(process.env.DESIGN_PARITY_OLD_PORT)}`;
export const NEW_ORIGIN = "http://localhost:3191";
export const BREAKPOINTS: readonly number[] = [375, 768, 1280];
export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export type Locale = "en" | "id";
export const LOCALES: readonly Locale[] = ["en", "id"];

// The repository root is five directories above this support folder.
export const repoRoot = path.resolve(__dirname, "../../../../..");
export const inventoryFile = path.join(repoRoot, "apps/ayokoding-web-be-e2e/fixtures/www-url-inventory.json");

// Machine-readable documents of the inventory. They are not rendered pages, so no class captures them.
export const NON_PAGE_ROUTES: ReadonlySet<string> = new Set(["/", "/sitemap.xml", "/feed.xml", "/robots.txt"]);

export type Box = { x: number; y: number; width: number; height: number };
export type PixelReport = { ratio: number; regions: Box[] };

// A page class is a rule over the path segments after the locale. The first rule that matches an inventory URL
// assigns it. A class with no inventory URL (the 404 sample) names its route with `fixed` instead.
export type PageClass = {
  name: string;
  match?: (segments: readonly string[]) => boolean;
  fixed?: (locale: Locale) => string;
  // A class with `mode` is sampled only in that DESIGN_PARITY_MODE, and no other class is sampled there: the error page
  // (P6P-04, D28) needs both servers started in their error configuration.
  mode?: "error";
  // A state class opens a control before the capture: `trigger` is clicked on each site that has it, and the page waits
  // until `ready` is visible and the open animation has ended. `widths` limits the class to some breakpoints.
  open?: PageOpen;
  widths?: readonly number[];
};

// A state class with `crop` (D39) is compared on its component only: each site's capture is the component's own box,
// grown by `margin` pixels, with the selector given for that site. The page under the component is left to the
// page-level row.
export type PageOpen = {
  trigger: string;
  // fill types text into an input after the trigger opens the control (the search results and empty states).
  // response is the URL fragment of each site's search request: the capture waits for that response, so a search whose
  // loading state hides the copy is not captured mid-request (the old empty copy hides while its search is pending).
  fill?: { text: string; input: { old: string; new: string }; response: { old: string; new: string } };
  ready: string;
  crop?: { old: string; new: string; margin: number };
  // settled is a content selector per site that must be visible before the capture (D39): a drawer whose tree a client
  // effect fills after the open must hold that content, not the empty container, when the old site is captured.
  settled?: { old: string; new: string };
};

const PLAIN_ROOTS: ReadonlySet<string> = new Set([
  "about-ayokoding",
  "terms-and-conditions",
  "tentang-ayokoding",
  "syarat-dan-ketentuan",
  "rants",
  "celoteh",
  "belajar",
  "konten-video",
]);

const joined = (segments: readonly string[]): string => segments.join("/");

export const PAGE_CLASSES: readonly PageClass[] = [
  { name: "landing", match: (s) => s.length === 0 },
  { name: "browse", match: (s) => joined(s) === "browse" },
  { name: "tools index", match: (s) => joined(s) === "tools" },
  { name: "AI benchmark", match: (s) => joined(s) === "tools/ai-benchmark" },
  { name: "calculator", match: (s) => joined(s) === "tools/cost-of-living-calculator" },
  // The calculator's other states, at the URL both apps read. The inventory has one URL for the calculator, so each
  // state is a fixed route. Savings and minimum-role tabs use a salary or target; filters set a region and a country.
  {
    name: "calculator savings tab",
    fixed: (locale) => `/${locale}/tools/cost-of-living-calculator?tab=savings&gross=3000`,
  },
  {
    name: "calculator minimum-role tab",
    fixed: (locale) => `/${locale}/tools/cost-of-living-calculator?tab=min-role&target=3000`,
  },
  {
    name: "calculator filters",
    fixed: (locale) => `/${locale}/tools/cost-of-living-calculator?region=asean&country=sg`,
  },
  { name: "Learn home", match: (s) => joined(s) === "learn" },
  { name: "course catalog", match: (s) => joined(s) === "learn/courses" },
  { name: "course landing", match: (s) => s.length === 3 && s[0] === "learn" && s[1] === "courses" },
  { name: "paths hub", match: (s) => joined(s) === "learn/paths" },
  { name: "path category", match: (s) => s.length === 3 && s[0] === "learn" && s[1] === "paths" },
  {
    name: "arc landing",
    match: (s) => s.length === 4 && s[0] === "learn" && s[1] === "paths" && s[2] === "careers",
  },
  {
    name: "path landing",
    match: (s) =>
      s[0] === "learn" &&
      s[1] === "paths" &&
      ((s.length === 5 && s[2] === "careers") || (s.length === 4 && s[2] === "skills")),
  },
  { name: "section index", match: (s) => s[0] === "learn" && s[1] === "courses" && s.length === 4 },
  { name: "lesson", match: (s) => s[0] === "learn" && s[1] === "courses" && s.length >= 5 },
  { name: "legacy page", match: (s) => s[0] === "learn" && s[1] === "legacy" },
  // The old site has no search page; its search is a shell dialog. The class is counted so the matrix shows zero.
  { name: "search page", match: (s) => joined(s) === "search" },
  { name: "plain content page", match: (s) => PLAIN_ROOTS.has(s[0] ?? "") },
  { name: "not found", fixed: (locale) => `/${locale}/learn/courses/not-a-real-parity-page` },
  // The two open states (P6-Fix-Shell). Each is captured after the old control's open animation ends, and each is
  // compared on its component (D39): the menu panel and the sheet panel, each with an 8 px backdrop margin. The page
  // under the component is compared by the page-level rows. The sheet is a phone state only.
  {
    name: "locale menu open",
    fixed: (locale) => `/${locale}`,
    open: {
      trigger: 'button[aria-label="Switch language"]',
      ready: '[role="menu"]',
      crop: { old: '[role="menu"]', new: '[role="menu"]', margin: 8 },
    },
  },
  {
    name: "mobile sheet open",
    fixed: (locale) => `/${locale}`,
    widths: [375],
    // The old sheet is a Radix dialog that is open (data-state="open"). A bare [role="dialog"] would match the hidden
    // Next.js development error overlay, which comes first in the document.
    open: {
      // The new site labels its trigger in the page's locale ("Buka menu navigasi" in Indonesian); the old site's trigger
      // carries the English label in both. The union finds whichever one the page renders.
      trigger: 'button[aria-label="Open navigation menu"], button[aria-label="Buka menu navigasi"]',
      ready: '[role="dialog"][data-state="open"], #mobile-nav:not([hidden])',
      crop: { old: '[role="dialog"][data-state="open"]', new: "#mobile-nav:not([hidden])", margin: 8 },
      // The old drawer's tree is filled after the open, so the old capture waits for its first tree row (D39).
      settled: { old: '[role="dialog"][data-state="open"] ul.min-w-max > li', new: "[data-nav-tree] > ul > li" },
    },
  },
  // The header search dialog (P6C-09). Each state opens the dialog from the visible trigger and is compared on the
  // dialog card (D39). The old dialog is a cmdk command palette in a Radix dialog; the new one is the shell's dialog.
  // The results state types "go" and the empty state types a term no page holds (AYB-071).
  {
    name: "search dialog open",
    fixed: (locale) => `/${locale}`,
    open: {
      trigger: 'button[aria-label="Search"]:visible, [data-search-opener]:visible',
      ready: '[role="dialog"][data-state="open"], [data-search-dialog]:not([hidden])',
      crop: { old: '[role="dialog"][data-state="open"]', new: "[data-search-card]", margin: 8 },
    },
  },
  {
    name: "search dialog results",
    fixed: (locale) => `/${locale}`,
    open: {
      trigger: 'button[aria-label="Search"]:visible, [data-search-opener]:visible',
      fill: {
        text: "go",
        input: { old: "[cmdk-input], [data-cmdk-input]", new: "[data-search-input]" },
        response: { old: "search.query", new: "/htmx/search" },
      },
      ready: "[cmdk-item], [data-cmdk-item], [data-search-results] [data-result]",
      crop: { old: '[role="dialog"][data-state="open"]', new: "[data-search-card]", margin: 8 },
    },
  },
  {
    name: "search dialog empty",
    fixed: (locale) => `/${locale}`,
    open: {
      trigger: 'button[aria-label="Search"]:visible, [data-search-opener]:visible',
      fill: {
        text: "zqxvnomatchterm",
        input: { old: "[cmdk-input], [data-cmdk-input]", new: "[data-search-input]" },
        response: { old: "search.query", new: "/htmx/search" },
      },
      // Ready is the rendered copy, in either locale, not the empty container: the old empty element is in the DOM
      // before its "No results found" text is painted, so a container match captured the dialog without its copy.
      ready:
        '[cmdk-empty]:text-matches("No results found|Tidak ada hasil"), [data-cmdk-empty]:text-matches("No results found|Tidak ada hasil"), [data-search-empty]:text-matches("No results found|Tidak ada hasil")',
      crop: { old: '[role="dialog"][data-state="open"]', new: "[data-search-card]", margin: 8 },
    },
  },
  // The error page (P6P-04, D28). The error mode starts the old app with a missing content directory and the new app
  // with the unavailable-catalog fixture. The sampled route is the course catalog: the Learn home answers 200 on the new
  // side under that fixture, so only a catalog route reaches the 500 retry page (the route the BDD scenario checks).
  {
    name: "error page",
    mode: "error",
    fixed: (locale) => `/${locale}/learn/courses`,
  },
];

// sampledInMode reports whether a class is sampled in a DESIGN_PARITY_MODE: the error page only in the error mode, and
// every other class only outside it.
export function sampledInMode(name: string, mode: string): boolean {
  const cls = PAGE_CLASSES.find((candidate) => candidate.name === name);
  return (cls?.mode === "error") === (mode === "error");
}

// classify returns the locale and class of one inventory URL, or undefined for a non-page route.
export function classify(url: string): { locale: Locale; cls: string } | undefined {
  const parts = url.split("/").filter((part) => part !== "");
  const locale = parts[0];
  if (locale !== "en" && locale !== "id") return undefined;
  const segments = parts.slice(1);
  const hit = PAGE_CLASSES.find((cls) => cls.match?.(segments));
  return hit ? { locale, cls: hit.name } : undefined;
}

export type Sample = { cls: string; locale: Locale; route: string; widths: readonly number[]; open?: PageOpen };

// samplesFor picks, per class and locale, the first inventory URL in inventory order. A class that has no URL
// in a locale does not exist there and gets no sample.
export function samplesFor(urls: readonly string[]): Sample[] {
  const samples: Sample[] = [];
  for (const cls of PAGE_CLASSES) {
    for (const locale of LOCALES) {
      const widths = cls.widths ?? BREAKPOINTS;
      if (cls.fixed) {
        samples.push({ cls: cls.name, locale, route: cls.fixed(locale), widths, open: cls.open });
        continue;
      }
      const route = urls.find((url) => {
        const assigned = classify(url);
        return assigned?.cls === cls.name && assigned.locale === locale;
      });
      if (route) samples.push({ cls: cls.name, locale, route, widths, open: cls.open });
    }
  }
  return samples;
}

// The old app treats any stored value other than "light" as dark; the new app treats anything but "dark" as
// light. The harness writes the value explicitly, so both sites start from the same theme.
// DEV_CHROME_CSS hides the development-only overlay of `next dev` on the old capture (D41).
const DEV_CHROME_CSS = "nextjs-portal{display:none!important}";
const NO_MOTION_CSS =
  "*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;" +
  "transition-duration:0s!important;transition-delay:0s!important;caret-color:transparent!important;" +
  "scroll-behavior:auto!important}";

export { readStructure, headingOrderProblems, structureDifferences, type Structure } from "./parity-structure.ts";

// Accepted differences (D27, P6-Fix-Shell). A closing run sets DESIGN_PARITY_MASK=accepted, and each capture of the
// two sites passes the elements of the accepted rows to Playwright's screenshot `mask` option. A RED run never masks.
// A row may be masked only when the owner decision records it as accepted (assertMaskRowsAccepted).
export const MASK_NOT_FOUND_COPY =
  '.not-found-body h1, .not-found-body nav a, main h2:has-text("Page Not Found"), ' +
  'main p:has-text("does not exist or has been moved"), main a:has-text("Go Home")';

export type MaskTarget = { cls: string; locale: Locale };
export type AcceptedMask = { row: string; name: string; selector: (target: MaskTarget) => string | undefined };

export const ACCEPTED_MASKS: readonly AcceptedMask[] = [
  { row: "P6S-01", name: "primary navigation labels", selector: () => 'nav[aria-label="Primary"] a' },
  {
    row: "P6S-05",
    name: "theme control",
    selector: () => 'button[aria-label="Toggle theme"], button[data-theme-toggle]',
  },
  {
    row: "P6S-04",
    name: "footer About link",
    selector: () => 'footer a[href*="about-ayokoding"], footer a[href*="tentang-ayokoding"]',
  },
  {
    row: "P6P-03",
    name: "Indonesian not-found copy",
    selector: (target) => (target.cls === "not found" && target.locale === "id" ? MASK_NOT_FOUND_COPY : undefined),
  },
];

// maskMode reads DESIGN_PARITY_MASK: unset or "off" for a RED or noise run, "accepted" for a closing run.
export function maskMode(): "accepted" | "off" {
  const raw = process.env.DESIGN_PARITY_MASK;
  if (raw === undefined || raw === "" || raw === "off") return "off";
  if (raw === "accepted") return "accepted";
  throw new Error(`DESIGN_PARITY_MASK must be "accepted" or unset (got "${raw}")`);
}

// assertMaskRowsAccepted fails when a masked row is not recorded as accepted in the owner decision text.
export function assertMaskRowsAccepted(ownerDecision: string): void {
  for (const mask of ACCEPTED_MASKS) {
    const recorded = new RegExp(`^\\|\\s*${mask.row}\\s*\\|\\s*accepted\\s*\\|`, "m").test(ownerDecision);
    if (!recorded) throw new Error(`mask row ${mask.row} is not recorded as accepted in the owner decision`);
  }
}

// MaskMeasure is what one accepted row matched on one capture: the element count and the visible boxes.
export type MaskMeasure = { row: string; elements: number; boxes: Box[] };

export type Capture = {
  status: number;
  png: Buffer;
  structure: Structure;
  masks: MaskMeasure[];
  // boxes is the dump of the state component's elements (DESIGN_PARITY_DUMP=1 only): each element's tag, class, box
  // relative to the component, and the computed colour, size, and weight, for diagnosis of a state row.
  boxes?: ComponentBox[];
};

export type ComponentBox = {
  tag: string;
  cls: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  fontSize: string;
  fontWeight: string;
  background: string;
};

// componentBoxes reads each element under the state component as a diagnostic row (DESIGN_PARITY_DUMP=1 only).
async function componentBoxes(page: Page, selector: string): Promise<ComponentBox[]> {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return [];
    const origin = root.getBoundingClientRect();
    return [root, ...Array.from(root.querySelectorAll("*"))].slice(0, 400).map((element) => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        tag: element.tagName.toLowerCase(),
        cls: String(element.getAttribute("class") ?? "").slice(0, 80),
        x: Math.round((box.x - origin.x) * 100) / 100,
        y: Math.round((box.y - origin.y) * 100) / 100,
        width: Math.round(box.width * 100) / 100,
        height: Math.round(box.height * 100) / 100,
        color: style.color,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        background: style.backgroundColor,
      };
    });
  }, selector);
}

// measureMasks counts and boxes the elements of each accepted row on the page, whether or not the run masks them, so a
// RED run and a closing run report the same elements.
async function measureMasks(page: Page, target: MaskTarget): Promise<MaskMeasure[]> {
  const measures: MaskMeasure[] = [];
  for (const mask of ACCEPTED_MASKS) {
    const selector = mask.selector(target);
    if (selector === undefined) continue;
    const locator = page.locator(selector);
    const elements = await locator.count();
    const boxes = await locator.evaluateAll((nodes) =>
      nodes
        .filter((node) => node.getClientRects().length > 0)
        .map((node) => {
          const rect = node.getBoundingClientRect();
          return {
            x: rect.left + window.scrollX,
            y: rect.top + window.scrollY,
            width: rect.width,
            height: rect.height,
          };
        }),
    );
    measures.push({ row: mask.row, elements, boxes });
  }
  return measures;
}

// The attribute on each painted mask rectangle. Playwright's screenshot `mask` option takes the rectangles named by it.
export const MASK_ATTRIBUTE = "data-parity-mask";

// paintMasks adds one absolutely positioned rectangle per measured box to the document root, so the rectangles sit at
// the document's own coordinates and do not move the page's layout. The rectangles of both sites are painted into both
// captures: a mask on one site's box only would leave the other site's content visible at the same place, and that
// pixel difference would survive the mask.
// The rectangles sit inside a zero-size, clipped holder at the document origin. An absolutely positioned box inside an
// overflow-hidden ancestor adds nothing to the page's scrollable height, so a box from the other site placed below this
// page's end cannot make this page's full-page capture taller (P6-Fix-Calc: the old cost page grew to 12953 px).
async function paintMasks(page: Page, measures: readonly MaskMeasure[]): Promise<void> {
  await page.evaluate(
    ({ items, attribute }) => {
      const holder = document.createElement("div");
      holder.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;";
      document.documentElement.appendChild(holder);
      for (const item of items) {
        for (const box of item.boxes) {
          const rectangle = document.createElement("div");
          rectangle.setAttribute(attribute, item.row);
          rectangle.style.cssText =
            `position:absolute;left:${box.x}px;top:${box.y}px;` + `width:${box.width}px;height:${box.height}px;`;
          holder.appendChild(rectangle);
        }
      }
    },
    { items: measures, attribute: MASK_ATTRIBUTE },
  );
}

type OpenedSite = { context: BrowserContext; page: Page; status: number; structure: Structure };

// openSite loads one route in a fresh context at one width and theme, with motion and animation off and web fonts
// loaded. The caller closes the context.
async function openSite(
  browser: Browser,
  origin: string,
  route: string,
  width: number,
  theme: Theme,
  open?: PageOpen,
): Promise<OpenedSite> {
  const context = await browser.newContext({
    viewport: { width, height: 800 },
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
  });
  try {
    await context.addInitScript((value: string) => {
      window.localStorage.setItem("theme", value);
    }, theme);
    const page = await context.newPage();
    const response = await page.goto(origin + route, { waitUntil: "load" });
    // Late network content can change the page height after load, so the capture waits for the network to go idle.
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: NO_MOTION_CSS });
    // The old site runs under `next dev`, which draws a development-only badge (the `nextjs-portal` element, "1 Insight")
    // at the viewport's corner. That is dev-server chrome, not the design of the old production site, so it is hidden
    // on the old capture only (D41). The new site is a production binary and draws no such element.
    if (origin === OLD_ORIGIN) await page.addStyleTag({ content: DEV_CHROME_CSS });
    // A site without the trigger is captured as it is: a missing control is itself a difference the cell must show.
    if (open && (await page.locator(open.trigger).count()) > 0) {
      // Bounded: Playwright's click has no default timeout, so an unclickable trigger would hang the cell for the test's
      // whole 300 seconds. The bound turns that hang into an error that names the blocking element.
      await page.locator(open.trigger).first().click({ timeout: 15000 });
      if (open.fill) {
        // The query is typed like a reader's: the input takes focus and the text arrives one key at a time, so each
        // site's own search (the old command input, the new htmx form) starts from the same keystrokes.
        const input = origin === OLD_ORIGIN ? open.fill.input.old : open.fill.input.new;
        const fragment = origin === OLD_ORIGIN ? open.fill.response.old : open.fill.response.new;
        // The response listener is armed before the first key, so the search that the typing starts cannot finish unseen.
        const searched = page.waitForResponse((response) => response.url().includes(fragment), { timeout: 15000 });
        await page.locator(input).first().pressSequentially(open.fill.text, { timeout: 15000 });
        await searched;
      }
      await page.locator(open.ready).first().waitFor({ state: "visible", timeout: 15000 });
      // The old drawer loads its content tree with a request made on open; the old capture waits for that request, as
      // the new site's tree is rendered with the page (D39).
      if (origin === OLD_ORIGIN) await page.waitForLoadState("networkidle");
      if (open.settled) {
        const settled = origin === OLD_ORIGIN ? open.settled.old : open.settled.new;
        await page.locator(settled).first().waitFor({ state: "visible", timeout: 15000 });
      }
      // The open animation has ended when no finite animation is still running. The check is bounded by waitForFunction's
      // timeout, so a stuck animation fails the cell instead of hanging the run; an infinite loop is not waited for.
      await page.waitForFunction(() =>
        document
          .getAnimations()
          .every(
            (animation) =>
              animation.playState !== "running" || animation.effect?.getComputedTiming().iterations === Infinity,
          ),
      );
    }
    // A state row reads the structure of its component on each site (D39); a page row reads the whole page.
    const scope = open?.crop ? (origin === OLD_ORIGIN ? open.crop.old : open.crop.new) : undefined;
    const structure = await readStructure(page, scope);
    return { context, page, status: response?.status() ?? 0, structure };
  } catch (error) {
    await context.close();
    throw error;
  }
}

// capture renders one route at one width and theme, full page, unmasked. The noise run uses it.
export async function capture(
  browser: Browser,
  origin: string,
  route: string,
  width: number,
  theme: Theme,
): Promise<Capture> {
  const site = await openSite(browser, origin, route, width, theme);
  try {
    const png = await site.page.screenshot({ fullPage: true, animations: "disabled", type: "png" });
    return { status: site.status, png, structure: site.structure, masks: [] };
  } finally {
    await site.context.close();
  }
}

// componentClip is the clip of one state component on one page, or undefined when the page does not render it.
async function componentClip(page: Page, selector: string, margin: number): Promise<ClipBox | undefined> {
  if ((await page.locator(selector).count()) === 0) {
    return undefined;
  }
  const box = await page.locator(selector).first().boundingBox();
  if (!box) {
    return undefined;
  }
  return cropClip(box, margin, page.viewportSize() ?? { width: 0, height: 0 });
}

export type Pair = { oldSite: Capture; newSite: Capture };

// captureBoth renders the same route on the old and the new site. It measures the accepted-row elements on both. When
// `apply` is set (DESIGN_PARITY_MASK=accepted), both captures get the same mask rectangles, and the screenshot masks them.
export async function captureBoth(
  browser: Browser,
  route: string,
  width: number,
  theme: Theme,
  target: MaskTarget,
  apply: boolean,
  open?: PageOpen,
): Promise<Pair> {
  const oldOpened = await openSite(browser, OLD_ORIGIN, route, width, theme, open);
  try {
    const newOpened = await openSite(browser, NEW_ORIGIN, route, width, theme, open);
    try {
      const oldMasks = await measureMasks(oldOpened.page, target);
      const newMasks = await measureMasks(newOpened.page, target);
      const shared = [...oldMasks, ...newMasks];
      if (apply) {
        await paintMasks(oldOpened.page, shared);
        await paintMasks(newOpened.page, shared);
      }
      // A cropped state is shot as its component's clip on each site. A site without the component is shot full page,
      // so the missing component stays a difference the cell shows, not a silent pass.
      const shot = async (page: Page, selector: string | undefined): Promise<Buffer> => {
        const clip = open?.crop && selector ? await componentClip(page, selector, open.crop.margin) : undefined;
        return page.screenshot({
          ...(clip ? { clip, fullPage: false } : { fullPage: true }),
          animations: "disabled",
          type: "png",
          mask: apply ? [page.locator(`[${MASK_ATTRIBUTE}]`)] : [],
        });
      };
      const oldPng = await shot(oldOpened.page, open?.crop?.old);
      const newPng = await shot(newOpened.page, open?.crop?.new);
      const crop = open?.crop;
      // DESIGN_PARITY_DUMP=1 measures the state component, or the page's main element when the class has no crop, so a
      // page-level height or spacing difference can be read element by element (diagnosis only; no comparison uses it).
      const dump = process.env.DESIGN_PARITY_DUMP === "1";
      const oldBoxes = dump ? await componentBoxes(oldOpened.page, crop?.old ?? "main") : undefined;
      const newBoxes = dump ? await componentBoxes(newOpened.page, crop?.new ?? "main") : undefined;
      return {
        oldSite: {
          status: oldOpened.status,
          png: oldPng,
          structure: oldOpened.structure,
          masks: oldMasks,
          boxes: oldBoxes,
        },
        newSite: {
          status: newOpened.status,
          png: newPng,
          structure: newOpened.structure,
          masks: newMasks,
          boxes: newBoxes,
        },
      };
    } finally {
      await newOpened.context.close();
    }
  } finally {
    await oldOpened.context.close();
  }
}

// intersects reports whether a region and a box share any pixel.
export function intersects(region: Box, box: Box): boolean {
  return (
    region.x < box.x + box.width &&
    box.x < region.x + region.width &&
    region.y < box.y + box.height &&
    box.y < region.y + region.height
  );
}

// pngSize reads the width and height from the IHDR chunk of a PNG capture.
export function pngSize(png: Buffer): { width: number; height: number } {
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

// sameSize reports whether two captures have the same width and height. The noise floor measures only such pairs; the
// baseline compares any pair of equal width, because the pixel tool reports a taller capture's extra rows as a region.
export function sameSize(before: Buffer, after: Buffer): boolean {
  const a = pngSize(before);
  const b = pngSize(after);
  return a.width === b.width && a.height === b.height;
}

// sizeText names two capture sizes, for a row whose pages have different heights.
export function sizeText(before: Buffer, after: Buffer): string {
  const a = pngSize(before);
  const b = pngSize(after);
  return `${a.width}x${a.height} and ${b.width}x${b.height}`;
}

let pairCounter = 0;

// pixelDiff runs `parity pixel-diff` from the repository root over two captures written under workDir.
// The command resolves an absolute path as it is, so the captures need no copy into the repository.
export async function pixelDiff(
  workDir: string,
  before: Buffer,
  after: Buffer,
  tolerance: number,
): Promise<PixelReport> {
  mkdirSync(workDir, { recursive: true });
  pairCounter += 1;
  const beforePath = path.join(workDir, `pair-${pairCounter}-a.png`);
  const afterPath = path.join(workDir, `pair-${pairCounter}-b.png`);
  writeFileSync(beforePath, before);
  writeFileSync(afterPath, after);
  const { stdout } = await run(
    "go",
    [
      "-C",
      "apps/ayokoding-web",
      "run",
      "./cmd/parity",
      "pixel-diff",
      beforePath,
      afterPath,
      "--tolerance",
      String(tolerance),
    ],
    { cwd: repoRoot, maxBuffer: 16 * 1024 * 1024 },
  );
  return JSON.parse(stdout) as PixelReport;
}

// maxChannelDelta finds the largest per-channel difference between two captures by bisection on the tolerance.
// The smallest tolerance that reports no differing pixel is that largest difference.
export async function maxChannelDelta(workDir: string, before: Buffer, after: Buffer): Promise<number> {
  let low = 0;
  let high = 255;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const report = await pixelDiff(workDir, before, after, middle);
    if (report.ratio === 0) high = middle;
    else low = middle + 1;
  }
  return low;
}
