// Parity tools steps for the Playwright E2E adapter. The owner's commands run
// through the process boundary: `go -C apps/ayokoding-www run ./cmd/parity`
// from the repository root, against checked-in fixtures and, for the gap
// report, the real-corpus server that the Playwright webServer owns on 3191.
import { spawn } from "node:child_process";
import { promises } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createBdd } from "playwright-bdd";
import type { Browser, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { expectDefined } from "#support/assertions";
import { repoRoot } from "#support/witness";

const EXPECTED_REDIRECT_REPORT_ROWS = 2;
const SCREENSHOT_WIDTH_PX = 40;
const SCREENSHOT_HEIGHT_PX = 30;

const { Given, When, Then, After } = createBdd();

// Behaviour corpus binding (contract C13). The Playwright home runs the whole
// parity-tools feature; no scenario here is exempt.
// @scenario specs/apps/ayokoding/www/behaviours/parity-tools/parity-tools.feature: *

const fixtures = "apps/ayokoding-www/tests/fixtures/parity-tools";
const commandTimeoutMs = 120_000;

interface CommandResult {
  code: number;
  stdout: string;
  stderr: string;
}

// The `runParity` helper runs one parity subcommand from the repository root and reports its
// exit code and both output streams. It never retries.
async function runParity(args: readonly string[]): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn("go", ["-C", "apps/ayokoding-www", "run", "./cmd/parity", ...args], {
      cwd: repoRoot,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk: Readonly<Pick<Buffer, "toString">>) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Readonly<Pick<Buffer, "toString">>) => {
      stderr += chunk.toString();
    });
    const timer = globalThis.setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`parity ${args[0]} exceeded ${commandTimeoutMs} ms`));
    }, commandTimeoutMs);
    child.on("error", (error: Readonly<Error>) => {
      globalThis.clearTimeout(timer);
      reject(error);
    });
    child.on("exit", (exitCode) => {
      globalThis.clearTimeout(timer);
      resolve({ code: exitCode ?? 0, stdout, stderr });
    });
  });
}

// The scenario's latest command and the file it wrote, read by its Then steps.
let lastRun: CommandResult | undefined;
let writtenInventory: string | undefined;
let scratchDir: string | undefined;

After(async () => {
  if (scratchDir !== undefined && scratchDir !== "") {
    await promises.rm(scratchDir, { recursive: true, force: true });
  }
  scratchDir = undefined;
});
async function pathExists(file: string): Promise<boolean> {
  try {
    await promises.access(file);
    return true;
  } catch {
    return false;
  }
}
function isStringList(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === "string");
}

function reportRowFor(url: string): string {
  const row = (lastRun?.stdout ?? "").split("\n").find((line) => line.includes(`| ${url} |`));
  expectDefined(row, `the gap report has a row for ${url}`);
  return row;
}

Given("the old site's sitemap has three entries, one of them a repeat of another", async () => {
  lastRun = undefined;
  writtenInventory = undefined;
});

When("the URL inventory command runs over the sitemap", async () => {
  scratchDir = await promises.mkdtemp(path.join(os.tmpdir(), "parity-inventory-"));
  writtenInventory = path.join(scratchDir, "inventory.json");
  // The inventory requires a route tree; a scratch one holds a single locale page.
  const routes = path.join(scratchDir, "routes");
  await promises.mkdir(path.join(routes, "[locale]"), { recursive: true });
  await promises.writeFile(path.join(routes, "[locale]", "page.tsx"), "");
  lastRun = await runParity([
    "inventory",
    "--sitemap",
    `${fixtures}/sitemap.xml`,
    "--source-revision",
    "fixture-rev",
    "--routes",
    routes,
    "--out",
    writtenInventory,
  ]);
});

Then("the inventory lists each page address once, in sorted order", async () => {
  expect(lastRun?.code, lastRun?.stderr).toBe(0);
  const inventoryPath = writtenInventory;
  expect(await pathExists(inventoryPath ?? ""), "the inventory file is written").toBe(true);
  expectDefined(inventoryPath, "the inventory file is written");
  const inventory: unknown = JSON.parse(await promises.readFile(inventoryPath, "utf8"));
  if (typeof inventory !== "object" || inventory === null || !("urls" in inventory) || !isStringList(inventory.urls)) {
    throw new TypeError("inventory must contain a URL list");
  }
  const { urls } = inventory;
  expect(urls).toEqual([...new Set(urls)].toSorted());
  expect(urls).toEqual(expect.arrayContaining(["/en", "/en/browse"]));
  expect(urls.filter((url) => url === "/en")).toHaveLength(1);
});

Then("no inventory entry names a host", async () => {
  const inventoryPath = writtenInventory;
  expect(await pathExists(inventoryPath ?? ""), "the inventory file is written").toBe(true);
  expectDefined(inventoryPath, "the inventory file is written");
  expect(await promises.readFile(inventoryPath, "utf8")).not.toContain("://");
});

