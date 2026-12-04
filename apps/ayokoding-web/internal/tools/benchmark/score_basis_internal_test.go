package benchmark

import (
	"strconv"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/tools/shareddata"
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

func TestBenchmarkNameFallsBackToTheIdWithoutASpec(t *testing.T) {
	dataset := internalDataset(t)
	spec := dataset.Config.Specs[0]
	if got := benchmarkName(dataset, spec.ID); got != spec.Name {
		t.Fatalf("benchmarkName(%q) = %q, want the spec name %q", spec.ID, got, spec.Name)
	}
	if got := benchmarkName(dataset, "no-such-benchmark"); got != "no-such-benchmark" {
		t.Fatalf("benchmarkName of an unknown id = %q, want the id itself", got)
	}
}

func TestTargetSentenceWithoutAPriceOmitsThePrice(t *testing.T) {
	dataset := internalDataset(t)
	frontier := dataset.FrontierModelsInDisplayOrder()
	if len(frontier) == 0 {
		t.Fatal("the shared dataset must hold a frontier model")
	}
	target := frontier[0]
	target.Price = nil
	consensus := dataset.ConsensusOf(&target)
	want := Copy("en", "aiBenchFinderTargetNoPrice", "model", target.Name, "tier", tierLabel("en", consensus.Tier),
		"agreeing", strconv.Itoa(consensus.Agreeing), "considered", strconv.Itoa(consensus.Considered))
	if got := targetSentence(dataset, &target, "en"); got != want {
		t.Fatalf("targetSentence without a price = %q, want %q", got, want)
	}
	if strings.Contains(want, "$") {
		t.Fatalf("the no-price copy must not carry a price: %q", want)
	}
}

func TestTableBeforeOrdersByTierThenAgreeingThenConsideredThenId(t *testing.T) {
	row := func(tier string, agreeing, considered int, id string) tableEntry {
		return tableEntry{tier: tier, scored: ScoredModel{Model: Model{ID: id}, Agreeing: agreeing, Considered: considered}}
	}
	cases := []struct {
		name string
		a, b tableEntry
		want bool
	}{
		{name: "higher tier first", a: row("ultra", 1, 1, "z"), b: row("fast", 9, 9, "a"), want: true},
		{name: "unranked sorts below a rated tier", a: row("unranked", 9, 9, "a"), b: row("fast", 1, 1, "z"), want: false},
		{name: "more agreeing first", a: row("fast", 3, 5, "z"), b: row("fast", 2, 9, "a"), want: true},
		{name: "fewer agreeing last", a: row("fast", 2, 9, "a"), b: row("fast", 3, 5, "z"), want: false},
		{name: "more considered first", a: row("fast", 3, 5, "z"), b: row("fast", 3, 4, "a"), want: true},
		{name: "fewer considered last", a: row("fast", 3, 4, "a"), b: row("fast", 3, 5, "z"), want: false},
		{name: "ties fall to ascending id", a: row("fast", 3, 5, "a"), b: row("fast", 3, 5, "b"), want: true},
		{name: "ties put the larger id last", a: row("fast", 3, 5, "b"), b: row("fast", 3, 5, "a"), want: false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := tableBefore(tc.a, tc.b); got != tc.want {
				t.Fatalf("tableBefore = %v, want %v", got, tc.want)
			}
		})
	}
}

func TestRowBeforeBreaksScoreTiesByModelId(t *testing.T) {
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
	dataset := internalDataset(t)
	tier := dataset.Config.AnchoredTiers[0]
	anchorID := dataset.Models[0].ID

	if anchors := benchmarkAnchors(dataset, "unlisted"); anchors[tier] != nil {
		t.Fatalf("a benchmark with no anchor id must leave the tier empty, got %+v", anchors[tier])
	}

	dataset.Config.BenchmarkTierAnchors["unscored"] = map[string]string{tier: anchorID}
	if anchors := benchmarkAnchors(dataset, "unscored"); anchors[tier] != nil {
		t.Fatalf("an anchor with no figure on the benchmark must leave the tier empty, got %+v", anchors[tier])
	}
}
