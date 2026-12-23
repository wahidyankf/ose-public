import type {
  BenchmarkDataset,
  BenchmarkVector,
  CalculatorVector,
  FxDataset,
  LivingDataset,
  UrlStateVector,
} from "@open-sharia-enterprise/ayokoding-data/dataset-checks";

type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === "string");
}

function objectArray(value: unknown, predicate: (item: unknown) => boolean): boolean {
  return Array.isArray(value) && value.every((item: unknown) => predicate(item));
}

function stringRecord(value: unknown): boolean {
  return record(value) && Object.values(value).every((item: unknown) => typeof item === "string");
}

function figure(value: unknown): boolean {
  return (
    record(value) &&
    typeof value.benchmark === "string" &&
    typeof value.version === "string" &&
    typeof value.value === "number" &&
    typeof value.source === "string"
  );
}

function model(value: unknown): boolean {
  return (
    record(value) &&
    typeof value.id === "string" &&
    typeof value.access === "string" &&
    objectArray(value.figures, figure)
  );
}

function spec(value: unknown): boolean {
  return record(value) && typeof value.id === "string" && typeof value.version === "string";
}

function checkedSource(value: unknown): boolean {
  return record(value) && typeof value.checkedOn === "string";
}

export function isBenchmarkDataset(value: unknown): value is BenchmarkDataset {
  if (!record(value) || !record(value.dataset) || !record(value.benchmarks)) {
    return false;
  }
  const { dataset, benchmarks } = value;
  return (
    typeof dataset.lastUpdated === "string" &&
    objectArray(dataset.models, model) &&
    objectArray(benchmarks.specs, spec) &&
    record(benchmarks.benchmarkTierAnchors) &&
    Object.values(benchmarks.benchmarkTierAnchors).every((item: unknown) => stringRecord(item)) &&
    typeof benchmarks.defaultSubstituteHarness === "string" &&
    strings(benchmarks.substituteHarnesses) &&
    strings(benchmarks.rosterCatalogHarnesses) &&
    objectArray(value.operators, checkedSource) &&
    objectArray(value.priceSources, checkedSource)
  );
}

function amount(value: unknown): boolean {
  return record(value) && typeof value.amount === "number";
}

function country(value: unknown): boolean {
  return (
    record(value) &&
    typeof value.id === "string" &&
    record(value.effectiveRate) &&
    amount(value.effectiveRate.low) &&
    amount(value.effectiveRate.mid) &&
    amount(value.effectiveRate.high)
  );
}

function city(value: unknown): boolean {
  return (
    record(value) &&
    typeof value.id === "string" &&
    typeof value.countryId === "string" &&
    typeof value.currency === "string"
  );
}

function gross(value: unknown): boolean {
  return record(value) && typeof value.monthlyGrossLocal === "number";
}

function band(value: unknown): boolean {
  return record(value) && gross(value.p25) && gross(value.median) && gross(value.p75);
}

function roleSet(value: unknown): boolean {
  return record(value) && Object.values(value).every((item: unknown) => band(item));
}

function rung(value: unknown): boolean {
  return record(value) && typeof value.rank === "number";
}

export function isLivingDataset(value: unknown): value is LivingDataset {
  return (
    record(value) &&
    typeof value.snapshotDate === "string" &&
    objectArray(value.countries, country) &&
    objectArray(value.cities, city) &&
    record(value.roleMatrix) &&
    objectArray(value.roleMatrix.ladder, rung) &&
    record(value.roleMatrix.salaries) &&
    Object.values(value.roleMatrix.salaries).every((item: unknown) => roleSet(item))
  );
}

export function isFxDataset(value: unknown): value is FxDataset {
  return (
    record(value) &&
    typeof value.fxSnapshotDate === "string" &&
    record(value.ratesUsdPerUnit) &&
    Object.values(value.ratesUsdPerUnit).every((item: unknown) => typeof item === "number")
  );
}

export function parseFxDataset(value: unknown): DeepReadonly<FxDataset> {
  if (!isFxDataset(value)) {
    throw new TypeError("Invalid FX dataset shape");
  }
  return value;
}

function option(value: unknown): boolean {
  return record(value) && typeof value.id === "string";
}

export function isBenchmarkVector(value: unknown): value is BenchmarkVector {
  return (
    record(value) &&
    record(value.compositeIndex) &&
    Object.values(value.compositeIndex).every((item: unknown) => item === null || typeof item === "number") &&
    record(value.substitutes) &&
    typeof value.substitutes.target === "string" &&
    objectArray(value.substitutes.options, option)
  );
}

export function parseBenchmarkVector(value: unknown): DeepReadonly<BenchmarkVector> {
  if (!isBenchmarkVector(value)) {
    throw new TypeError("Invalid benchmark vector shape");
  }
  return value;
}

function cityRow(value: unknown): boolean {
  return record(value) && typeof value.city === "string";
}

export function isCalculatorVector(value: unknown): value is CalculatorVector {
  return record(value) && objectArray(value.essentialsLocal, cityRow) && objectArray(value.savingsRow, cityRow);
}

export function parseCalculatorVector(value: unknown): DeepReadonly<CalculatorVector> {
  if (!isCalculatorVector(value)) {
    throw new TypeError("Invalid calculator vector shape");
  }
  return value;
}

