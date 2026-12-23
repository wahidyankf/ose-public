import { describe, expect, it } from "vitest";
import {
  isBenchmarkDataset,
  isBenchmarkVector,
  isCalculatorVector,
  isFxDataset,
  isLivingDataset,
  isUrlStateVector,
  isDetailedBenchmark,
  isDetailedLiving,
  isDetailedUrlState,
} from "./dataset-shapes";
import {
  benchmarkFixture,
  benchmarkVectorFixture,
  calculatorVectorFixture,
  fxFixture,
  livingFixture,
  urlStateFixture,
} from "./dataset-fixtures";

describe("dataset shape validation", () => {
  it("accepts complete benchmark and living fixtures", () => {
    expect(isBenchmarkDataset(benchmarkFixture())).toBe(true);
    expect(isLivingDataset(livingFixture())).toBe(true);
    expect(isFxDataset(fxFixture())).toBe(true);
    expect(isBenchmarkVector(benchmarkVectorFixture())).toBe(true);
    expect(isCalculatorVector(calculatorVectorFixture())).toBe(true);
    expect(isUrlStateVector(urlStateFixture())).toBe(true);
  });

  it("rejects missing nested structures", () => {
    const benchmark = benchmarkFixture();
    const living = livingFixture();
    expect(isBenchmarkDataset({ ...benchmark, dataset: { ...benchmark.dataset, models: [null] } })).toBe(false);
    expect(isLivingDataset({ ...living, roleMatrix: { ...living.roleMatrix, salaries: { invalid: null } } })).toBe(
      false,
    );
    expect(isFxDataset({ fxSnapshotDate: "2026-01-01", ratesUsdPerUnit: { USD: "one" } })).toBe(false);
    expect(isBenchmarkVector({ compositeIndex: {}, substitutes: { target: "x", options: [null] } })).toBe(false);
    expect(isCalculatorVector({ essentialsLocal: [{ city: 1 }], savingsRow: [] })).toBe(false);
    expect(isUrlStateVector({ calculator: [{ state: null }] })).toBe(false);
  });

  it("rejects incomplete extended benchmark models", () => {
    expect(isDetailedBenchmark(benchmarkFixture())).toBe(false);
    expect(isDetailedLiving(livingFixture())).toBe(false);
    expect(isDetailedUrlState({ benchmark: [{ query: 1, state: {} }], calculator: [] })).toBe(false);
  });
});
