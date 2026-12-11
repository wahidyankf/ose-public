package benchmarkpage

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

// TestEveryCopyKeyHasBothLocales checks that each key the page reads has an
// English and an Indonesian string, so no raw key leaks into the page.
func TestEveryCopyKeyHasBothLocales(t *testing.T) {
	t.Parallel()
	for _, key := range copyKeys() {
		if pageCopy["en"][key] == "" {
			t.Fatalf("English copy misses %q", key)
		}
		if pageCopy["id"][key] == "" {
			t.Fatalf("Indonesian copy misses %q", key)
		}
	}
	if len(pageCopy["id"]) != len(pageCopy["en"]) {
		t.Fatalf("the locales hold %d and %d keys", len(pageCopy["id"]), len(pageCopy["en"]))
	}
}

// TestCopyFillsPlaceholdersAndFallsBack checks placeholder filling, the
// English fallback for an unknown locale, and an empty result for an unknown key.
func TestCopyFillsPlaceholdersAndFallsBack(t *testing.T) {
	t.Parallel()
	if got := Copy("en", "aiBenchFilterResultCount", "count", "3", "total", "9"); got != "3 of 9 models shown" {
		t.Fatalf("placeholders not filled: %q", got)
	}
	if got := Copy("zz", "aiBenchTitle"); got != "AI Model Benchmark" {
		t.Fatalf("unknown locale must read English, got %q", got)
	}
	if got := Copy("id", "aiBenchTitle"); got != "Tolok Ukur Model AI" {
		t.Fatalf("Indonesian title wrong: %q", got)
	}
	if got := Copy("en", "noSuchKey"); got != "" {
		t.Fatalf("unknown key must be empty, got %q", got)
	}
}

// TestFormatDateInEachLocale checks the long date in English and Indonesian,
// and that an unparseable date is returned as it is.
func TestFormatDateInEachLocale(t *testing.T) {
	t.Parallel()
	if got := FormatDate("2026-11-15", "en"); got != "November 15, 2026" {
		t.Fatalf("English date: %q", got)
	}
	if got := FormatDate("2026-11-15", "id"); got != "15 November 2026" {
		t.Fatalf("Indonesian date: %q", got)
	}
	if got := FormatDate("not-a-date", "en"); got != "not-a-date" {
		t.Fatalf("invalid date must come back unchanged, got %q", got)
	}
}

// TestBarWidthIsTheAgreeingShareOfBenchmarks checks the bar as the agreeing
// benchmarks over all benchmarks, and a zero bar when nothing agrees or the
// benchmark count is empty.
func TestBarWidthIsTheAgreeingShareOfBenchmarks(t *testing.T) {
	t.Parallel()
	if barWidth(0, 4) != "0%" || barWidth(2, 0) != "0%" {
		t.Fatal("no agreeing benchmark or no benchmarks must draw no bar")
	}
	if got := barWidth(3, 4); got != "75.0%" {
		t.Fatalf("bar width %q, want 75.0%%", got)
	}
}

// TestListedRateLabelsEachHarnessRate checks the label for each listed rate,
// and that a vendor rate or no price has no label.
func TestListedRateLabelsEachHarnessRate(t *testing.T) {
	t.Parallel()
	if listedRate(nil, "en") != "" || listedRate(&benchmark.APIPrice{ListedBy: "vendor"}, "en") != "" {
		t.Fatal("a vendor or absent rate has no harness label")
	}
	if got := listedRate(&benchmark.APIPrice{ListedBy: "opencode"}, "en"); got != "OpenCode rate" {
		t.Fatalf("OpenCode label %q", got)
	}
	if got := listedRate(&benchmark.APIPrice{ListedBy: "commandcode"}, "id"); got != "tarif Command Code" {
		t.Fatalf("Command Code label %q", got)
	}
}

// TestNotePriceReadsTheModelPriceNote checks the price note, or empty with no price.
func TestNotePriceReadsTheModelPriceNote(t *testing.T) {
	t.Parallel()
	if notePrice(&benchmark.Model{}) != "" {
		t.Fatal("a model without a price has no price note")
	}
	if got := notePrice(&benchmark.Model{Price: &benchmark.APIPrice{Note: "rate note"}}); got != "rate note" {
		t.Fatalf("price note %q", got)
	}
}

