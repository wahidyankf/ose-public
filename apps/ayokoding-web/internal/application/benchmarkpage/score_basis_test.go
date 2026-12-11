package benchmarkpage_test

// The score basis ports the earlier TypeScript site's per-benchmark view (its tiers module, and
// core/filter.ts): a named benchmark ranks the models by their raw score on it, places each on that benchmark's own
// anchored tier, lists the models without a scored figure as unranked, and makes the tier filter mean that tier.

import (
	"slices"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/benchmarkpage"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

// scoreBasisIDs returns the model ids in order.
func scoreBasisIDs(models []benchmark.Model) []string {
	ids := make([]string, 0, len(models))
	for _, model := range models {
		ids = append(ids, model.ID)
	}
	return ids
}

// containsID reports whether an id is in the list.
func containsID(ids []string, want string) bool {
	return slices.Contains(ids, want)
}

func TestDecodeStateKeepsAKnownScoreBasisAndDropsAnUnknownOne(t *testing.T) {
	t.Parallel()
	dataset := fixtureDataset(t)
	known, _ := benchmark.DecodeState(mustParseBenchmarkQuery(t, "benchmark=b2"), dataset)
	if known.Benchmark != "b2" {
		t.Fatalf("benchmark = %q, want b2", known.Benchmark)
	}
	unknown, validity := benchmark.DecodeState(mustParseBenchmarkQuery(t, "benchmark=nope"), dataset)
	if validity != benchmark.Valid || unknown.Benchmark != "" {
		t.Fatalf("unknown score basis decoded to %q (validity %v), want unset and valid", unknown.Benchmark, validity)
	}
}

func TestEncodeStateWritesTheScoreBasisAfterTheTier(t *testing.T) {
	t.Parallel()
	got := benchmark.EncodeState(benchmark.URLState{Harness: "cursor", Tier: "ultra", Benchmark: "b2"}, "default")
	if got != "harness=cursor&tier=ultra&benchmark=b2" {
		t.Fatalf("EncodeState = %q, want harness, tier, then benchmark", got)
	}
}

func TestTierFilterUnderAScoreBasisUsesThatBenchmarksTier(t *testing.T) {
	t.Parallel()
	dataset := fixtureDataset(t,
		fixtureModel("ultra-b1", scoresFor("ultra")),
		fixtureModel("planning-b1", scoresFor("planning")),
		fixtureModel("unranked-b1", scoresFor("unranked", "ultra")),
	)
	ultra := scoreBasisIDs(benchmark.FilterModels(dataset.Models, benchmark.URLState{Benchmark: "b1", Tier: "ultra"}, dataset))
	if !containsID(ultra, "ultra-b1") || containsID(ultra, "planning-b1") || containsID(ultra, "unranked-b1") {
		t.Fatalf("ultra on b1 = %v, want ultra-b1 and not the planning or unranked model", ultra)
	}
	insufficient := scoreBasisIDs(benchmark.FilterModels(dataset.Models, benchmark.URLState{Benchmark: "b1", Tier: "insufficient"}, dataset))
	if !containsID(insufficient, "unranked-b1") || containsID(insufficient, "ultra-b1") {
		t.Fatalf("insufficient on b1 = %v, want the unranked model (the menu's insufficient option)", insufficient)
	}
}

func TestBenchmarkGroupsRankEachTierByRawScoreAndKeepUnrankedApart(t *testing.T) {
	t.Parallel()
	dataset := fixtureDataset(t,
		fixtureModel("high", map[string]float64{"b1": 80}),
		fixtureModel("low", map[string]float64{"b1": 70}),
		fixtureModel("blank", map[string]float64{"b2": 90}),
	)
	groups := benchmark.ComputeBenchmarkGroups(dataset.Models, "b1", dataset)
	var ultra []string
	for _, row := range groups.Groups["ultra"] {
		ultra = append(ultra, row.Model.ID)
	}
	if len(ultra) < 2 || ultra[0] != "high" || ultra[1] != "low" {
		t.Fatalf("ultra group = %v, want high (80) then low (70) by raw score", ultra)
	}
	if unranked := scoreBasisIDs(groups.Unranked); len(unranked) != 1 || unranked[0] != "blank" {
		t.Fatalf("unranked = %v, want only the model with no b1 figure", unranked)
	}
	if anchor := groups.Anchors["ultra"]; anchor == nil || anchor.Model.ID != "anchor-ultra" || anchor.Score != 60 {
		t.Fatalf("ultra anchor = %+v, want anchor-ultra at 60", anchor)
	}
}

func TestScoreBasisFragmentRanksTiersStatesFloorsAndListsUnranked(t *testing.T) {
	t.Parallel()
	dataset := fixtureDataset(t,
		fixtureModel("high", map[string]float64{"b1": 80}),
		fixtureModel("blank", map[string]float64{"b2": 90}),
	)
	fragment := benchmarkpage.BuildFragment(dataset, benchmark.URLState{Benchmark: "b1"}, "en")

	if len(fragment.BasisOptions) != 1+len(dataset.Config.Specs) || fragment.BasisOptions[0].Label != "Consensus tiers" {
		t.Fatalf("score basis options = %+v, want consensus tiers then the %d benchmarks", fragment.BasisOptions, len(dataset.Config.Specs))
	}
	checkUltraOnB1(t, tierSectionNamed(t, fragment, "ultra"))
	if fast := tierSectionNamed(t, fragment, "fast"); !strings.Contains(fast.Floor, "Scored models below the b1 Execution floor.") {
		t.Fatalf("fast floor = %q, want the below-execution-floor line", fast.Floor)
	}
	if len(fragment.Unranked.Items) != 1 || fragment.Unranked.Items[0].ID != "blank" {
		t.Fatalf("unranked items = %+v, want only the model with no b1 figure", fragment.Unranked.Items)
	}
	if len(fragment.NoConsensus.Items) != 0 || len(fragment.Insufficient.Items) != 0 {
		t.Fatalf("consensus disclosures show in a score basis view: %+v %+v", fragment.NoConsensus, fragment.Insufficient)
	}
	requireUnrankedInTable(t, fragment.Table, "blank")
}

// requireUnrankedInTable fails unless the table labels the model's row Unranked.
func requireUnrankedInTable(t *testing.T, table []benchmarkpage.ModelRowView, modelID string) {
	t.Helper()
	for _, row := range table {
		if row.ID == modelID && row.TierLabel != "Unranked" {
			t.Fatalf("table tier for the unranked model = %q, want Unranked", row.TierLabel)
		}
	}
}

// checkUltraOnB1 fails unless the ultra section states the raw b1 floor with its anchor and lists the high model
// first, with its raw 80 bar and text.
func checkUltraOnB1(t *testing.T, ultra benchmarkpage.TierSection) {
	t.Helper()
	if !strings.Contains(ultra.Floor, "Floor: raw b1 score 60.0%, set by anchor-ultra.") {
		t.Fatalf("ultra floor = %q, want the raw b1 floor and its anchor", ultra.Floor)
	}
	if len(ultra.Rows) < 1 || ultra.Rows[0].ID != "high" || ultra.Rows[0].BarWidth != "80%" || ultra.Rows[0].ScoreText != "80.0%" {
		t.Fatalf("ultra rows = %+v, want high first with its raw 80 bar and text", ultra.Rows)
	}
}

// tierSectionNamed returns the fragment's tier section for a tier, failing the test when it is missing.
func tierSectionNamed(t *testing.T, fragment benchmarkpage.Fragment, tier string) benchmarkpage.TierSection {
	t.Helper()
	for _, section := range fragment.Tiers {
		if section.Tier == tier {
			return section
		}
	}
	t.Fatalf("tier section %q is missing from the fragment", tier)
	return benchmarkpage.TierSection{}
}

// TestScoreBasisTierSectionsHonourTheTierFilter proves a tier filter under a score basis keeps only the chosen tier's
// section, so the filter means that tier on the chosen benchmark.
func TestScoreBasisTierSectionsHonourTheTierFilter(t *testing.T) {
	t.Parallel()
	dataset := fixtureDataset(t,
		fixtureModel("fast-b1", scoresFor("fast")),
		fixtureModel("ultra-b1", scoresFor("ultra")),
	)
	fragment := benchmarkpage.BuildFragment(dataset, benchmark.URLState{Benchmark: "b1", Tier: "fast"}, "en")
	if len(fragment.Tiers) != 1 || fragment.Tiers[0].Tier != "fast" {
		t.Fatalf("tier sections = %+v, want only the fast section", fragment.Tiers)
	}
}
