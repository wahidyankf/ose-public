package benchmark_test

import (
	"net/url"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/tools/benchmark"
)

// TestBuildPageCarriesTheMethodologyAndSources checks the static parts of the
// page: the header, four benchmarks in the methodology, and the operator and
// price sources, in both locales.
func TestBuildPageCarriesTheMethodologyAndSources(t *testing.T) {
	dataset := loadDataset(t)
	for _, locale := range []string{"en", "id"} {
		page := benchmark.BuildPage(dataset, url.Values{}, locale)
		if page.Title == "" || page.Subtitle == "" || page.IndependentOnly == "" || page.JumpLabel == "" {
			t.Fatalf("%s: the header copy is missing", locale)
		}
		if page.LastUpdatedISO != dataset.LastUpdated || page.LastUpdated == "" {
			t.Fatalf("%s: the last-updated date is missing", locale)
		}
		if len(page.Method.Benchmarks) != 4 {
			t.Fatalf("%s: methodology lists %d benchmarks, want 4", locale, len(page.Method.Benchmarks))
		}
		for _, benchmarkItem := range page.Method.Benchmarks {
			if benchmarkItem.Name == "" || benchmarkItem.Description == "" || benchmarkItem.OrderNames == "" {
				t.Fatalf("%s: a methodology benchmark misses its copy: %+v", locale, benchmarkItem)
			}
		}
		if page.Method.Roster == "" || page.Method.Price == "" || page.Method.Excluded == "" {
			t.Fatalf("%s: methodology paragraphs are missing", locale)
		}
		if len(page.Sources.Operators) != len(dataset.Operators) || len(page.Sources.Prices) != len(dataset.PriceSources) {
			t.Fatalf("%s: sources do not list every operator and price page", locale)
		}
		if page.Sources.Operators[0].Checked == "" || page.Sources.Citation == "" {
			t.Fatalf("%s: operator sources miss their checked date or citation", locale)
		}
	}
}

// TestBuildPageDecodesTheQueryAsTheFragmentDoes keeps the page and the fragment
// on one codec: an invalid query yields the invalid fragment in both.
func TestBuildPageDecodesTheQueryAsTheFragmentDoes(t *testing.T) {
	dataset := loadDataset(t)
	page := benchmark.BuildPage(dataset, mustParseBenchmarkQuery(t, "harness[cursor]=1"), "en")
	if !page.Fragment.Invalid {
		t.Fatal("an invalid query must yield the invalid fragment")
	}
	valid := benchmark.BuildPage(dataset, mustParseBenchmarkQuery(t, "harness=cursor"), "en")
	if valid.Fragment.Invalid || valid.Fragment.Count == 0 {
		t.Fatal("a valid harness query must render its rows")
	}
}

// TestFragmentSectionsCoverTheRatedTiersAndTheTable checks that a full,
// unfiltered fragment has the four rated tiers, the insufficient disclosure,
// and one table row per shown model.
func TestFragmentSectionsCoverTheRatedTiersAndTheTable(t *testing.T) {
	dataset := loadDataset(t)
	fragment := benchmark.BuildFragment(dataset, benchmark.UrlState{}, "en")
	if len(fragment.Tiers) != 4 {
		t.Fatalf("tier map has %d sections, want 4", len(fragment.Tiers))
	}
	if len(fragment.Table) != fragment.Count {
		t.Fatalf("table has %d rows, want %d", len(fragment.Table), fragment.Count)
	}
	if len(fragment.Insufficient.Items) == 0 {
		t.Fatal("the roster has insufficient models, so the disclosure must list them")
	}
	if fragment.ResultCount == "" || len(fragment.SpecHeads) != len(dataset.Config.Specs) {
		t.Fatal("the count line and the benchmark column headers must be set")
	}
	if fragment.T["aiBenchTableHeading"] == "" {
		t.Fatal("the fragment must carry the page copy")
	}
}

// TestTierFilterKeepsOneSection checks that a tier filter leaves only that tier's section.
func TestTierFilterKeepsOneSection(t *testing.T) {
	dataset := loadDataset(t)
	fragment := benchmark.BuildFragment(dataset, benchmark.UrlState{Tier: "ultra"}, "en")
	if len(fragment.Tiers) != 1 || fragment.Tiers[0].Tier != "ultra" {
		t.Fatalf("tier filter must keep only the ultra section, got %+v", fragment.Tiers)
	}
}

