package benchmarkpage

import (
	"strconv"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/shareddata"
)

// internalDataset decodes the shared AI benchmark dataset for the package's own tests.
func internalDataset(t *testing.T) *benchmark.Dataset {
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

func TestBenchmarkNameFallsBackToTheIdWithoutASpec(t *testing.T) {
	t.Parallel()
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
	t.Parallel()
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
	t.Parallel()
	row := func(tier string, agreeing, considered int, id string) tableEntry {
		return tableEntry{tier: tier, scored: benchmark.ScoredModel{Model: benchmark.Model{ID: id}, Agreeing: agreeing, Considered: considered, Tier: ""}}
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
			t.Parallel()
			if got := tableBefore(tc.a, tc.b); got != tc.want {
				t.Fatalf("tableBefore = %v, want %v", got, tc.want)
			}
		})
	}
}
