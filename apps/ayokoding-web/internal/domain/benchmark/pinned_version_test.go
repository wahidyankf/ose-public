package benchmark_test

import (
	"strings"
	"testing"
)

// TestOnlyThePinnedVersionCountsInAPerBenchmarkView proves a figure on a version the spec no longer pins is not the model's
// scored figure: the model is unranked on that benchmark, and only the pinned figure counts (old www ai-benchmark, AYW-055).
func TestOnlyThePinnedVersionCountsInAPerBenchmarkView(t *testing.T) {
	t.Parallel()
	stale := fixtureModel("stale-version", map[string]float64{"b2": 90})
	figures, ok := stale["figures"].([]map[string]any)
	if !ok || len(figures) != 1 {
		t.Fatal("the fixture must hold one figure for the stale model")
	}
	figures[0]["version"] = "0"
	dataset := fixtureDataset(t, stale, fixtureModel("pinned-version", map[string]float64{"b2": 70}))

	staleModel := modelByID(t, dataset, "stale-version")
	if dataset.ScoredFigure(staleModel, "b2") != nil {
		t.Fatal("a figure on another version must not be the scored figure")
	}
	if got := dataset.BenchmarkTier(staleModel, "b2"); got != "unranked" {
		t.Fatalf("stale-version tier on b2 = %q, want unranked", got)
	}
	if got := strings.Join(dataset.ScoredBenchmarks(staleModel), ","); got != "" {
		t.Fatalf("ScoredBenchmarks(stale-version) = %q, want none", got)
	}

	pinned := dataset.ScoredFigure(modelByID(t, dataset, "pinned-version"), "b2")
	if pinned == nil || pinned.Value != 70 || pinned.Version != "1" {
		t.Fatalf("the pinned figure must be the scored figure, got %+v", pinned)
	}
}
