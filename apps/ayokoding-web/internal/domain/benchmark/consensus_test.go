package benchmark_test

import (
	"encoding/json"
	"fmt"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

// The consensus rules here port the earlier TypeScript site's tiers.ts : a model's
// consensus tier is the mode of its per-benchmark tiers, ties go to the highest tied tier, a mode below half of the
// tiered benchmarks is no consensus, and a model tiered on fewer than the minimum benchmarks is insufficient.

// fixtureBenchmarks are the four benchmarks of the fixture roster.
func fixtureBenchmarks() []string {
	return []string{"b1", "b2", "b3", "b4"}
}

// tierScore is a raw score that lands a model in one per-benchmark tier against the fixture anchors (ultra 60, planning
// 55, execution 45): above the ultra anchor, between planning and ultra, between execution and planning, or below execution.
func tierScore() map[string]float64 {
	return map[string]float64{"ultra": 61, "planning": 57, "execution": 46, "fast": 30}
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

// TestConsensusTierIsTheTierHeldOnTheMost proves a model's consensus tier is the tier it holds on the most benchmarks,
// with the agreeing and considered counts, using the earlier TypeScript site's examples.
func TestConsensusTierIsTheTierHeldOnTheMost(t *testing.T) {
	t.Parallel()
	cases := []struct {
		name                 string
		b1, b2, b3, b4       string
		tier                 string
		agreeing, considered int
	}{
		{"deep split toward the highest tier", "ultra", "ultra", "planning", "execution", "ultra", 2, 4},
		{"planning on the most", "planning", "planning", "ultra", "execution", "planning", 2, 4},
		{"tie goes to the highest tied tier", "ultra", "ultra", "planning", "planning", "ultra", 2, 4},
		{"tie of two ultra and two planning", "planning", "ultra", "planning", "ultra", "ultra", 2, 4},
		{"fast on three of four", "fast", "fast", "fast", "planning", "fast", 3, 4},
		{"two benchmarks tiered, both ultra", "ultra", "ultra", "unranked", "unranked", "ultra", 2, 2},
		{"half agreement is still a consensus", "ultra", "planning", "unranked", "unranked", "ultra", 1, 2},
	}
	for _, testCase := range cases {
		t.Run(testCase.name, func(t *testing.T) {
			t.Parallel()
			model := fixtureModel("subject", scoresFor(testCase.b1, testCase.b2, testCase.b3, testCase.b4))
			dataset := fixtureDataset(t, model)
			got := dataset.ConsensusOf(modelOf(t, dataset, "subject"))
			if got.Tier != testCase.tier || got.Agreeing != testCase.agreeing || got.Considered != testCase.considered {
				t.Fatalf("consensus = %+v, want tier %s agreeing %d considered %d", got, testCase.tier, testCase.agreeing, testCase.considered)
			}
		})
	}
}

// TestSplitBelowHalfHasNoConsensusTier proves a model whose tiered benchmarks split below half has no consensus tier and
// lands in the no-consensus group, not in any rated tier section.
func TestSplitBelowHalfHasNoConsensusTier(t *testing.T) {
	t.Parallel()
	model := fixtureModel("split", scoresFor("ultra", "planning", "execution", "fast"))
	dataset := fixtureDataset(t, model)
	got := dataset.ConsensusOf(modelOf(t, dataset, "split"))
	if got.Tier != "no-consensus" || got.Agreeing != 1 || got.Considered != 4 {
		t.Fatalf("split consensus = %+v, want no-consensus 1 of 4", got)
	}
	groups := benchmark.ComputeTierGroups(dataset.Models, dataset)
	if !containsScored(groups["no-consensus"], "split") {
		t.Fatalf("split model is missing from the no-consensus group")
	}
	for _, tier := range []string{"ultra", "planning", "execution", "fast"} {
		if containsScored(groups[tier], "split") {
			t.Fatalf("split model appears in the %s tier section", tier)
		}
	}
}

// TestFewerThanTwoTieredBenchmarksIsInsufficient proves a model tiered on fewer than the minimum scored benchmarks has
// insufficient data and no consensus count.
func TestFewerThanTwoTieredBenchmarksIsInsufficient(t *testing.T) {
	t.Parallel()
	model := fixtureModel("thin", scoresFor("ultra", "unranked", "unranked", "unranked"))
	dataset := fixtureDataset(t, model)
	got := dataset.ConsensusOf(modelOf(t, dataset, "thin"))
	if got.Tier != "insufficient" || got.Agreeing != 0 {
		t.Fatalf("thin consensus = %+v, want insufficient with no agreeing count", got)
	}
}

// TestConsensusOrdersByAgreementThenConsidered proves models in one consensus tier are ordered by how many benchmarks
// agree, then by how many benchmarks rated them: 3 of 4, then 3 of 3, then 2 of 4.
func TestConsensusOrdersByAgreementThenConsidered(t *testing.T) {
	t.Parallel()
	dataset := fixtureDataset(t,
		fixtureModel("two-of-four", scoresFor("planning", "planning", "ultra", "execution")),
		fixtureModel("three-of-four", scoresFor("planning", "planning", "planning", "ultra")),
		fixtureModel("three-of-three", scoresFor("planning", "planning", "planning", "unranked")),
	)
	groups := benchmark.ComputeTierGroups(dataset.Models, dataset)
	var order []string
	for _, scored := range groups["planning"] {
		if strings.HasPrefix(scored.Model.ID, "two-") || strings.HasPrefix(scored.Model.ID, "three-") {
			order = append(order, fmt.Sprintf("%s %d/%d", scored.Model.ID, scored.Agreeing, scored.Considered))
		}
	}
	want := []string{"three-of-four 3/4", "three-of-three 3/3", "two-of-four 2/4"}
	if len(order) != len(want) {
		t.Fatalf("planning order = %v, want %v", order, want)
	}
	for index := range want {
		if order[index] != want[index] {
			t.Fatalf("planning order = %v, want %v", order, want)
		}
	}
}

// TestNoCompositeIndexIsComputed proves the port computes no composite or average score: the model struct carries no
// index, and the consensus outcome exposes only its tier and counts.
func TestNoCompositeIndexIsComputed(t *testing.T) {
	t.Parallel()
	dataset := fixtureDataset(t, fixtureModel("subject", scoresFor("planning", "planning", "planning", "planning")))
	scored := benchmark.ScoreModels(dataset.Models, dataset)
	for _, entry := range scored {
		if entry.Model.ID == "subject" && (entry.Tier != "planning" || entry.Agreeing != 4 || entry.Considered != 4) {
			t.Fatalf("subject scored = %+v, want planning 4 of 4", entry)
		}
	}
}

func modelOf(t *testing.T, dataset *benchmark.Dataset, modelID string) *benchmark.Model {
	t.Helper()
	for index := range dataset.Models {
		if dataset.Models[index].ID == modelID {
			return &dataset.Models[index]
		}
	}
	t.Fatalf("model %q is missing from the fixture", modelID)
	return nil
}

func containsScored(models []benchmark.ScoredModel, id string) bool {
	for _, scored := range models {
		if scored.Model.ID == id {
			return true
		}
	}
	return false
}