function stateRow(value: unknown): boolean {
  return record(value) && record(value.state);
}

export function isUrlStateVector(value: unknown): value is UrlStateVector {
  return record(value) && (value.calculator === undefined || objectArray(value.calculator, stateRow));
}

interface DetailedFigure {
  benchmark: string;
  version: string;
  operator: string;
  value: number;
  source: string;
}
interface DetailedModel {
  id: string;
  vendor: string;
  access: string;
  harnesses: string[];
  figures: DetailedFigure[];
  price?: { input: number; output: number; source: string; listedBy: string };
  costPerTask?: { usd: number; operator: string };
  note?: string;
  releaseDate?: string;
}
export interface DetailedBenchmark {
  dataset: { lastUpdated: string; models: DetailedModel[] };
  benchmarks: {
    specs: { id: string; version: string; operatorOrder: string[] }[];
    tierAnchors: Record<string, string>;
    benchmarkTierAnchors: Record<string, Record<string, string>>;
    defaultSubstituteHarness: string;
    substituteHarnesses: string[];
    rosterCatalogHarnesses: string[];
    harnessDisplayNames: Record<string, string>;
  };
  operators: { id: string; checkedOn: string; sourceUpdated?: string }[];
  priceSources: { checkedOn: string }[];
}

function detailedFigure(value: unknown): boolean {
  return figure(value) && record(value) && typeof value.operator === "string";
}

function price(value: unknown): boolean {
  return (
    record(value) &&
    typeof value.input === "number" &&
    typeof value.output === "number" &&
    typeof value.source === "string" &&
    typeof value.listedBy === "string"
  );
}

function cost(value: unknown): boolean {
  return record(value) && typeof value.usd === "number" && typeof value.operator === "string";
}

function detailedModel(value: unknown): boolean {
  return (
    model(value) &&
    record(value) &&
    typeof value.vendor === "string" &&
    strings(value.harnesses) &&
    objectArray(value.figures, detailedFigure) &&
    (value.price === undefined || price(value.price)) &&
    (value.costPerTask === undefined || cost(value.costPerTask)) &&
    (value.note === undefined || typeof value.note === "string") &&
    (value.releaseDate === undefined || typeof value.releaseDate === "string")
  );
}

function detailedSpec(value: unknown): boolean {
  return spec(value) && record(value) && strings(value.operatorOrder);
}

function detailedOperator(value: unknown): boolean {
  return (
    checkedSource(value) &&
    record(value) &&
    typeof value.id === "string" &&
    (value.sourceUpdated === undefined || typeof value.sourceUpdated === "string")
  );
}

export function isDetailedBenchmark(value: unknown): value is DetailedBenchmark {
  return (
    isBenchmarkDataset(value) &&
    objectArray(value.dataset.models, detailedModel) &&
    objectArray(value.benchmarks.specs, detailedSpec) &&
    "tierAnchors" in value.benchmarks &&
    "harnessDisplayNames" in value.benchmarks &&
    stringRecord(value.benchmarks.tierAnchors) &&
    stringRecord(value.benchmarks.harnessDisplayNames) &&
    objectArray(value.operators, detailedOperator)
  );
}

export function parseDetailedBenchmark(value: unknown): DeepReadonly<DetailedBenchmark> {
  if (!isDetailedBenchmark(value)) {
    throw new TypeError("Invalid detailed benchmark shape");
  }
  return value;
}

export interface DetailedLiving extends LivingDataset {
  cities: { id: string; countryId: string; currency: string; region: string; subNational?: unknown }[];
  roleMatrix: LivingDataset["roleMatrix"] & { snapshotDate: string; ladder: { role: string; rank: number }[] };
}

function detailedCity(value: unknown): boolean {
  return city(value) && record(value) && typeof value.region === "string";
}

function detailedRung(value: unknown): boolean {
  return rung(value) && record(value) && typeof value.role === "string";
}

export function isDetailedLiving(value: unknown): value is DetailedLiving {
  return (
    isLivingDataset(value) &&
    objectArray(value.cities, detailedCity) &&
    "snapshotDate" in value.roleMatrix &&
    typeof value.roleMatrix.snapshotDate === "string" &&
    objectArray(value.roleMatrix.ladder, detailedRung)
  );
}

export function parseDetailedLiving(value: unknown): DeepReadonly<DetailedLiving> {
  if (!isDetailedLiving(value)) {
    throw new TypeError("Invalid detailed living dataset shape");
  }
  return value;
}

export interface DetailedUrlState {
  benchmark: { query: string; state: Record<string, unknown> }[];
  calculator: { query: string; state: Record<string, unknown> }[];
}

function queryState(value: unknown): boolean {
  return stateRow(value) && record(value) && typeof value.query === "string";
}

export function isDetailedUrlState(value: unknown): value is DetailedUrlState {
  return record(value) && objectArray(value.benchmark, queryState) && objectArray(value.calculator, queryState);
}

export function parseDetailedUrlState(value: unknown): DeepReadonly<DetailedUrlState> {
  if (!isDetailedUrlState(value)) {
    throw new TypeError("Invalid detailed URL state shape");
  }
  return value;
}
