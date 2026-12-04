// Design-parity capture and report (AC-20, P6-Harness). It runs only under `test:e2e:design-parity`, with the old app
// on 3101 and the new app on 3191. Modes, selected by DESIGN_PARITY_MODE:
//   matrix    checks that every inventory URL has a page class (no browser capture)
//   noise     captures the old site twice per sample and measures the largest per-channel difference
//   baseline  compares the old and new sites at DESIGN_PARITY_TOLERANCE, the measured noise floor
// A difference is reported, never asserted: the owner accepts or fixes each row at the Phase 6 gate.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import {
  ACCEPTED_MASKS,
  NON_PAGE_ROUTES,
  OLD_ORIGIN,
  PAGE_CLASSES,
  THEMES,
  assertMaskRowsAccepted,
  capture,
  captureBoth,
  classify,
  headingOrderProblems,
  inventoryFile,
  intersects,
  maskMode,
  maxChannelDelta,
  pixelDiff,
  repoRoot,
  pngSize,
  sameSize,
  sampledInMode,
  samplesFor,
  sizeText,
  structureDifferences,
  type Box,
  type Locale,
  type MaskMeasure,
  type Theme,
} from "../support/design-parity";

const mode = process.env.DESIGN_PARITY_MODE ?? "baseline";
const outDir = process.env.DESIGN_PARITY_OUT ?? path.join(repoRoot, "local-tmp", "design-parity");
const workDir = path.join(outDir, "captures");
const ownerDecisionFile = path.join(repoRoot, "plans/in-progress/ayokoding-app-web/evidence/P6-Gate/owner-decision.md");

// A closing run masks the accepted rows (D27). The mask applies only to a row the owner decision records as accepted.
const applyMask = maskMode() === "accepted";
if (applyMask) assertMaskRowsAccepted(readFileSync(ownerDecisionFile, "utf8"));

// Baseline needs the measured floor; a run without one would judge every difference against an invented number.
function requiredTolerance(): number {
  const raw = process.env.DESIGN_PARITY_TOLERANCE;
  if (raw === undefined || !/^\d+$/.test(raw) || Number(raw) > 255) {
    throw new Error("baseline mode needs DESIGN_PARITY_TOLERANCE, the noise floor from the noise run (0 to 255)");
  }
  return Number(raw);
}
// The error mode compares the same way as the baseline (its classes are sampled only there), so it needs the same floor.
const comparing = mode === "baseline" || mode === "error";
const tolerance = comparing ? requiredTolerance() : 0;

const inventory = JSON.parse(readFileSync(inventoryFile, "utf8")) as { urls: string[] };
const samples = samplesFor(inventory.urls).filter((sample) => sampledInMode(sample.cls, mode));

// A row whose two captures differ in height has no pixel ratio: the tool compares same-size images only, and the
// height difference is itself the finding, so `sizes` names both heights and `ratio` stays undefined.
type Row = {
  cls: string;
  locale: Locale;
  route: string;
  width: number;
  theme: Theme;
  oldStatus: number;
  newStatus: number;
  structure: string[];
  newHeadingProblems: string[];
  sizes: string | undefined;
  ratio: number | undefined;
  regions: Box[];
  oldMasks: MaskMeasure[];
  newMasks: MaskMeasure[];
};

type NoiseRow = {
  cls: string;
  locale: Locale;
  route: string;
  width: number;
  theme: Theme;
  sizes: string | undefined;
  ratioAtZero: number | undefined;
  maxDelta: number | undefined;
};

const rows: Row[] = [];
const noiseRows: NoiseRow[] = [];
let firstNoisePairSaved = false;

function renderMatrix(counts: Map<string, number>, unassigned: string[]): string {
  const lines = [
    "# Page-class matrix",
    "",
    "Each class is assigned by URL shape to the inventory of the old app (`www-url-inventory.json`). The first",
    "class whose rule matches an inventory URL owns it. A class with no URL in a locale does not exist there.",
    "",
    "| Class | Inventory URLs |",
    "| --- | ---: |",
  ];
  for (const cls of PAGE_CLASSES) lines.push(`| ${cls.name} | ${counts.get(cls.name) ?? 0} |`);
  lines.push("", `Unassigned inventory URLs (excluding non-page documents): ${unassigned.length}`, "");
  lines.push("## Samples", "", "| Class | Locale | Route |", "| --- | --- | --- |");
  for (const sample of samples) lines.push(`| ${sample.cls} | ${sample.locale} | ${sample.route} |`);
  lines.push("");
  return lines.join("\n");
}

