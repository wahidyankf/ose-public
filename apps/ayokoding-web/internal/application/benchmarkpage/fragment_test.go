package benchmarkpage_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/benchmarkpage"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

func TestFormatIndexAndPercent(t *testing.T) {
	t.Parallel()
	if got := benchmarkpage.FormatIndex(59.73, "en"); got != "59.7" {
		t.Fatalf("index en = %q, want 59.7", got)
	}
	if got := benchmarkpage.FormatIndex(59.73, "id"); got != "59,7" {
		t.Fatalf("index id = %q, want 59,7", got)
	}
	if got := benchmarkpage.FormatIndex(1234.56, "en"); got != "1,234.6" {
		t.Fatalf("grouped en = %q", got)
	}
	if got := benchmarkpage.FormatIndex(1234.56, "id"); got != "1.234,6" {
		t.Fatalf("grouped id = %q", got)
	}
	if got := benchmarkpage.FormatPercent(64.31, "en"); got != "64.3%" {
		t.Fatalf("percent = %q", got)
	}
	if benchmarkpage.NoRating != "—" {
		t.Fatalf("NoRating = %q, want the old em-dash placeholder", benchmarkpage.NoRating)
	}
}

func TestFormatUSDAndRatio(t *testing.T) {
	t.Parallel()
	if got := benchmarkpage.FormatUSD(12.39, "en"); got != "$12.39" {
		t.Fatalf("usd = %q", got)
	}
	if got := benchmarkpage.FormatUSD(0.435, "en"); got != "$0.435" {
		t.Fatalf("sub-cent usd = %q, want the exact third decimal", got)
	}
	if got := benchmarkpage.FormatUSD(10, "en"); got != "$10.00" {
		t.Fatalf("whole usd = %q", got)
	}
	if got := benchmarkpage.FormatRatio(0.05, "en"); got != "0.1" {
		t.Fatalf("ratio = %q", got)
	}
	if got := benchmarkpage.FormatRatio(12.39, "en"); got != "12" {
		t.Fatalf("large ratio = %q", got)
	}
	if got := benchmarkpage.FormatRatio(0.05, "id"); got != "0,1" {
		t.Fatalf("ratio id = %q", got)
	}
}

// checkTierOptions fails unless every tier option carries a label and ultra is among them.
func checkTierOptions(t *testing.T, options []benchmark.Option) {
	t.Helper()
	foundTier := false
	for _, option := range options {
		if option.Value == "ultra" {
			foundTier = true
		}
		if option.Label == "" {
			t.Fatal("tier options must carry labels")
		}
	}
	if !foundTier {
		t.Fatal("tier options must include ultra")
	}
}

// checkTierOrderedRows fails unless every row carries its display text and the rows run from the highest tier down.
func checkTierOrderedRows(t *testing.T, rows []benchmarkpage.FragmentRow) {
	t.Helper()
	previous := benchmark.ConsensusRank("ultra")
	for _, row := range rows {
		if row.ID == "" || row.Name == "" || row.CountText == "" || row.PriceText == "" {
			t.Fatalf("row %+v misses display text", row)
		}
		rank := benchmark.ConsensusRank(row.Tier)
		if rank > previous {
			t.Fatalf("rows leave tier order at %+v", row)
		}
		previous = rank
	}
}

func TestBenchmarkFragmentExposesFilterOptions(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	fragment := benchmarkpage.DecodeFragment(mustParseBenchmarkQuery(t, ""), dataset, "en")
	if fragment.Invalid {
		t.Fatal("default fragment must be valid")
	}
	if len(fragment.HarnessOptions) == 0 {
		t.Fatal("harness options must list the closed roster")
	}
	checkTierOptions(t, fragment.TierOptions)
	if len(fragment.SubOptions) == 0 || len(fragment.SubHarnessOptions) == 0 {
		t.Fatal("substitute options must list the closed rosters")
	}
	for _, option := range fragment.HarnessOptions {
		if option.Value == "" || option.Label == "" {
			t.Fatalf("harness option = %+v, want value and label", option)
		}
	}
	if got := dataset.HarnessLabel("not-a-harness"); got != "not-a-harness" {
		t.Fatalf("unknown harness label = %q, want the raw id", got)
	}
}

func TestBenchmarkFragmentRendersRowsOrEmpty(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	fragment := benchmarkpage.DecodeFragment(mustParseBenchmarkQuery(t, "harness=cursor"), dataset, "en")
	if fragment.Invalid || fragment.Empty {
		t.Fatalf("cursor fragment = %+v, want rows", fragment)
	}
	if fragment.Count != 29 {
		t.Fatalf("cursor count = %d, want the shared filter count 29", fragment.Count)
	}
	if fragment.Encoded != "harness=cursor" {
		t.Fatalf("fragment encoded = %q", fragment.Encoded)
	}
	checkTierOrderedRows(t, fragment.Rows)
	tiers := []string{"", "ultra", "planning", "execution", "fast", "insufficient"}
	harnesses := []string{"", "cursor", "opencode-go", "command-code-pro"}
	for _, harness := range harnesses {
		for _, tier := range tiers {
			state := benchmark.URLState{Harness: harness, Tier: tier}
			built := benchmarkpage.BuildFragment(dataset, state, "en")
			if built.Empty != (built.Count == 0) {
				t.Fatalf("state %+v: empty=%v count=%d", state, built.Empty, built.Count)
			}
		}
	}
}

func TestBenchmarkFragmentInvalidFilters(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	fragment := benchmarkpage.DecodeFragment(mustParseBenchmarkQuery(t, "harness[cursor]=1"), dataset, "en")
	if !fragment.Invalid {
		t.Fatal("nested query must yield the invalid-filters fragment")
	}
	if fragment.Count != 0 || len(fragment.Rows) != 0 {
		t.Fatal("invalid-filters fragment must carry no rows")
	}
}

func TestBenchmarkFragmentEmptyState(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	fragment := benchmarkpage.BuildFragment(dataset, benchmark.URLState{Tier: "no-such-tier"}, "en")
	if !fragment.Empty || fragment.Count != 0 {
		t.Fatalf("impossible tier must be empty, got %+v", fragment)
	}
}