// TestPriceCompareNamesEachOutcome checks the price comparison for an unknown
// price, about the same, cheaper, and pricier.
func TestPriceCompareNamesEachOutcome(t *testing.T) {
	t.Parallel()
	dataset := &benchmark.Dataset{Config: benchmark.Config{BlendInputShare: 0.75, BlendOutputShare: 0.25}}
	target := &benchmark.Model{Price: &benchmark.APIPrice{Input: 4, Output: 4}}
	cases := []struct {
		name      string
		candidate *benchmark.Model
		want      string
		cheaper   bool
	}{
		{"unknown", &benchmark.Model{}, "price not comparable", false},
		{"same", &benchmark.Model{Price: &benchmark.APIPrice{Input: 4, Output: 4}}, "about the same price per token", false},
		{"cheaper", &benchmark.Model{Price: &benchmark.APIPrice{Input: 1, Output: 1}}, "4.0× cheaper per token", true},
		{"pricier", &benchmark.Model{Price: &benchmark.APIPrice{Input: 8, Output: 8}}, "2.0× pricier per token", false},
	}
	for _, tc := range cases {
		got, cheaper := priceCompare(dataset, tc.candidate, target, "en")
		if got != tc.want || cheaper != tc.cheaper {
			t.Fatalf("%s: got (%q, %v), want (%q, %v)", tc.name, got, cheaper, tc.want, tc.cheaper)
		}
	}
}

// TestPriceTextNamesAbsentAndListedPrices checks the price line for a model
// without a price, with a listed rate, and with a plain vendor rate.
func TestPriceTextNamesAbsentAndListedPrices(t *testing.T) {
	t.Parallel()
	if got := priceText(&benchmark.Model{}, "en"); got != "No public API price" {
		t.Fatalf("no-price text %q", got)
	}
	listed := &benchmark.Model{Price: &benchmark.APIPrice{Input: 1, Output: 2, ListedBy: "opencode"}}
	if got := priceText(listed, "en"); got != "$1.00 / $2.00 per 1M tokens (OpenCode rate)" {
		t.Fatalf("listed price text %q", got)
	}
	vendor := &benchmark.Model{Price: &benchmark.APIPrice{Input: 1, Output: 2, ListedBy: "vendor"}}
	if got := priceText(vendor, "en"); got != "$1.00 / $2.00 per 1M tokens" {
		t.Fatalf("vendor price text %q", got)
	}
}

// TestHarnessNamesAndOperatorFallbacks checks the dash for a model with no
// harness, and the id fallback for an unknown operator.
func TestHarnessNamesAndOperatorFallbacks(t *testing.T) {
	t.Parallel()
	dataset := &benchmark.Dataset{}
	if harnessNames(dataset, &benchmark.Model{}) != NoRating {
		t.Fatal("a model with no harness shows the dash")
	}
	if dataset.OperatorName("no-such") != "no-such" || dataset.OperatorShortName("no-such") != "no-such" {
		t.Fatal("an unknown operator falls back to its id")
	}
	dataset.Operators = []benchmark.Operator{{ID: "aa", Name: "Alpha Board", ShortName: "Alpha"}}
	if dataset.OperatorName("aa") != "Alpha Board" || dataset.OperatorShortName("aa") != "Alpha" {
		t.Fatal("a known operator reads its names")
	}
}

// TestTierLabelCoversTheInsufficientBucket checks the insufficient label, which
// the table shows for a model with too few results.
func TestTierLabelCoversTheInsufficientBucket(t *testing.T) {
	t.Parallel()
	if got := tierLabel("en", "insufficient"); got != "Insufficient data" {
		t.Fatalf("insufficient label %q", got)
	}
	if got := tierLabel("id", "ultra"); got != "Ultra" {
		t.Fatalf("ultra label %q", got)
	}
}

// TestJoinArrowJoinsOperatorNames checks the arrow-joined source order.
func TestJoinArrowJoinsOperatorNames(t *testing.T) {
	t.Parallel()
	if got := joinArrow([]string{"A", "B", "C"}); got != "A → B → C" {
		t.Fatalf("joined order %q", got)
	}
}