Given("an inventory lists a page that answers 200 and a page that answers 404", async () => {
  lastRun = undefined;
  writtenInventory = undefined;
});

When("the gap report runs against the base address", async ({ baseURL }: Readonly<{ baseURL?: string }>) => {
  lastRun = await runParity([
    "gap-report",
    "--inventory",
    `${fixtures}/inventory.json`,
    "--base-url",
    baseURL ?? "http://localhost:3191",
  ]);
});

Then("the page that answers 200 is classified as passing", async () => {
  expect(lastRun?.code, lastRun?.stderr).toBe(0);
  expect(reportRowFor("/en")).toContain("| 200 | pass |");
});

Then("the page that answers 404 is classified as failing and grouped under its cause", async () => {
  expect(reportRowFor("/en/does-not-exist")).toContain("| 404 | fail | no tree route |");
});

Then("no redirect is followed", async () => {
  const rows = (lastRun?.stdout ?? "").split("\n").filter((line) => line.startsWith("| /"));
  expect(rows).toHaveLength(EXPECTED_REDIRECT_REPORT_ROWS);
});

// Pixel-diff steps. The images are Playwright screenshots of tiny inline pages,
// written into this test's output directory; the repository holds no image
// files. The pixel-diff command reads them through the process boundary.
interface PixelPair {
  readonly before: string;
  readonly after: string;
}
interface PixelBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
interface PixelReport {
  readonly ratio: number;
  readonly extraHeight: number;
  readonly regions: readonly PixelBox[];
}

// The shorter image of the tall pair is this many rows; the taller adds the extra rows below.
const sharedRows = 30;
const extraRows = 6;
const blockBox: PixelBox = { x: 8, y: 6, width: 12, height: 9 };

let blockPair: PixelPair | undefined;
let noisePair: PixelPair | undefined;
let tallPair: PixelPair | undefined;
let blockRun: CommandResult | undefined;
let noiseRun: CommandResult | undefined;
let tallRun: CommandResult | undefined;

// The `screenshotPage` helper renders the inline markup in a new context of exactly width by height CSS pixels at scale factor 1,
// and saves a screenshot. The device presets differ in scale (WebKit's is 2), so the context sets it explicitly.
async function screenshotPage(
  browser: Readonly<Pick<Browser, "newContext">>,
  file: string,
  width: number,
  height: number,
  markup: string,
): Promise<void> {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    await page.setContent(
      `<!doctype html><html><head><style>html,body{margin:0;padding:0;background:#fff}</style></head><body>${markup}</body></html>`,
    );
    await page.screenshot({ path: file, fullPage: false });
  } finally {
    await context.close();
  }
}

// The `pixelOutputDir` helper is this test's own output directory, created on first use.
async function pixelOutputDir(): Promise<string> {
  const dir = test.info().outputDir;
  await promises.mkdir(dir, { recursive: true });
  return dir;
}

function isPixelBox(value: unknown): value is PixelBox {
  return (
    typeof value === "object" &&
    value !== null &&
    "x" in value &&
    typeof value.x === "number" &&
    "y" in value &&
    typeof value.y === "number" &&
    "width" in value &&
    typeof value.width === "number" &&
    "height" in value &&
    typeof value.height === "number"
  );
}

function isPixelReport(value: unknown): value is PixelReport {
  return (
    typeof value === "object" &&
    value !== null &&
    "ratio" in value &&
    typeof value.ratio === "number" &&
    "extraHeight" in value &&
    typeof value.extraHeight === "number" &&
    "regions" in value &&
    Array.isArray(value.regions) &&
    value.regions.every(isPixelBox)
  );
}

function pixelReportOf(run: Readonly<CommandResult> | undefined): PixelReport {
  expect(run?.code, run?.stderr).toBe(0);
  const report: unknown = JSON.parse(run?.stdout ?? "{}");
  if (!isPixelReport(report)) {
    throw new TypeError("pixel report has invalid structure");
  }
  return report;
}

Given(
  "a pair of screenshots in which one block differs",
  async ({ browser }: Readonly<{ browser: Readonly<Pick<Browser, "newContext">> }>) => {
    const dir = await pixelOutputDir();
    const before = path.join(dir, "block-a.png");
    const after = path.join(dir, "block-b.png");
    await screenshotPage(browser, before, SCREENSHOT_WIDTH_PX, SCREENSHOT_HEIGHT_PX, "");
    const { x, y, width, height } = blockBox;
    await screenshotPage(
      browser,
      after,
      SCREENSHOT_WIDTH_PX,
      SCREENSHOT_HEIGHT_PX,
      `<div style="position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;background:#000"></div>`,
    );
    blockPair = { before, after };
  },
);

