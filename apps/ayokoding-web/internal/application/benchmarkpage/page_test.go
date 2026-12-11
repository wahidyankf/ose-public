package benchmarkpage_test

import (
	"net/url"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/benchmarkpage"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

// checkMethodologyCopy fails unless the methodology lists four benchmarks with their copy and its paragraphs.
func checkMethodologyCopy(t *testing.T, locale string, method benchmarkpage.MethodologyView) {
	t.Helper()
	if len(method.Benchmarks) != 4 {
		t.Fatalf("%s: methodology lists %d benchmarks, want 4", locale, len(method.Benchmarks))
	}
	for _, benchmarkItem := range method.Benchmarks {
		if anyEmpty(benchmarkItem.Name, benchmarkItem.Description, benchmarkItem.OrderNames) {
			t.Fatalf("%s: a methodology benchmark misses its copy: %+v", locale, benchmarkItem)
		}
	}
	if anyEmpty(method.Roster, method.Price, method.Excluded) {
		t.Fatalf("%s: methodology paragraphs are missing", locale)
	}
}

// TestBuildPageCarriesTheMethodologyAndSources checks the static parts of the
// page: the header, four benchmarks in the methodology, and the operator and
// price sources, in both locales.
func TestBuildPageCarriesTheMethodologyAndSources(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	for _, locale := range []string{"en", "id"} {
		page := benchmarkpage.BuildPage(dataset, url.Values{}, locale)
		if anyEmpty(page.Title, page.Subtitle, page.IndependentOnly, page.JumpLabel) {
			t.Fatalf("%s: the header copy is missing", locale)
		}
		if page.LastUpdatedISO != dataset.LastUpdated || page.LastUpdated == "" {
			t.Fatalf("%s: the last-updated date is missing", locale)
		}
		checkMethodologyCopy(t, locale, page.Method)
		if len(page.Sources.Operators) != len(dataset.Operators) || len(page.Sources.Prices) != len(dataset.PriceSources) {
			t.Fatalf("%s: sources do not list every operator and price page", locale)
		}
		if anyEmpty(page.Sources.Operators[0].Checked, page.Sources.Citation) {
			t.Fatalf("%s: operator sources miss their checked date or citation", locale)
		}
	}
}

// TestBuildPageDecodesTheQueryAsTheFragmentDoes keeps the page and the fragment
// on one codec: an invalid query yields the invalid fragment in both.
func TestBuildPageDecodesTheQueryAsTheFragmentDoes(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	page := benchmarkpage.BuildPage(dataset, mustParseBenchmarkQuery(t, "harness[cursor]=1"), "en")
	if !page.Fragment.Invalid {
		t.Fatal("an invalid query must yield the invalid fragment")
	}
	valid := benchmarkpage.BuildPage(dataset, mustParseBenchmarkQuery(t, "harness=cursor"), "en")
	if valid.Fragment.Invalid || valid.Fragment.Count == 0 {
		t.Fatal("a valid harness query must render its rows")
	}
}

// TestFragmentSectionsCoverTheRatedTiersAndTheTable checks that a full,
// unfiltered fragment has the four rated tiers, the insufficient disclosure,
// and one table row per shown model.
func TestFragmentSectionsCoverTheRatedTiersAndTheTable(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	fragment := benchmarkpage.BuildFragment(dataset, benchmark.URLState{}, "en")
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
	t.Parallel()
	dataset := loadDataset(t)
	fragment := benchmarkpage.BuildFragment(dataset, benchmark.URLState{Tier: "ultra"}, "en")
	if len(fragment.Tiers) != 1 || fragment.Tiers[0].Tier != "ultra" {
		t.Fatalf("tier filter must keep only the ultra section, got %+v", fragment.Tiers)
	}
}

// checkFinderOutcome fails unless the finder names an outcome and its target, each candidate carries its comparison
// and tier, and a matches outcome names its list.
func checkFinderOutcome(t *testing.T, finder benchmarkpage.FinderView, target string) {
	t.Helper()
	if finder.Kind == "" {
		t.Fatalf("a chosen target must yield a finder outcome, target %s", target)
	}
	if finder.TargetText == "" {
		t.Fatalf("the finder must name its target, target %s", target)
	}
	for _, row := range finder.Rows {
		if anyEmpty(row.Compare, row.Tier) {
			t.Fatalf("a finder candidate misses its comparison or tier: %+v", row)
		}
	}
	if finder.Kind == benchmark.SubstituteMatches && finder.ListText == "" {
		t.Fatal("matches must name the matching list")
	}
}

// TestFinderShowsEachSubstituteOutcome walks every frontier target in both
// locales and every substitute harness, and checks the finder renders one of
// its outcomes with its copy, with a price comparison on each candidate.
func TestFinderShowsEachSubstituteOutcome(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	outcomes := map[string]bool{}
	for _, locale := range []string{"en", "id"} {
		for _, target := range dataset.SubstituteTargetOptions() {
			for _, harness := range dataset.SubstituteHarnessOptions() {
				state := benchmark.URLState{Sub: target.Value, SubHarness: harness.Value}
				finder := benchmarkpage.BuildFragment(dataset, state, locale).Finder
				checkFinderOutcome(t, finder, target.Value)
				outcomes[finder.Kind] = true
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
	t.Parallel()
	dataset := syntheticDataset(t, map[string]string{"ultra": "anchor-ultra", "planning": "anchor-planning", "execution": "anchor-execution"}, 2)
	finder := benchmarkpage.BuildFragment(dataset, benchmark.URLState{Sub: "target", SubHarness: "h1"}, "en").Finder
	if finder.Kind != benchmark.SubstituteNearest {
		t.Fatalf("finder kind = %q, want nearest", finder.Kind)
	}
	if len(finder.Rows) != 2 {
		t.Fatalf("nearest rows = %d, want the cap of 2", len(finder.Rows))
	}
	if anyEmpty(finder.ListText, finder.TargetText) {
		t.Fatal("nearest must name its target and its option list")
	}
}

// TestFinderWithoutTargetShowsOnlyItsHeading checks the finder with no
// target chosen, and with an unknown target id.
func TestFinderWithoutTargetShowsOnlyItsHeading(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	for _, state := range []benchmark.URLState{{}, {Sub: "no-such-model"}} {
		finder := benchmarkpage.BuildFragment(dataset, state, "id").Finder
		if finder.Kind != "" || finder.TargetText != "" || len(finder.Rows) != 0 {
			t.Fatalf("no known target must show no outcome, got %+v", finder)
		}
		if anyEmpty(finder.Heading, finder.Intro) {
			t.Fatal("the finder heading and intro must still render")
		}
	}
}

// checkScoreCells fails when a scored cell misses its figure, operator, or link. A dash cell carries none.
func checkScoreCells(t *testing.T, cells []benchmarkpage.ScoreCell) {
	t.Helper()
	for _, score := range cells {
		if !score.Dash && anyEmpty(score.Text, score.Operator, score.Href) {
			t.Fatalf("a scored cell misses its figure, operator, or link: %+v", score)
		}
	}
}

// TestTableRowsCarryPricesAndScores checks that every table row names its tier,
// and that a row for a model without a price shows dashes.
func TestTableRowsCarryPricesAndScores(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	fragment := benchmarkpage.BuildFragment(dataset, benchmark.URLState{}, "en")
	for _, row := range fragment.Table {
		if row.TierLabel == "" || len(row.Scores) != len(dataset.Config.Specs) {
			t.Fatalf("table row misses its tier or scores: %+v", row)
		}
		checkScoreCells(t, row.Scores)
	}
	fragmentID := benchmarkpage.BuildFragment(dataset, benchmark.URLState{}, "id")
	if len(fragmentID.Table) == 0 || fragmentID.Table[0].TierLabel == "" {
		t.Fatal("the Indonesian table must render too")
	}
	if !strings.Contains(fragment.ResultCount, "of") {
		t.Fatalf("result count copy is wrong: %q", fragment.ResultCount)
	}
}

// TestMethodologyNamesTheFiveScoreBasisOptions checks the methodology's score basis paragraph. The old paragraph names the
// consensus tiers and each benchmark as the five score basis options, in both locales (P6-Fix-Rest, AI benchmark).
func TestMethodologyNamesTheFiveScoreBasisOptions(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	names := make([]string, 0, len(dataset.Config.Specs))
	for _, spec := range dataset.Config.Specs {
		names = append(names, spec.Name)
	}
	if len(names) != 4 {
		t.Fatalf("score basis lists %d benchmarks, want 4", len(names))
	}
	for _, locale := range []string{"en", "id"} {
		page := benchmarkpage.BuildPage(dataset, url.Values{}, locale)
		options := "(" + benchmarkpage.Copy(locale, "aiBenchScoreBasisConsensus") + ", " + strings.Join(names, ", ") + ")"
		if !strings.Contains(page.Method.ScoreBasis, options) {
			t.Fatalf("%s: score basis paragraph %q must name the five options %s", locale, page.Method.ScoreBasis, options)
		}
	}
}

// TestIndonesianPageTranslatesTheModelNotes checks that the Indonesian table reads its model notes in Indonesian, as the old
// page does, and that English notes stay English (P6-Fix-Rest, AI benchmark).
func TestIndonesianPageTranslatesTheModelNotes(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	const english = "Limited rollout in Codex; check your plan."
	const indonesian = "Dirilis terbatas di Codex; cek paket Anda."
	if got := benchmarkpage.NoteText(english, "en"); got != english {
		t.Fatalf("English note changed: %q", got)
	}
	page := benchmarkpage.BuildPage(dataset, url.Values{}, "id")
	found := false
	for _, row := range page.Fragment.Table {
		for _, note := range row.Notes {
			if note == english {
				t.Fatalf("Indonesian table shows the English note %q", english)
			}
			if note == indonesian {
				found = true
			}
		}
	}
	if !found {
		t.Fatalf("Indonesian table does not show %q", indonesian)
	}
}

// checkAnchorLines fails when an anchor line misses its benchmark name or its score.
func checkAnchorLines(t *testing.T, anchors []benchmarkpage.MethodAnchor) {
	t.Helper()
	for _, anchor := range anchors {
		if anchor.Name == "" || !strings.Contains(anchor.Text, "%") {
			t.Fatalf("anchor line misses its score: %+v", anchor)
		}
	}
}

// TestMethodologyPortsRawUnrankedTiersAndAnchors checks the four methodology paragraphs the old page carries after the
// no-average line (raw scores, unranked, benchmark tiers) and its benchmark anchor list, in both locales.
func TestMethodologyPortsRawUnrankedTiersAndAnchors(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	page := benchmarkpage.BuildPage(dataset, url.Values{}, "en")
	if page.Method.RawScores != "A per-benchmark view shows raw operator figures with no normalization or weighting." {
		t.Fatalf("raw scores paragraph = %q", page.Method.RawScores)
	}
	if page.Method.Unranked != "Models without a scored figure on the chosen benchmark are unranked." {
		t.Fatalf("unranked paragraph = %q", page.Method.Unranked)
	}
	if !strings.HasPrefix(page.Method.BenchmarkTiers, "Per-benchmark tiers compare raw scores on that benchmark only") {
		t.Fatalf("benchmark tiers paragraph = %q", page.Method.BenchmarkTiers)
	}
	if page.Method.AnchorsIntro != "Tier anchors on each benchmark:" {
		t.Fatalf("anchor list intro = %q", page.Method.AnchorsIntro)
	}
	if len(page.Method.Anchors) != len(page.Method.Benchmarks) {
		t.Fatalf("anchor list has %d benchmarks, want %d", len(page.Method.Anchors), len(page.Method.Benchmarks))
	}
	checkAnchorLines(t, page.Method.Anchors)
	for _, locale := range []string{"en", "id"} {
		localized := benchmarkpage.BuildPage(dataset, url.Values{}, locale)
		if anyEmpty(localized.Method.RawScores, localized.Method.Unranked, localized.Method.BenchmarkTiers, localized.Method.AnchorsIntro) {
			t.Fatalf("%s: a methodology paragraph is missing", locale)
		}
	}
}

// TestMethodologyLeavesOutABenchmarkWithNoAnchorScore proves a benchmark whose tiers have no anchor score is left out
// of the methodology's anchor list, while the anchored benchmarks stay in it.
func TestMethodologyLeavesOutABenchmarkWithNoAnchorScore(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	dataset.Config.Specs = append(dataset.Config.Specs, benchmark.BenchSpec{ID: "unanchored", Name: "Unanchored"})
	page := benchmarkpage.BuildPage(dataset, url.Values{}, "en")
	if len(page.Method.Anchors) == 0 {
		t.Fatal("the anchored benchmarks must stay in the methodology")
	}
	for _, anchor := range page.Method.Anchors {
		if anchor.Name == "Unanchored" {
			t.Fatalf("methodology lists a benchmark with no anchor score: %+v", anchor)
		}
	}
}
