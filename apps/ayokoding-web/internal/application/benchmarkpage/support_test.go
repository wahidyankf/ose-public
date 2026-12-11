package benchmarkpage_test

import (
	"encoding/json"
	"net/url"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/shareddata"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

// loadDataset decodes the shared AI benchmark dataset from the embedded copy
// the build vendors, so the unit run reads no disk.
func loadDataset(t *testing.T) *benchmark.Dataset {
	t.Helper()
	raw, err := shareddata.Benchmark()
	if err != nil {
		t.Fatalf("shared benchmark data: %v", err)
	}
	dataset, err := benchmark.LoadDataset(raw)
	if err != nil {
		t.Fatalf("LoadDataset: %v", err)
	}
	return dataset
}

func modelByID(t *testing.T, dataset *benchmark.Dataset, modelID string) *benchmark.Model {
	t.Helper()
	for index := range dataset.Models {
		if dataset.Models[index].ID == modelID {
			return &dataset.Models[index]
		}
	}
	t.Fatalf("model %q is missing from the shared dataset", modelID)
	return nil
}

func mustParseBenchmarkQuery(t *testing.T, encoded string) url.Values {
	t.Helper()
	query, err := url.ParseQuery(encoded)
	if err != nil {
		t.Fatalf("ParseQuery: %v", err)
	}
	return query
}

// fixtureDataset builds the shared dataset shape from the given roster. The anchors are three frontier models scored
// 60, 55, and 45 on every benchmark, so the per-benchmark tiers follow tierScore.
func fixtureDataset(t *testing.T, roster ...map[string]any) *benchmark.Dataset {
	t.Helper()
	anchorScores := map[string]float64{"b1": 60, "b2": 60, "b3": 60, "b4": 60}
	planningScores := map[string]float64{"b1": 55, "b2": 55, "b3": 55, "b4": 55}
	executionScores := map[string]float64{"b1": 45, "b2": 45, "b3": 45, "b4": 45}
	models := []map[string]any{
		fixtureModel("anchor-ultra", anchorScores),
		fixtureModel("anchor-planning", planningScores),
		fixtureModel("anchor-execution", executionScores),
	}
	models = append(models, roster...)
	var specs []map[string]any
	for _, id := range fixtureBenchmarks() {
		specs = append(specs, map[string]any{"id": id, "name": id, "version": "1", "weight": 1, "operatorOrder": []string{"op"}, "url": ""})
	}
	anchor := func(ultra string) map[string]string {
		return map[string]string{"ultra": ultra, "planning": "anchor-planning", "execution": "anchor-execution"}
	}
	anchors := map[string]map[string]string{}
	for _, id := range fixtureBenchmarks() {
		anchors[id] = anchor("anchor-ultra")
	}
	raw, err := json.Marshal(map[string]any{
		"dataset": map[string]any{"lastUpdated": "2026-01-01", "models": models},
		"benchmarks": map[string]any{
			"specs":                specs,
			"minScoredBenchmarks":  2,
			"tiers":                []string{"ultra", "planning", "execution", "fast", "insufficient"},
			"anchoredTiers":        []string{"ultra", "planning", "execution"},
			"benchmarkTierAnchors": anchors,
			"frontierVendors":      []string{"vendor"},
			"nearestOptionCount":   3,
			"harnessDisplayNames":  map[string]string{"cursor": "Cursor"},
			"blendInputShare":      0.75,
			"blendOutputShare":     0.25,
		},
		"operators":    []any{},
		"priceSources": []any{},
	})
	if err != nil {
		t.Fatalf("marshal fixture: %v", err)
	}
	dataset, err := benchmark.LoadDataset(raw)
	if err != nil {
		t.Fatalf("LoadDataset fixture: %v", err)
	}
	return dataset
}

// fixtureModel builds one roster model with a scored figure on each named benchmark.
func fixtureModel(modelID string, scores map[string]float64) map[string]any {
	var figures []map[string]any
	for _, benchmark := range fixtureBenchmarks() {
		value, ok := scores[benchmark]
		if !ok {
			continue
		}
		figures = append(figures, map[string]any{
			"benchmark": benchmark, "version": "1", "value": value, "operator": "op", "config": "", "source": "",
		})
	}
	return map[string]any{
		"id": modelID, "name": modelID, "vendor": "vendor", "line": "line", "releaseDate": "2026-01-01", "access": "general",
		"harnesses": []string{"cursor"}, "figures": figures, "price": nil, "costPerTask": nil, "note": "",
	}
}

// scoresFor gives a model one raw score per benchmark, named by the tier it should hold on that benchmark; "unranked"
// leaves the benchmark unscored.
func scoresFor(tiers ...string) map[string]float64 {
	scores := map[string]float64{}
	for index, tier := range tiers {
		if tier == "unranked" {
			continue
		}
		scores[fixtureBenchmarks()[index]] = tierScore()[tier]
	}
	return scores
}

// fixtureBenchmarks are the four benchmarks of the fixture roster.
func fixtureBenchmarks() []string {
	return []string{"b1", "b2", "b3", "b4"}
}

// tierScore is a raw score that lands a model in one per-benchmark tier against the fixture anchors (ultra 60, planning
// 55, execution 45): above the ultra anchor, between planning and ultra, between execution and planning, or below execution.
func tierScore() map[string]float64 {
	return map[string]float64{"ultra": 61, "planning": 57, "execution": 46, "fast": 30}
}