// TestFinderShowsEachSubstituteOutcome walks every frontier target in both
// locales and every substitute harness, and checks the finder renders one of
// its outcomes with its copy, with a price comparison on each candidate.
func TestFinderShowsEachSubstituteOutcome(t *testing.T) {
	dataset := loadDataset(t)
	outcomes := map[string]bool{}
	for _, locale := range []string{"en", "id"} {
		for _, target := range dataset.SubstituteTargetOptions() {
			for _, harness := range dataset.SubstituteHarnessOptions() {
				state := benchmark.UrlState{Sub: target.Value, SubHarness: harness.Value}
				finder := benchmark.BuildFragment(dataset, state, locale).Finder
				if finder.Kind == "" {
					t.Fatalf("a chosen target must yield a finder outcome, target %s", target.Value)
				}
				outcomes[finder.Kind] = true
				if finder.TargetText == "" {
					t.Fatalf("the finder must name its target, target %s", target.Value)
				}
				for _, row := range finder.Rows {
					if row.Compare == "" || row.Tier == "" {
						t.Fatalf("a finder candidate misses its comparison or tier: %+v", row)
					}
				}
				if finder.Kind == benchmark.SubstituteMatches && finder.ListText == "" {
					t.Fatal("matches must name the matching list")
				}
			}
		}
	}
	// The shared roster reaches matches and insufficient; the nearest outcome,
	// which needs a harness with no model at the target's tier, is covered on
	// the synthetic roster in TestFinderNearestWhenNoHarnessModelReachesTheTier.
	for _, kind := range []string{benchmark.SubstituteMatches, benchmark.SubstituteInsufficient} {
		if !outcomes[kind] {
			t.Fatalf("no target produced the %q outcome in the shared roster", kind)
		}
	}
}

// TestFinderNearestWhenNoHarnessModelReachesTheTier checks the nearest outcome
// on the synthetic roster: the target is ultra, and the harness holds only
// execution models, so the finder offers the best-rated options instead.
func TestFinderNearestWhenNoHarnessModelReachesTheTier(t *testing.T) {
	dataset := syntheticDataset(t, map[string]string{"ultra": "anchor-ultra", "planning": "anchor-planning", "execution": "anchor-execution"}, 2)
	finder := benchmark.BuildFragment(dataset, benchmark.UrlState{Sub: "target", SubHarness: "h1"}, "en").Finder
	if finder.Kind != benchmark.SubstituteNearest {
		t.Fatalf("finder kind = %q, want nearest", finder.Kind)
	}
	if len(finder.Rows) != 2 {
		t.Fatalf("nearest rows = %d, want the cap of 2", len(finder.Rows))
	}
	if finder.ListText == "" || finder.TargetText == "" {
		t.Fatal("nearest must name its target and its option list")
	}
}

// TestFinderWithoutTargetShowsOnlyItsHeading checks the finder with no
// target chosen, and with an unknown target id.
func TestFinderWithoutTargetShowsOnlyItsHeading(t *testing.T) {
	dataset := loadDataset(t)
	for _, state := range []benchmark.UrlState{{}, {Sub: "no-such-model"}} {
		finder := benchmark.BuildFragment(dataset, state, "id").Finder
		if finder.Kind != "" || finder.TargetText != "" || len(finder.Rows) != 0 {
			t.Fatalf("no known target must show no outcome, got %+v", finder)
		}
		if finder.Heading == "" || finder.Intro == "" {
			t.Fatal("the finder heading and intro must still render")
		}
	}
}

// TestTableRowsCarryPricesAndScores checks that every table row names its tier,
// and that a row for a model without a price shows dashes.
func TestTableRowsCarryPricesAndScores(t *testing.T) {
	dataset := loadDataset(t)
	fragment := benchmark.BuildFragment(dataset, benchmark.UrlState{}, "en")
	for _, row := range fragment.Table {
		if row.TierLabel == "" || len(row.Scores) != len(dataset.Config.Specs) {
			t.Fatalf("table row misses its tier or scores: %+v", row)
		}
		for _, score := range row.Scores {
			if !score.Dash && (score.Text == "" || score.Operator == "" || score.Href == "") {
				t.Fatalf("a scored cell misses its figure, operator, or link: %+v", score)
			}
		}
	}
	fragmentID := benchmark.BuildFragment(dataset, benchmark.UrlState{}, "id")
	if len(fragmentID.Table) == 0 || fragmentID.Table[0].TierLabel == "" {
		t.Fatal("the Indonesian table must render too")
	}
	if !strings.Contains(fragment.ResultCount, "of") {
		t.Fatalf("result count copy is wrong: %q", fragment.ResultCount)
	}
}
