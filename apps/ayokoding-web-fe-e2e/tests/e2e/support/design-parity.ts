// Design-parity harness support (AC-20, P6-Harness). This is test-support code for the dedicated
// `test:e2e:design-parity` target. It has no Unit or Integration adapter, because the dedicated E2E row of
// the BDD standard allows only its owner's corpus. Its pixel comparison runs in the owning app, as
// `parity pixel-diff`, through the spawn below.
import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import type { Browser, Page } from "@playwright/test";

const run = promisify(execFile);

export const OLD_ORIGIN = "http://localhost:3101";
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
];

// classify returns the locale and class of one inventory URL, or undefined for a non-page route.
export function classify(url: string): { locale: Locale; cls: string } | undefined {
  const parts = url.split("/").filter((part) => part !== "");
  const locale = parts[0];
  if (locale !== "en" && locale !== "id") return undefined;
  const segments = parts.slice(1);
  const hit = PAGE_CLASSES.find((cls) => cls.match?.(segments));
  return hit ? { locale, cls: hit.name } : undefined;
}

export type Sample = { cls: string; locale: Locale; route: string };

// samplesFor picks, per class and locale, the first inventory URL in inventory order. A class that has no URL
// in a locale does not exist there and gets no sample.
export function samplesFor(urls: readonly string[]): Sample[] {
  const samples: Sample[] = [];
  for (const cls of PAGE_CLASSES) {
    for (const locale of LOCALES) {
      if (cls.fixed) {
        samples.push({ cls: cls.name, locale, route: cls.fixed(locale) });
        continue;
      }
      const route = urls.find((url) => {
        const assigned = classify(url);
        return assigned?.cls === cls.name && assigned.locale === locale;
      });
      if (route) samples.push({ cls: cls.name, locale, route });
    }
  }
  return samples;
}

// The old app treats any stored value other than "light" as dark; the new app treats anything but "dark" as
// light. The harness writes the value explicitly, so both sites start from the same theme.
const NO_MOTION_CSS =
  "*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;" +
  "transition-duration:0s!important;transition-delay:0s!important;caret-color:transparent!important;" +
  "scroll-behavior:auto!important}";

export type Structure = { landmarks: string[]; headings: string[]; focus: string[] };

// readStructure reads the landmarks, heading levels, and the first focusable elements in tab order.
export async function readStructure(page: Page): Promise<Structure> {
  return page.evaluate((): Structure => {
    const landmarkSelector =
      "header, nav, main, aside, footer, [role='banner'], [role='navigation'], [role='main'], " +
      "[role='complementary'], [role='contentinfo'], [role='search'], [role='region']";
    const landmarks = Array.from(document.querySelectorAll(landmarkSelector)).map(
      (el) => el.getAttribute("role") ?? el.tagName.toLowerCase(),
    );
    const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6")).map((el) =>
      el.tagName.toLowerCase(),
    );
    const focusable = Array.from(
      document.querySelectorAll<HTMLElement>(
        "a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])",
      ),
    ).filter((el) => el.getClientRects().length > 0);
    const focus = focusable.slice(0, 80).map((el) => {
      const label = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().replace(/\s+/g, " ");
      return `${el.tagName.toLowerCase()}:${label.slice(0, 40)}`;
    });
    return { landmarks, headings, focus };
  });
}

// headingOrderProblems names the heading rules one site breaks: a first heading that is not h1, or a level that
// skips more than one step deeper than the one before it.
export function headingOrderProblems(headings: readonly string[]): string[] {
  const problems: string[] = [];
  if (headings.length > 0 && headings[0] !== "h1") problems.push(`first heading is ${headings[0]}, not h1`);
  for (let i = 1; i < headings.length; i++) {
    const before = Number(headings[i - 1]?.slice(1));
    const now = Number(headings[i]?.slice(1));
    if (now > before + 1) problems.push(`heading ${headings[i]} follows ${headings[i - 1]}`);
  }
  return problems;
}

// structureDifferences names each structural list that differs between the two sites.
export function structureDifferences(oldSite: Structure, newSite: Structure): string[] {
  const differences: string[] = [];
  for (const key of ["landmarks", "headings", "focus"] as const) {
    if (JSON.stringify(oldSite[key]) !== JSON.stringify(newSite[key])) {
      differences.push(`${key} differ (old ${oldSite[key].length} entries, new ${newSite[key].length})`);
    }
  }
  return differences;
}

export type Capture = { status: number; png: Buffer; structure: Structure };

// capture renders one route in a fresh context at one width and theme, full page, with motion and animation off
// and web fonts loaded before the screenshot.
export async function capture(
  browser: Browser,
  origin: string,
  route: string,
  width: number,
  theme: Theme,
): Promise<Capture> {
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
    const structure = await readStructure(page);
    const png = await page.screenshot({ fullPage: true, animations: "disabled", type: "png" });
    return { status: response?.status() ?? 0, png, structure };
  } finally {
    await context.close();
  }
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
