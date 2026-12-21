package integration_test

import (
	"encoding/json"
	"net/url"
	"os"
	"path/filepath"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

func benchmarkDataRoot(t *testing.T) string {
	t.Helper()
	root := filepath.Join("..", "..", "..", "..", "libs", "ayokoding-data")
	if _, err := os.Stat(filepath.Join(root, "data", "ai-benchmark.json")); err != nil {
		t.Fatalf("shared data is missing: %v", err)
	}
	return root
}

func benchmarkDataset(t *testing.T) *benchmark.Dataset {
	t.Helper()
	raw, err := os.ReadFile(filepath.Join(benchmarkDataRoot(t), "data", "ai-benchmark.json"))
	if err != nil {
		t.Fatalf("ReadFile: %v", err)
	}
	dataset, err := benchmark.LoadDataset(raw)
	if err != nil {
		t.Fatalf("LoadDataset: %v", err)
	}
	return dataset
}

func benchmarkVectors(t *testing.T, name string) map[string]json.RawMessage {
	t.Helper()
	raw, err := os.ReadFile(filepath.Join(benchmarkDataRoot(t), "test-vectors", name))
	if err != nil {
		t.Fatalf("ReadFile: %v", err)
	}
	var vectors map[string]json.RawMessage
	if err := json.Unmarshal(raw, &vectors); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	return vectors
}

func benchmarkModelByID(t *testing.T, dataset *benchmark.Dataset, modelID string) *benchmark.Model {
	t.Helper()
	for index := range dataset.Models {
		if dataset.Models[index].ID == modelID {
			return &dataset.Models[index]
		}
	}
	t.Fatalf("model %q is missing from the shared dataset", modelID)
	return nil
}

func benchmarkQuery(t *testing.T, encoded string) url.Values {
	t.Helper()
	query, err := url.ParseQuery(encoded)
	if err != nil {
		t.Fatalf("ParseQuery: %v", err)
	}
	return query
}

// requireSpecVersions fails unless the dataset holds each spec at its version.
func requireSpecVersions(t *testing.T, dataset *benchmark.Dataset, specs []benchmark.BenchSpec) {
	t.Helper()
	for _, want := range specs {
		got, ok := dataset.Spec(want.ID)
		if !ok {
			t.Fatalf("spec %q is missing", want.ID)
		}
		if got.Version != want.Version {
			t.Fatalf("spec %q version = %q, want %q", want.ID, got.Version, want.Version)
		}
	}
}

func TestLoadDatasetPreservesOrderDatesAndProvenance(t *testing.T) {
	t.Parallel()
	dataset := benchmarkDataset(t)
	if dataset.LastUpdated != "2026-12-21" {
		t.Fatalf("lastUpdated = %q, want the shared source date", dataset.LastUpdated)
	}
	if len(dataset.Models) != 121 {
		t.Fatalf("models = %d, want the shared roster size", len(dataset.Models))
	}
	if dataset.Models[0].ID != "claude-fable-5-2" {
		t.Fatalf("first model = %q, want source order", dataset.Models[0].ID)
	}
	specs := []benchmark.BenchSpec{
		{ID: "deep-swe", Version: "1.1"},
		{ID: "terminal-bench", Version: "4.1"},
		{ID: "swe-atlas-qna", Version: "QnA-AA"},
		{ID: "frontiercode-aa", Version: "2.0"},
	}
	requireSpecVersions(t, dataset, specs)
	if len(dataset.Operators) == 0 || len(dataset.PriceSources) == 0 {
		t.Fatal("operator and price provenance must travel with the dataset")
	}
	for _, operator := range dataset.Operators {
		if anyEmpty(operator.CheckedOn, operator.ID) {
			t.Fatalf("operator provenance is incomplete: %+v", operator)
		}
	}
}

func TestScoredBenchmarksMatchSharedVectors(t *testing.T) {
	t.Parallel()
	dataset := benchmarkDataset(t)
	var expected map[string][]string
	if err := json.Unmarshal(benchmarkVectors(t, "benchmark.json")["scoredBenchmarks"], &expected); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	for modelID, want := range expected {
		got := dataset.ScoredBenchmarks(benchmarkModelByID(t, dataset, modelID))
		if len(got) != len(want) {
			t.Fatalf("scored(%s) = %v, want %v", modelID, got, want)
		}
		for index := range want {
			if got[index] != want[index] {
				t.Fatalf("scored(%s) = %v, want %v", modelID, got, want)
			}
		}
	}
}

func TestBlendedPriceMatchesSharedVectors(t *testing.T) {
	t.Parallel()
	dataset := benchmarkDataset(t)
	var expected map[string]*float64
	if err := json.Unmarshal(benchmarkVectors(t, "benchmark.json")["blendedPrice"], &expected); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	for modelID, want := range expected {
		got, known := benchmark.BlendedPrice(benchmarkModelByID(t, dataset, modelID).Price, 3, 1)
		if want == nil {
			if known {
				t.Fatalf("blended(%s) = %v, want undefined", modelID, got)
			}
			continue
		}
		if !known || got != *want {
			t.Fatalf("blended(%s) = %v,%v want %v", modelID, got, known, *want)
		}
	}
}

func TestPriceRatioMatchesSharedVectors(t *testing.T) {
	t.Parallel()
	dataset := benchmarkDataset(t)
	var expected []struct {
		Candidate string   `json:"candidate"`
		Reference string   `json:"reference"`
		Value     *float64 `json:"value"`
	}
	if err := json.Unmarshal(benchmarkVectors(t, "benchmark.json")["priceRatio"], &expected); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	if len(expected) != 2 {
		t.Fatalf("priceRatio vectors = %d, want 2", len(expected))
	}
	for _, vector := range expected {
		got, known := benchmark.PriceRatio(
			benchmarkModelByID(t, dataset, vector.Candidate),
			benchmarkModelByID(t, dataset, vector.Reference), 3, 1,
		)
		if vector.Value == nil {
			if known {
				t.Fatalf("ratio(%s/%s) = %v, want undefined", vector.Candidate, vector.Reference, got)
			}
			continue
		}
		if !known || got != *vector.Value {
			t.Fatalf("ratio(%s/%s) = %v,%v want %v", vector.Candidate, vector.Reference, got, known, *vector.Value)
		}
	}
}

func TestFilterCountsMatchSharedVectors(t *testing.T) {
	t.Parallel()
	dataset := benchmarkDataset(t)
	var expected []struct {
		State map[string]string `json:"state"`
		Count int               `json:"count"`
	}
	if err := json.Unmarshal(benchmarkVectors(t, "benchmark.json")["filterCounts"], &expected); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	if len(expected) != 5 {
		t.Fatalf("filter vectors = %d, want 5", len(expected))
	}
	for _, vector := range expected {
		// Tier-filtered counts follow the retired composite tiers, so only the
		// untiered harness states are asserted; the tier rows are checked in
		// the web and glue layers on the consensus order.
		if vector.State["tier"] != "" {
			continue
		}
		state := benchmark.URLState{
			Harness: vector.State["harness"],
			Tier:    vector.State["tier"],
		}
		if got := len(benchmark.FilterModels(dataset.Models, state, dataset)); got != vector.Count {
			t.Fatalf("filter(%v) = %d models, want %d", vector.State, got, vector.Count)
		}
	}
}

func TestInsufficientTargetHasNoSubstitutes(t *testing.T) {
	t.Parallel()
	dataset := benchmarkDataset(t)
	result := benchmark.SubstitutesFor(benchmarkModelByID(t, dataset, "claude-haiku-4-5"), dataset, "command-code-pro")
	if result.Kind != "insufficient" || len(result.Models) != 0 {
		t.Fatalf("insufficient target must yield no substitutes, got %+v", result)
	}
}

func TestDecodeBenchmarkURLVectors(t *testing.T) {
	t.Parallel()
	dataset := benchmarkDataset(t)
	var vectors []struct {
		Query string            `json:"query"`
		State map[string]string `json:"state"`
	}
	if err := json.Unmarshal(benchmarkVectors(t, "url-state.json")["benchmark"], &vectors); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	if len(vectors) != 5 {
		t.Fatalf("benchmark URL vectors = %d, want 5", len(vectors))
	}
	for _, vector := range vectors {
		state, validity := benchmark.DecodeState(benchmarkQuery(t, vector.Query), dataset)
		if validity != benchmark.Valid {
			t.Fatalf("query %q must decode valid", vector.Query)
		}
		want := benchmark.URLState{
			Harness:    vector.State["harness"],
			Tier:       vector.State["tier"],
			Sub:        vector.State["sub"],
			SubHarness: vector.State["subHarness"],
		}
		// The shared vector omits the sub-harness key when the default
		// harness applies; decoding expresses the same unset state.
		if state != want {
			t.Fatalf("query %q = %+v, want %+v", vector.Query, state, want)
		}
	}
}

func TestBenchmarkRosterScopeMatchesVectors(t *testing.T) {
	t.Parallel()
	var expected struct {
		En map[string]string `json:"en"`
		ID map[string]string `json:"id"`
	}
	if err := json.Unmarshal(benchmarkVectors(t, "url-state.json")["benchmarkRosterScope"], &expected); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	dataset := benchmarkDataset(t)
	frontier, catalogs, inHouse := benchmark.RosterScope(dataset, "en")
	if frontier != expected.En["frontier"] || catalogs != expected.En["catalogs"] || inHouse != expected.En["inHouse"] {
		t.Fatalf("en scope = %q/%q/%q, want %v", frontier, catalogs, inHouse, expected.En)
	}
	frontier, catalogs, inHouse = benchmark.RosterScope(dataset, "id")
	if frontier != expected.ID["frontier"] || catalogs != expected.ID["catalogs"] || inHouse != expected.ID["inHouse"] {
		t.Fatalf("id scope = %q/%q/%q, want %v", frontier, catalogs, inHouse, expected.ID)
	}
}