function renderReport(): string {
  const regionRows = rows.filter((row) => row.regions.length > 0).length;
  const sizeRows = rows.filter((row) => row.sizes !== undefined).length;
  const structureRows = rows.filter((row) => row.structure.length > 0).length;
  const lines = [
    "# Design-parity baseline report",
    "",
    `Tolerance (per channel, the measured noise floor): ${tolerance}`,
    `Rows: ${rows.length}. Rows with a differing region: ${regionRows}. Rows whose page heights differ: ${sizeRows}. ` +
      `Rows with a structural difference: ${structureRows}.`,
    "",
    "| Class | Locale | Route | Width | Theme | Old status | New status | Pixel ratio | Regions | Heights | Structure | New heading problems |",
    "| --- | --- | --- | ---: | --- | ---: | ---: | ---: | ---: | --- | --- | --- |",
  ];
  for (const row of rows) {
    const ratio = row.ratio === undefined ? "not compared" : row.ratio.toFixed(6);
    lines.push(
      `| ${row.cls} | ${row.locale} | ${row.route} | ${row.width} | ${row.theme} | ${row.oldStatus} | ${row.newStatus} | ${ratio} | ${row.regions.length} | ${row.sizes ?? "same"} | ${row.structure.join("; ") || "none"} | ${row.newHeadingProblems.join("; ") || "none"} |`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

// unionOf returns the smallest box that holds every region, or undefined when there are none.
function unionOf(regions: readonly Box[]): Box | undefined {
  if (regions.length === 0) return undefined;
  const left = regions.reduce((min, box) => Math.min(min, box.x), Number.POSITIVE_INFINITY);
  const top = regions.reduce((min, box) => Math.min(min, box.y), Number.POSITIVE_INFINITY);
  const right = regions.reduce((max, box) => Math.max(max, box.x + box.width), Number.NEGATIVE_INFINITY);
  const bottom = regions.reduce((max, box) => Math.max(max, box.y + box.height), Number.NEGATIVE_INFINITY);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

function renderExceptions(): string {
  const lines = [
    "# Design-parity exceptions",
    "",
    "Every difference above the noise floor, every page whose height differs, and every structural difference of the",
    "baseline report. The owner reviews each row at the Phase 6 gate and accepts it with a reason or asks for a fix.",
    "Owner decision: pending for every row.",
    "",
    "Known difference left to P6-Shell, not decided here: the theme default. With no stored theme, the old app renders dark",
    "and the new app renders light. The harness writes the theme explicitly for both sites, so every row above compares one",
    "theme on each side, and this default difference does not appear in any row.",
    "",
    "Each row is one page sample. Regions is the count of differing regions the pixel tool reported for it, and the union is",
    "the smallest box holding all of them. A page-height difference adds one full-width region below the shared rows, and",
    "the union includes it. The per-region list is too long to review row by row, so the baseline keeps only the count.",
    "",
    "| Class | Locale | Route | Width | Theme | Regions | Union of regions (x, y, width, height) | Size (px) | Other difference | Owner decision |",
    "| --- | --- | --- | ---: | --- | ---: | --- | ---: | --- | --- |",
  ];
  for (const row of rows) {
    if (row.regions.length === 0 && row.structure.length === 0 && row.sizes === undefined) continue;
    const other = [row.sizes ? `page heights differ (${row.sizes})` : "", ...row.structure].filter(Boolean);
    const union = unionOf(row.regions);
    const place = union ? `${union.x}, ${union.y}, ${union.width}, ${union.height}` : "none";
    const size = union ? `${union.width} x ${union.height}` : "none";
    lines.push(
      `| ${row.cls} | ${row.locale} | ${row.route} | ${row.width} | ${row.theme} | ${row.regions.length} | ${place} | ${size} | ${other.join("; ") || "none"} | pending |`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

// regionsOver counts the differing regions that touch the measured elements of one accepted row, in either capture.
function regionsOver(row: Row, id: string): number {
  const boxes: Box[] = [...row.oldMasks, ...row.newMasks]
    .filter((measure) => measure.row === id)
    .flatMap((measure) => measure.boxes);
  return row.regions.filter((region) => boxes.some((box) => intersects(region, box))).length;
}

function renderMaskReport(): string {
  const state = applyMask
    ? "accepted: the accepted rows are masked in both captures"
    : "off: the accepted rows are measured, not masked";
  const lines = [
    "# Accepted-difference mask report",
    "",
    `Mask mode: ${state}.`,
    "",
    "Each cell is `old elements / new elements (regions over them)`. Elements are the matches of the row's selector on",
    "each capture. Regions over them are the differing regions of the pixel report that touch one of those elements.",
    "`n/a` means the row has no selector for that sample.",
    "",
    `| Class | Locale | Route | Width | Theme | ${ACCEPTED_MASKS.map((m) => `${m.row} ${m.name}`).join(" | ")} |`,
    `| --- | --- | --- | ---: | --- | ${ACCEPTED_MASKS.map(() => "---").join(" | ")} |`,
  ];
  for (const row of rows) {
    const cells = ACCEPTED_MASKS.map((mask) => {
      const old = row.oldMasks.find((measure) => measure.row === mask.row);
      const next = row.newMasks.find((measure) => measure.row === mask.row);
      if (!old && !next) return "n/a";
      return `${old?.elements ?? 0} / ${next?.elements ?? 0} (${regionsOver(row, mask.row)})`;
    });
    lines.push(`| ${row.cls} | ${row.locale} | ${row.route} | ${row.width} | ${row.theme} | ${cells.join(" | ")} |`);
  }
  lines.push("");
  return lines.join("\n");
}

function renderNoise(): string {
  const measured = noiseRows.filter((row) => row.maxDelta !== undefined);
  const floor = measured.reduce((largest, row) => Math.max(largest, row.maxDelta ?? 0), 0);
  const unmeasured = noiseRows.length - measured.length;
  const lines = [
    "# Design-parity noise floor",
    "",
    "Each sample captured the old site twice at one width and theme. `maxDelta` is the largest per-channel difference",
    "between the two captures of that page. The floor is the largest `maxDelta` over every sample whose two captures have",
    `the same height. Samples whose heights differ are listed as not measured: ${unmeasured} of ${noiseRows.length}.`,
    "",
    `Largest per-channel difference observed (noise floor): ${floor}`,
    "",
    "| Class | Locale | Route | Width | Theme | Heights | Ratio at tolerance 0 | Max per-channel delta |",
    "| --- | --- | --- | ---: | --- | --- | ---: | ---: |",
  ];
  for (const row of noiseRows) {
    const ratio = row.ratioAtZero === undefined ? "not compared" : row.ratioAtZero.toFixed(6);
    const delta = row.maxDelta === undefined ? "not measured" : String(row.maxDelta);
    lines.push(
      `| ${row.cls} | ${row.locale} | ${row.route} | ${row.width} | ${row.theme} | ${row.sizes ?? "same"} | ${ratio} | ${delta} |`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

test.describe("design parity", () => {
  test.describe.configure({ timeout: 300000 });

  test.afterAll(() => {
    mkdirSync(outDir, { recursive: true });
    if (mode === "noise") writeFileSync(path.join(outDir, "noise.md"), renderNoise());
    if (comparing) {
      writeFileSync(path.join(outDir, "report.md"), renderReport());
      writeFileSync(path.join(outDir, "exceptions.md"), renderExceptions());
      writeFileSync(path.join(outDir, "mask-report.md"), renderMaskReport());
    }
    rmSync(workDir, { recursive: true, force: true });
  });

  test("the page-class matrix assigns every inventory URL to one class", () => {
    const counts = new Map<string, number>();
    const unassigned: string[] = [];
    for (const url of inventory.urls) {
      const assigned = classify(url);
      if (assigned) counts.set(assigned.cls, (counts.get(assigned.cls) ?? 0) + 1);
      else if (!NON_PAGE_ROUTES.has(url)) unassigned.push(url);
    }
    expect(unassigned, "inventory URLs with no page class").toEqual([]);
    if (mode === "matrix") {
      mkdirSync(outDir, { recursive: true });
      writeFileSync(path.join(outDir, "page-classes.md"), renderMatrix(counts, unassigned));
    }
  });

  for (const sample of samples) {
    for (const width of sample.widths) {
      for (const theme of THEMES) {
        const title = `${sample.cls} ${sample.locale} ${width}px ${theme}`;
        test(title, async ({ browser }) => {
          if (mode === "noise") {
            const first = await capture(browser, OLD_ORIGIN, sample.route, width, theme);
            const second = await capture(browser, OLD_ORIGIN, sample.route, width, theme);
            const sameHeight = sameSize(first.png, second.png);
            if (!firstNoisePairSaved) {
              firstNoisePairSaved = true;
              mkdirSync(outDir, { recursive: true });
              writeFileSync(path.join(outDir, "noise-first-capture-a.png"), first.png);
              writeFileSync(path.join(outDir, "noise-first-capture-b.png"), second.png);
            }
            if (!sameHeight) {
              noiseRows.push({
                cls: sample.cls,
                locale: sample.locale,
                route: sample.route,
                width,
                theme,
                sizes: sizeText(first.png, second.png),
                ratioAtZero: undefined,
                maxDelta: undefined,
              });
              return;
            }
            const atZero = await pixelDiff(workDir, first.png, second.png, 0);
            const maxDelta = atZero.ratio === 0 ? 0 : await maxChannelDelta(workDir, first.png, second.png);
            noiseRows.push({
              cls: sample.cls,
              locale: sample.locale,
              route: sample.route,
              width,
              theme,
              sizes: undefined,
              ratioAtZero: atZero.ratio,
              maxDelta,
            });
            return;
          }
          if (!comparing) return;

          const { oldSite, newSite } = await captureBoth(
            browser,
            sample.route,
            width,
            theme,
            { cls: sample.cls, locale: sample.locale },
            applyMask,
            sample.open,
          );
          const structure = structureDifferences(oldSite.structure, newSite.structure);
          const newHeadingProblems = headingOrderProblems(newSite.structure.headings);
          // The pixel tool compares the rows two captures share and reports a taller capture's extra rows as a region,
          // so only a width mismatch, which the tool refuses, is left uncompared.
          const sameWidth = pngSize(oldSite.png).width === pngSize(newSite.png).width;
          const diff = sameWidth ? await pixelDiff(workDir, oldSite.png, newSite.png, tolerance) : undefined;
          // DESIGN_PARITY_DUMP=1 keeps each differing cell's captures and region boxes for diagnosis (evidence only; the
          // bar and the masks are unchanged).
          if (process.env.DESIGN_PARITY_DUMP === "1") {
            // The structure of every cell (landmarks, headings, focus) is kept, so an outline can be read from evidence.
            const stem = `${sample.cls.replace(/\s+/g, "-")}-${sample.locale}-${width}-${theme}`;
            const dumpDir = path.join(outDir, "dump");
            mkdirSync(dumpDir, { recursive: true });
            writeFileSync(path.join(dumpDir, `${stem}-old-structure.json`), JSON.stringify(oldSite.structure, null, 1));
            writeFileSync(path.join(dumpDir, `${stem}-new-structure.json`), JSON.stringify(newSite.structure, null, 1));
          }
          if (process.env.DESIGN_PARITY_DUMP === "1" && diff && diff.regions.length > 0) {
            const stem = `${sample.cls.replace(/\s+/g, "-")}-${sample.locale}-${width}-${theme}`;
            const dumpDir = path.join(outDir, "dump");
            mkdirSync(dumpDir, { recursive: true });
            writeFileSync(path.join(dumpDir, `${stem}.regions.json`), JSON.stringify(diff.regions, null, 1));
            writeFileSync(path.join(dumpDir, `${stem}-old.png`), oldSite.png);
            writeFileSync(path.join(dumpDir, `${stem}-new.png`), newSite.png);
            writeFileSync(path.join(dumpDir, `${stem}-old-boxes.json`), JSON.stringify(oldSite.boxes ?? [], null, 1));
            writeFileSync(path.join(dumpDir, `${stem}-new-boxes.json`), JSON.stringify(newSite.boxes ?? [], null, 1));
          }
          rows.push({
            cls: sample.cls,
            locale: sample.locale,
            route: sample.route,
            width,
            theme,
            oldStatus: oldSite.status,
            newStatus: newSite.status,
            structure,
            newHeadingProblems,
            sizes: sameSize(oldSite.png, newSite.png) ? undefined : sizeText(oldSite.png, newSite.png),
            ratio: diff?.ratio,
            regions: diff?.regions ?? [],
            oldMasks: oldSite.masks,
            newMasks: newSite.masks,
          });
        });
      }
    }
  }
});
