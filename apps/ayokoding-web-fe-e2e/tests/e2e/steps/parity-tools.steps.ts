// Parity tools steps for the Playwright E2E adapter. The owner's commands run
// through the process boundary: `go -C apps/ayokoding-web run ./cmd/parity`
// from the repository root, against checked-in fixtures and, for the gap
// report, the real-corpus server that the Playwright webServer owns on 3191.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createBdd } from "playwright-bdd";
import { type Browser, expect, test } from "@playwright/test";

const { Given, When, Then, After } = createBdd();

// Behaviour corpus binding (contract C13). The Playwright home runs the whole
// parity-tools feature; no scenario here is exempt.
// @scenario specs/apps/ayokoding/web/behaviours/parity-tools/parity-tools.feature: *

// The repository root is five directories above this steps folder:
// apps/ayokoding-web-fe-e2e/tests/e2e/steps -> repository root.
const repoRoot = path.resolve(__dirname, "../../../../..");
const fixtures = "apps/ayokoding-web/tests/fixtures/parity-tools";
const commandTimeoutMs = 120000;

type CommandResult = { code: number; stdout: string; stderr: string };

// runParity runs one parity subcommand from the repository root and reports its
// exit code and both output streams. It never retries.
function runParity(args: string[]): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn("go", ["-C", "apps/ayokoding-web", "run", "./cmd/parity", ...args], {
      cwd: repoRoot,
      env: process.env,
    });
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`parity ${args[0]} exceeded ${commandTimeoutMs} ms`));
    }, commandTimeoutMs);
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("exit", (exitCode) => {
      clearTimeout(timer);
      resolve({ code: exitCode ?? 0, stdout, stderr });
    });
  });
}

// The scenario's latest command and the file it wrote, read by its Then steps.
let lastRun: CommandResult | undefined;
let writtenInventory: string | undefined;
let scratchDir: string | undefined;

After(() => {
  if (scratchDir) {
    rmSync(scratchDir, { recursive: true, force: true });
  }
  scratchDir = undefined;
});

function reportRowFor(url: string): string {
  const row = (lastRun?.stdout ?? "").split("\n").find((line) => line.includes(`| ${url} |`));
  expect(row, `the gap report has a row for ${url}`).toBeDefined();
  return row as string;
}

Given("the old site's sitemap has three entries, one of them a repeat of another", async () => {
  lastRun = undefined;
  writtenInventory = undefined;
});

When("the URL inventory command runs over the sitemap", async () => {
  scratchDir = mkdtempSync(path.join(os.tmpdir(), "parity-inventory-"));
  writtenInventory = path.join(scratchDir, "inventory.json");
  // The inventory requires a route tree; a scratch one holds a single locale page.
  const routes = path.join(scratchDir, "routes");
  mkdirSync(path.join(routes, "[locale]"), { recursive: true });
  writeFileSync(path.join(routes, "[locale]", "page.tsx"), "");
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
  expect(existsSync(writtenInventory ?? ""), "the inventory file is written").toBe(true);
  const inventory = JSON.parse(readFileSync(writtenInventory as string, "utf8")) as { urls: string[] };
  const urls = inventory.urls;
  expect(urls).toEqual([...new Set(urls)].sort());
  expect(urls).toEqual(expect.arrayContaining(["/en", "/en/browse"]));
  expect(urls.filter((url) => url === "/en")).toHaveLength(1);
});

Then("no inventory entry names a host", async () => {
  expect(existsSync(writtenInventory ?? ""), "the inventory file is written").toBe(true);
  expect(readFileSync(writtenInventory as string, "utf8")).not.toContain("://");
});

Given("an inventory lists a page that answers 200 and a page that answers 404", async () => {
  lastRun = undefined;
  writtenInventory = undefined;
});

When("the gap report runs against the base address", async ({ baseURL }) => {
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
  expect(rows).toHaveLength(2);
});

// Pixel-diff steps. The images are Playwright screenshots of tiny inline pages,
// written into this test's output directory; the repository holds no image
// files. The pixel-diff command reads them through the process boundary.
type PixelPair = { before: string; after: string };
type PixelBox = { x: number; y: number; width: number; height: number };
type PixelReport = { ratio: number; extraHeight: number; regions: PixelBox[] };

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

