package benchmark

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/shareddata"
)

// internalDataset decodes the shared AI benchmark dataset for the package's own tests.
func internalDataset(t *testing.T) *Dataset {
	t.Helper()
	raw, err := shareddata.Benchmark()
	if err != nil {
		t.Fatalf("shared benchmark data: %v", err)
	}
	dataset, err := LoadDataset(raw)
	if err != nil {
		t.Fatalf("LoadDataset: %v", err)
	}
	return dataset
}

func TestRowBeforeBreaksScoreTiesByModelId(t *testing.T) {
	t.Parallel()
	high := BenchmarkRow{Model: Model{ID: "beta"}, Score: 80}
	tieA := BenchmarkRow{Model: Model{ID: "alpha"}, Score: 50}
	tieB := BenchmarkRow{Model: Model{ID: "beta"}, Score: 50}
	if !rowBefore(high, tieA) {
		t.Fatal("a higher score must come first")
	}
	if !rowBefore(tieA, tieB) {
		t.Fatal("equal scores must order by ascending model id")
	}
	if rowBefore(tieB, tieA) {
		t.Fatal("equal scores must not order the larger id first")
	}
}

func TestBenchmarkAnchorsLeavesATierOutWhenItsAnchorIsMissingOrUnscored(t *testing.T) {
	t.Parallel()
	dataset := internalDataset(t)
	tier := dataset.Config.AnchoredTiers[0]
	anchorID := dataset.Models[0].ID

	if anchors := BenchmarkAnchors(dataset, "unlisted"); anchors[tier] != nil {
		t.Fatalf("a benchmark with no anchor id must leave the tier empty, got %+v", anchors[tier])
	}

	dataset.Config.BenchmarkTierAnchors["unscored"] = map[string]string{tier: anchorID}
	if anchors := BenchmarkAnchors(dataset, "unscored"); anchors[tier] != nil {
		t.Fatalf("an anchor with no figure on the benchmark must leave the tier empty, got %+v", anchors[tier])
	}
}