Given(
  "a second pair of screenshots in which the pixels differ by at most 3 per channel",
  async ({ browser }: Readonly<{ browser: Readonly<Pick<Browser, "newContext">> }>) => {
    const dir = await pixelOutputDir();
    const before = path.join(dir, "noise-a.png");
    const after = path.join(dir, "noise-b.png");
    await screenshotPage(browser, before, SCREENSHOT_WIDTH_PX, SCREENSHOT_HEIGHT_PX, "");
    // #fcfcfc is 252 in every channel: a difference of 3 from white, within the tolerance of 8.
    await screenshotPage(
      browser,
      after,
      SCREENSHOT_WIDTH_PX,
      SCREENSHOT_HEIGHT_PX,
      `<div style="position:absolute;left:0;top:0;width:40px;height:30px;background:#fcfcfc"></div>`,
    );
    noisePair = { before, after };
  },
);

When("the pixel diff command compares both pairs at a tolerance of 8", async () => {
  expectDefined(blockPair, "the block pair was written");
  expectDefined(noisePair, "the noise pair was written");
  blockRun = await runParity(["pixel-diff", blockPair.before, blockPair.after, "--tolerance", "8"]);
  noiseRun = await runParity(["pixel-diff", noisePair.before, noisePair.after, "--tolerance", "8"]);
});

Then("the first pair reports the bounding box of the differing block", async () => {
  expect(pixelReportOf(blockRun).regions).toEqual([blockBox]);
});

Then("the second pair reports no differing region", async () => {
  expect(pixelReportOf(noiseRun).regions).toEqual([]);
});

Given(
  "a pair of screenshots in which the second image is taller than the first by some rows",
  async ({ browser }: Readonly<{ browser: Readonly<Pick<Browser, "newContext">> }>) => {
    const dir = await pixelOutputDir();
    const before = path.join(dir, "tall-a.png");
    const after = path.join(dir, "tall-b.png");
    await screenshotPage(browser, before, SCREENSHOT_WIDTH_PX, sharedRows, "");
    await screenshotPage(
      browser,
      after,
      SCREENSHOT_WIDTH_PX,
      sharedRows + extraRows,
      `<div style="position:absolute;left:0;top:${sharedRows}px;width:40px;height:${extraRows}px;background:#000"></div>`,
    );
    tallPair = { before, after };
  },
);

// The browser decodes both PNG files on a canvas and compares the shared rows pixel by pixel.
async function imageDataUrl(file: string): Promise<string> {
  const bytes = await promises.readFile(file);
  return `data:image/png;base64,${bytes.toString("base64")}`;
}

Given(
  "the rows the two images share are identical",
  async ({ page }: Readonly<{ page: Readonly<Pick<Page, "evaluate">> }>) => {
    expectDefined(tallPair, "the tall pair was written");
    const { before, after } = tallPair;
    const sources: readonly [string, string] = await Promise.all([imageDataUrl(before), imageDataUrl(after)]);
    const identical = await page.evaluate(
      async ({
        sources: [firstSource, secondSource],
        rows,
      }: Readonly<{ sources: readonly [string, string]; rows: number }>) => {
        const [first, second] = await Promise.all([
          new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new globalThis.Image();
            img.addEventListener("load", () => {
              resolve(img);
            });
            img.addEventListener("error", () => {
              reject(new Error("an image did not decode"));
            });
            img.src = firstSource;
          }),
          new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new globalThis.Image();
            img.addEventListener("load", () => {
              resolve(img);
            });
            img.addEventListener("error", () => {
              reject(new Error("an image did not decode"));
            });
            img.src = secondSource;
          }),
        ]);
        const pixels = (img: HTMLImageElement): ImageDataArray => {
          const canvas = globalThis.document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = rows;
          const context = canvas.getContext("2d");
          if (!context) {
            throw new Error("no 2d canvas context");
          }
          context.drawImage(img, 0, 0);
          return context.getImageData(0, 0, img.width, rows).data;
        };
        const a = pixels(first);
        const b = pixels(second);
        return a.length === b.length && a.every((value, index) => value === b[index]);
      },
      { sources, rows: sharedRows },
    );
    expect(identical, "the shared rows of the two images are identical").toBe(true);
  },
);

When("the pixel diff command compares the pair", async () => {
  expectDefined(tallPair, "the tall pair was written");
  const { before, after } = tallPair;
  tallRun = await runParity(["pixel-diff", before, after, "--tolerance", "0"]);
});

Then("no differing region lies in the rows the two images share", async () => {
  const report = pixelReportOf(tallRun);
  expect(report.regions.filter((box: Readonly<Pick<PixelBox, "y">>) => box.y < sharedRows)).toEqual([]);
});

Then("the extra height of the taller image is reported as one full-width region", async () => {
  const report = pixelReportOf(tallRun);
  expect(report.extraHeight).toBe(extraRows);
  expect(report.regions).toEqual([{ x: 0, y: sharedRows, width: 40, height: extraRows }]);
});