// screenshotPage renders the inline markup in a new context of exactly width by height CSS pixels at scale factor 1,
// and saves a screenshot. The device presets differ in scale (WebKit's is 2), so the context sets it explicitly.
async function screenshotPage(browser: Browser, file: string, width: number, height: number, markup: string) {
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

// pixelOutputDir is this test's own output directory, created on first use.
function pixelOutputDir(): string {
  const dir = test.info().outputDir;
  mkdirSync(dir, { recursive: true });
  return dir;
}

function pixelReportOf(run: CommandResult | undefined): PixelReport {
  expect(run?.code, run?.stderr).toBe(0);
  return JSON.parse(run?.stdout ?? "{}") as PixelReport;
}

Given("a pair of screenshots in which one block differs", async ({ browser }) => {
  const dir = pixelOutputDir();
  const before = path.join(dir, "block-a.png");
  const after = path.join(dir, "block-b.png");
  await screenshotPage(browser, before, 40, 30, "");
  const { x, y, width, height } = blockBox;
  await screenshotPage(
    browser,
    after,
    40,
    30,
    `<div style="position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;background:#000"></div>`,
  );
  blockPair = { before, after };
});

Given("a second pair of screenshots in which the pixels differ by at most 3 per channel", async ({ browser }) => {
  const dir = pixelOutputDir();
  const before = path.join(dir, "noise-a.png");
  const after = path.join(dir, "noise-b.png");
  await screenshotPage(browser, before, 40, 30, "");
  // #fcfcfc is 252 in every channel: a difference of 3 from white, within the tolerance of 8.
  await screenshotPage(
    browser,
    after,
    40,
    30,
    `<div style="position:absolute;left:0;top:0;width:40px;height:30px;background:#fcfcfc"></div>`,
  );
  noisePair = { before, after };
});

When("the pixel diff command compares both pairs at a tolerance of 8", async () => {
  expect(blockPair, "the block pair was written").toBeDefined();
  expect(noisePair, "the noise pair was written").toBeDefined();
  blockRun = await runParity([
    "pixel-diff",
    (blockPair as PixelPair).before,
    (blockPair as PixelPair).after,
    "--tolerance",
    "8",
  ]);
  noiseRun = await runParity([
    "pixel-diff",
    (noisePair as PixelPair).before,
    (noisePair as PixelPair).after,
    "--tolerance",
    "8",
  ]);
});

Then("the first pair reports the bounding box of the differing block", async () => {
  expect(pixelReportOf(blockRun).regions).toEqual([blockBox]);
});

Then("the second pair reports no differing region", async () => {
  expect(pixelReportOf(noiseRun).regions).toEqual([]);
});

Given("a pair of screenshots in which the second image is taller than the first by some rows", async ({ browser }) => {
  const dir = pixelOutputDir();
  const before = path.join(dir, "tall-a.png");
  const after = path.join(dir, "tall-b.png");
  await screenshotPage(browser, before, 40, sharedRows, "");
  await screenshotPage(
    browser,
    after,
    40,
    sharedRows + extraRows,
    `<div style="position:absolute;left:0;top:${sharedRows}px;width:40px;height:${extraRows}px;background:#000"></div>`,
  );
  tallPair = { before, after };
});

// The browser decodes both PNG files on a canvas and compares the shared rows pixel by pixel.
Given("the rows the two images share are identical", async ({ page }) => {
  expect(tallPair, "the tall pair was written").toBeDefined();
  const { before, after } = tallPair as PixelPair;
  const source = (file: string) => `data:image/png;base64,${readFileSync(file).toString("base64")}`;
  const sources: [string, string] = [source(before), source(after)];
  const identical = await page.evaluate(
    async ({ sources: [firstSource, secondSource], rows }: { sources: [string, string]; rows: number }) => {
      const load = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error("an image did not decode"));
          img.src = src;
        });
      const [first, second] = await Promise.all([load(firstSource), load(secondSource)]);
      const pixels = (img: HTMLImageElement) => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = rows;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("no 2d canvas context");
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
});

When("the pixel diff command compares the pair", async () => {
  expect(tallPair, "the tall pair was written").toBeDefined();
  const { before, after } = tallPair as PixelPair;
  tallRun = await runParity(["pixel-diff", before, after, "--tolerance", "0"]);
});

Then("no differing region lies in the rows the two images share", async () => {
  const report = pixelReportOf(tallRun);
  expect(report.regions.filter((box) => box.y < sharedRows)).toEqual([]);
});

Then("the extra height of the taller image is reported as one full-width region", async () => {
  const report = pixelReportOf(tallRun);
  expect(report.extraHeight).toBe(extraRows);
  expect(report.regions).toEqual([{ x: 0, y: sharedRows, width: 40, height: extraRows }]);
});
