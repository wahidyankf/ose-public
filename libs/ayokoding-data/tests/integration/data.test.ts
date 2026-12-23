// Ayokoding-data unit tests: the shared JSON is structurally sound, matches its
// provenance record, and stays consistent with the checked-in test vectors.
// In-memory only: JSON is parsed, never executed, and no product service runs.
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  parseDetailedBenchmark,
  parseDetailedLiving,
  parseFxDataset,
  parseBenchmarkVector,
  parseCalculatorVector,
  parseDetailedUrlState,
} from "@ayokoding-test/dataset-shapes";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const dataDir = path.join(ROOT, "data");
const vectorsDir = path.join(ROOT, "test-vectors");
const provenancePath = path.join(ROOT, "provenance.md");

function json(name: string): unknown {
  const file = path.join(dataDir, name);
  expect(existsSync(file), `missing data file: ${file}`).toBe(true);
  return JSON.parse(readFileSync(file, "utf8"));
}

function vectors(name: string): unknown {
  const file = path.join(vectorsDir, name);
  expect(existsSync(file), `missing vector file: ${file}`).toBe(true);
  return JSON.parse(readFileSync(file, "utf8"));
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/u;
const MAX_BENCHMARK_SCORE = 100;
const MIN_ANCHOR_FIGURES = 2;
const TIER_COUNT = 3;
const ROLE_COUNT = 15;
const HARNESS_IDS = new Set([
  "claude-code",
  "codex-cli",
  "command-code",
  "command-code-pro",
  "cursor",
  "muse-code",
  "opencode-go",
  "opencode-zen",
]);

function benchmark(): ReturnType<typeof parseDetailedBenchmark> {
  return parseDetailedBenchmark(json("ai-benchmark.json"));
}

describe("provenance record", () => {
  it("exists and names every dataset, date, and consumer contract", () => {
    expect(existsSync(provenancePath), `missing ${provenancePath}`).toBe(true);
    const provenance = readFileSync(provenancePath, "utf8");
    const data = benchmark();
    const living = parseDetailedLiving(json("cost-of-living.json"));
    const fx = parseFxDataset(json("fx.json"));
    for (const token of [
      "data/ai-benchmark.json",
      "data/cost-of-living.json",
      "data/fx.json",
      data.dataset.lastUpdated,
      living.snapshotDate,
      fx.fxSnapshotDate,
      "never to an edited expectation",
    ]) {
      expect(provenance, `provenance must record ${token}`).toContain(token);
    }
  });
});

describe("provenance sourcing rules", () => {
  it("names sources and the re-sourcing prompt for every dataset section", () => {
    const provenance = readFileSync(provenancePath, "utf8");
    for (const section of ["## AI benchmark", "## Cost of living", "## FX", "## Format migration", "## Consumers"]) {
      expect(provenance, `provenance must keep ${section}`).toContain(section);
    }
    for (const token of ["re-sourcing", "re-source", "extraction", "mismatch returns to extraction"]) {
      expect(provenance, `provenance must state the sourcing rule ${token}`).toContain(token);
    }
  });

  it("keeps migration promises in the JSON itself", () => {
    for (const name of ["ai-benchmark.json", "cost-of-living.json", "fx.json"]) {
      const raw = readFileSync(path.join(dataDir, name), "utf8");
      expect(raw, `${name} must not leak undefined placeholders`).not.toContain("undefined");
    }
    const data = benchmark();
    for (const model of data.dataset.models) {
      for (const figure of model.figures) {
        expect(figure.source, `figure needs a source`).toBeTruthy();
      }
      if (model.price !== undefined) {
        expect(model.price.listedBy, `price needs listedBy`).toBeTruthy();
      }
    }
  });
});

describe("ai-benchmark.json", () => {
  it("carries an ISO last-updated date no earlier than any source check", () => {
    const data = benchmark();
    expect(data.dataset.lastUpdated).toMatch(ISO_DATE);
    for (const s of [...data.operators, ...data.priceSources]) {
      expect(s.checkedOn).toMatch(ISO_DATE);
      expect(s.checkedOn <= data.dataset.lastUpdated).toBe(true);
    }
  });

  it("has unique model ids over known harnesses", () => {
    const { models } = benchmark().dataset;
    expect(new Set(models.map((m) => m.id)).size).toBe(models.length);
    for (const m of models) {
      for (const h of m.harnesses) {
        expect(HARNESS_IDS, m.id).toContain(h);
      }
    }
  });

  it("keeps figures pinned, ranged, single-per-benchmark, and explained when priced", () => {
    const data = benchmark();
    const specById = new Map(data.benchmarks.specs.map((s) => [s.id, s]));
    for (const m of data.dataset.models) {
      const seen = new Set<string>();
      for (const f of m.figures) {
        const spec = specById.get(f.benchmark);
        expect(spec, `${m.id}: unknown benchmark`).toBeDefined();
        expect(f.version, `${m.id}: unpinned figure`).toBe(spec?.version);
        expect(f.value).toBeGreaterThanOrEqual(0);
        expect(f.value).toBeLessThanOrEqual(MAX_BENCHMARK_SCORE);
        expect(spec?.operatorOrder, `${m.id}: unknown operator`).toContain(f.operator);
        expect(seen.has(f.benchmark), `${m.id}: duplicate figure`).toBe(false);
        seen.add(f.benchmark);
      }
      if (m.access === "limited") {
        expect(m.note, m.id).toBeTruthy();
      }
      if (m.price === undefined) {
        expect(m.note, m.id).toBeTruthy();
      }
      if (m.costPerTask !== undefined) {
        expect(
          m.figures.some((f) => f.operator === m.costPerTask?.operator),
          m.id,
        ).toBe(true);
      }
    }
  });

  it("keeps the anchored tiers rated on general-access models", () => {
    const data = benchmark();
    for (const anchorId of Object.values(data.benchmarks.tierAnchors)) {
      const anchor = data.dataset.models.find((m) => m.id === anchorId);
      expect(anchor, `missing anchor ${anchorId}`).toBeDefined();
      expect(anchor?.access).toBe("general");
      expect(anchor?.figures.length).toBeGreaterThanOrEqual(MIN_ANCHOR_FIGURES);
    }
  });

  it("covers every benchmark with descending per-benchmark anchor floors", () => {
    const data = benchmark();
    const specById = new Map(data.benchmarks.specs.map((s) => [s.id, s]));
    expect(new Set(Object.keys(data.benchmarks.benchmarkTierAnchors))).toEqual(
      new Set(data.benchmarks.specs.map((s) => s.id)),
    );
    for (const [benchmarkId, tiers] of Object.entries(data.benchmarks.benchmarkTierAnchors)) {
      const spec = specById.get(benchmarkId);
      expect(Object.keys(tiers).toSorted()).toEqual(["execution", "planning", "ultra"]);
      expect(new Set(Object.values(tiers)).size, `${benchmarkId}: anchors must differ`).toBe(TIER_COUNT);
      const floors: number[] = [];
      for (const tier of ["ultra", "planning", "execution"]) {
        const anchor = data.dataset.models.find((m) => m.id === tiers[tier]);
        expect(anchor, `${benchmarkId}/${tier}: missing anchor ${tiers[tier]}`).toBeDefined();
        expect(anchor?.access, `${benchmarkId}/${tier}`).toBe("general");
        const figure = anchor?.figures.find((f) => f.benchmark === benchmarkId);
        expect(figure, `${benchmarkId}/${tier}: anchor needs a scored figure there`).toBeDefined();
        expect(figure?.version, `${benchmarkId}/${tier}`).toBe(spec?.version);
        const newer = data.dataset.models.filter(
          (m) => m.vendor === anchor?.vendor && (m.releaseDate ?? "") > (anchor.releaseDate ?? "9999"),
        );
        expect(newer.length, `${benchmarkId}/${tier}: anchor needs a newer same-vendor model`).toBeGreaterThan(0);
        if (figure === undefined) {
          throw new Error(`${benchmarkId}/${tier}: anchor needs a scored figure`);
        }
        floors.push(figure.value);
      }
      const [ultra, planning, execution] = floors;
      if (ultra === undefined || planning === undefined || execution === undefined) {
        throw new Error(`${benchmarkId}: all three floors are required`);
      }
      expect(ultra, `${benchmarkId}: ultra floor above planning`).toBeGreaterThan(planning);
      expect(planning, `${benchmarkId}: planning floor above execution`).toBeGreaterThan(execution);
    }
  });

  it("keeps the substitute finder inside the offered catalog harnesses", () => {
    const { benchmarks } = benchmark();
    expect(benchmarks.substituteHarnesses.length).toBeGreaterThan(0);
    for (const h of benchmarks.substituteHarnesses) {
      expect([...benchmarks.rosterCatalogHarnesses, "command-code-pro"], h).toContain(h);
    }
    expect(benchmarks.substituteHarnesses).toContain(benchmarks.defaultSubstituteHarness);
    expect(Object.keys(benchmarks.harnessDisplayNames).toSorted()).toEqual([...HARNESS_IDS].toSorted());
  });
});

describe("cost-of-living.json and fx.json", () => {
  it("keeps two independent ISO snapshot dates and one fx home", () => {
    const living = parseDetailedLiving(json("cost-of-living.json"));
    const fx = parseFxDataset(json("fx.json"));
    expect(living.snapshotDate).toMatch(ISO_DATE);
    expect(fx.fxSnapshotDate).toMatch(ISO_DATE);
    expect(fx.fxSnapshotDate).not.toBe(living.snapshotDate);
    expect(living, "fx must live only in fx.json").not.toHaveProperty("fx");
    expect(living, "fx must live only in fx.json").not.toHaveProperty("ratesUsdPerUnit");
    expect(fx.ratesUsdPerUnit.USD).toBe(1);
    for (const [code, rate] of Object.entries(fx.ratesUsdPerUnit)) {
      expect(rate, code).toBeGreaterThan(0);
    }
  });

  it("resolves every city through the shared fx table", () => {
    const living = parseDetailedLiving(json("cost-of-living.json"));
    const fx = parseFxDataset(json("fx.json"));
    const countryIds = new Set(living.countries.map((c) => c.id));
    for (const city of living.cities) {
      expect(countryIds.has(city.countryId), city.id).toBe(true);
      expect(fx.ratesUsdPerUnit[city.currency], `${city.id} currency`).toBeGreaterThan(0);
      if (["us", "ca", "ch"].includes(city.countryId)) {
        expect(city.subNational, city.id).toBeDefined();
      } else {
        expect(city, `${city.id} must not gain subNational`).not.toHaveProperty("subNational");
      }
    }
    for (const country of living.countries) {
      const { low, mid, high } = country.effectiveRate;
      expect(mid.amount).toBeGreaterThanOrEqual(low.amount);
      expect(high.amount).toBeGreaterThanOrEqual(mid.amount);
    }
  });

  it("keeps a 15-rung ladder and a full role matrix", () => {
    const living = parseDetailedLiving(json("cost-of-living.json"));
    expect(living.roleMatrix.snapshotDate).toBe(living.snapshotDate);
    expect(living.roleMatrix.ladder).toHaveLength(ROLE_COUNT);
    expect(living.roleMatrix.ladder.map((r) => r.rank)).toEqual(living.roleMatrix.ladder.map((_, i) => i + 1));
    const countryIds = Object.keys(living.roleMatrix.salaries);
    expect(countryIds.length).toBeGreaterThan(0);
    for (const [countryId, roles] of Object.entries(living.roleMatrix.salaries)) {
      expect(Object.keys(roles)).toHaveLength(ROLE_COUNT);
      for (const [role, dist] of Object.entries(roles)) {
        expect(dist.p25.monthlyGrossLocal, `${countryId}/${role}`).toBeGreaterThan(0);
        expect(dist.median.monthlyGrossLocal, `${countryId}/${role}`).toBeGreaterThanOrEqual(
          dist.p25.monthlyGrossLocal,
        );
        expect(dist.p75.monthlyGrossLocal, `${countryId}/${role}`).toBeGreaterThanOrEqual(
          dist.median.monthlyGrossLocal,
        );
      }
    }
  });
});

describe("test-vectors consistency", () => {
  it("references only dataset models, cities, and url keys", () => {
    const data = benchmark();
    const modelIds = new Set(data.dataset.models.map((m) => m.id));
    const b = parseBenchmarkVector(vectors("benchmark.json"));
    for (const id of Object.keys(b.compositeIndex)) {
      expect(modelIds.has(id), id).toBe(true);
    }
    expect(modelIds.has(b.substitutes.target)).toBe(true);
    for (const o of b.substitutes.options) {
      expect(modelIds.has(o.id), o.id).toBe(true);
    }

    const living = parseDetailedLiving(json("cost-of-living.json"));
    const cityIds = new Set(living.cities.map((c) => c.id));
    const c = parseCalculatorVector(vectors("calculator.json"));
    for (const row of c.savingsRow) {
      expect(cityIds.has(row.city), row.city).toBe(true);
    }

    const u = parseDetailedUrlState(vectors("url-state.json"));
    for (const { state } of u.benchmark) {
      expect(Object.keys(state).toSorted()).toEqual(
        Object.keys(state)
          .filter((k) => ["harness", "tier", "sub", "subHarness"].includes(k))
          .toSorted(),
      );
    }
    for (const { state } of u.calculator) {
      for (const key of Object.keys(state)) {
        expect(
          ["tab", "region", "countryId", "cityId", "household", "schoolType", "area", "gross", "minRole"],
          `unknown calculator state key ${key}`,
        ).toContain(key);
      }
    }
  });
});

describe("closed inventory", () => {
  it("enumerates the closed three-file data and three-file vector inventory by name", () => {
    const dataFiles = readdirSync(dataDir)
      .filter((name) => name.endsWith(".json"))
      .toSorted();
    expect(dataFiles).toEqual(["ai-benchmark.json", "cost-of-living.json", "fx.json"]);
    const vectorFiles = readdirSync(vectorsDir)
      .filter((name) => name.endsWith(".json"))
      .toSorted();
    expect(vectorFiles).toEqual(["benchmark.json", "calculator.json", "url-state.json"]);
    for (const item of ["data/ai-benchmark.json", "data/cost-of-living.json", "data/fx.json", "provenance.md"]) {
      expect(existsSync(path.join(ROOT, item)), `missing inventory item: ${item}`).toBe(true);
    }
    expect(existsSync(vectorsDir), "missing inventory item: test-vectors/").toBe(true);
  });

  it("resolves every markdown reference in provenance.md to an existing repo file", () => {
    const repoRoot = path.resolve(ROOT, "..", "..");
    const references = [
      "libs/ayokoding-data/data/ai-benchmark.json",
      "libs/ayokoding-data/data/cost-of-living.json",
      "libs/ayokoding-data/data/fx.json",
      "libs/ayokoding-data/provenance.md",
      "apps/ayokoding-web/docs/ai-benchmark/data-sourcing-prompt.md",
      "apps/ayokoding-web/docs/cost-of-living-calculator/data-sourcing-prompt.md",
      "apps/ayokoding-web",
    ];
    const provenance = readFileSync(provenancePath, "utf8");
    expect(provenance).toContain("data/ai-benchmark.json");
    for (const reference of references) {
      expect(existsSync(path.join(repoRoot, reference)), `provenance reference missing: ${reference}`).toBe(true);
    }
  });
});
