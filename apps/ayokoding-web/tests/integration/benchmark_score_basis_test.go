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
			for index, row := range rows {
				figure := dataset.ScoredFigure(&row.Model, spec.ID)
				if figure == nil || figure.Value != row.Score {
					t.Fatalf("%s %s row %q: score %v is not its scored figure", spec.ID, tier, row.Model.ID, row.Score)
				}
				if index > 0 && rows[index-1].Score < row.Score {
					t.Fatalf("%s %s: %q (%v) follows %q (%v), so the tier is not highest first",
						spec.ID, tier, row.Model.ID, row.Score, rows[index-1].Model.ID, rows[index-1].Score)
				}
			}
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
		for _, tier := range dataset.Config.AnchoredTiers {
			anchor := groups.Anchors[tier]
			want := dataset.Config.BenchmarkTierAnchors[spec.ID][tier]
			if anchor == nil {
				t.Fatalf("%s: anchor for %s is missing, want %q", spec.ID, tier, want)
			}
			if anchor.Model.ID != want {
				t.Fatalf("%s: %s anchor = %q, want %q", spec.ID, tier, anchor.Model.ID, want)
			}
			if figure := dataset.ScoredFigure(&anchor.Model, spec.ID); figure == nil || figure.Value != anchor.Score {
				t.Fatalf("%s: %s anchor %q has score %v, not its scored figure", spec.ID, tier, want, anchor.Score)
			}
		}
	}
}
