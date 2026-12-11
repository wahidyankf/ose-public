package integration_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

// TestScoreBasisOnTheSharedRosterRanksEveryBenchmarkByRawScore runs the per-benchmark view over the shared roster for
// every benchmark. Every model is either in one rated tier or unranked, each tier is ordered by its raw score, and
// each anchor is the configured one with its own raw score.
func TestScoreBasisOnTheSharedRosterRanksEveryBenchmarkByRawScore(t *testing.T) {
	t.Parallel()
	dataset := benchmarkDataset(t)
	for _, spec := range dataset.Config.Specs {
		groups := benchmark.ComputeBenchmarkGroups(dataset.Models, spec.ID, dataset)

		placed := len(groups.Unranked)
		for tier, rows := range groups.Groups {
			placed += len(rows)
			checkRawScoreOrder(t, dataset, spec.ID, tier, rows)
		}
		if placed != len(dataset.Models) {
			t.Fatalf("%s: %d models placed, want all %d", spec.ID, placed, len(dataset.Models))
		}
		if len(groups.Groups["ultra"]) == 0 && len(groups.Groups["planning"]) == 0 {
			t.Fatalf("%s: no model reaches the planning or ultra tier, so the ranking has no top", spec.ID)
		}
		for _, model := range groups.Unranked {
			if dataset.ScoredFigure(&model, spec.ID) != nil {
				t.Fatalf("%s: unranked model %q has a scored figure", spec.ID, model.ID)
			}
		}
		checkBenchmarkAnchors(t, dataset, spec.ID, groups)
	}
}

// checkRawScoreOrder fails unless each row's score is its scored figure on the benchmark and the tier runs highest
// first.
func checkRawScoreOrder(t *testing.T, dataset *benchmark.Dataset, specID, tier string, rows []benchmark.Row) {
	t.Helper()
	for index, row := range rows {
		figure := dataset.ScoredFigure(&row.Model, specID)
		if figure == nil || figure.Value != row.Score {
			t.Fatalf("%s %s row %q: score %v is not its scored figure", specID, tier, row.Model.ID, row.Score)
		}
		if index > 0 && rows[index-1].Score < row.Score {
			t.Fatalf("%s %s: %q (%v) follows %q (%v), so the tier is not highest first",
				specID, tier, row.Model.ID, row.Score, rows[index-1].Model.ID, rows[index-1].Score)
		}
	}
}

// checkBenchmarkAnchors fails unless each anchored tier's anchor is the configured model with its own scored figure.
func checkBenchmarkAnchors(t *testing.T, dataset *benchmark.Dataset, specID string, groups benchmark.Groups) {
	t.Helper()
	for _, tier := range dataset.Config.AnchoredTiers {
		anchor := groups.Anchors[tier]
		want := dataset.Config.BenchmarkTierAnchors[specID][tier]
		if anchor == nil {
			t.Fatalf("%s: anchor for %s is missing, want %q", specID, tier, want)
		}
		if anchor.Model.ID != want {
			t.Fatalf("%s: %s anchor = %q, want %q", specID, tier, anchor.Model.ID, want)
		}
		if figure := dataset.ScoredFigure(&anchor.Model, specID); figure == nil || figure.Value != anchor.Score {
			t.Fatalf("%s: %s anchor %q has score %v, not its scored figure", specID, tier, want, anchor.Score)
		}
	}
}
