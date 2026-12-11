package calculatorpage_test

import (
	"net/url"
	"strconv"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/calculatorpage"
)

// TestSavingsTableRendersOnlyOnTheSavingsTab checks that the savings table is part of the
// fragment only on the savings tab.
func TestSavingsTableRendersOnlyOnTheSavingsTab(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	savings := calculatorpage.DecodeFragment(url.Values{"tab": {"savings"}}, dataset, matrix, "en")
	if !savings.ShowSavings {
		t.Fatalf("the savings tab must show the savings table")
	}
	cost := calculatorpage.DecodeFragment(url.Values{"tab": {"cost"}}, dataset, matrix, "en")
	if cost.ShowSavings {
		t.Fatalf("the cost tab must not show the savings table")
	}
}

// TestSavingsTableWaitsForASalary checks the empty state until a gross salary is entered,
// and one row per scoped city after that.
func TestSavingsTableWaitsForASalary(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	empty := calculatorpage.DecodeFragment(url.Values{"tab": {"savings"}}, dataset, matrix, "en")
	if !empty.SavingsTable.Empty || len(empty.SavingsTable.Rows) != 0 {
		t.Fatalf("no salary must show the empty state only: %+v", empty.SavingsTable)
	}
	if empty.SavingsTable.T["savingsEmptyStateMessage"] == "" {
		t.Fatalf("the empty state must carry its copy")
	}

	filled := calculatorpage.DecodeFragment(url.Values{"tab": {"savings"}, "gross": {"5000"}}, dataset, matrix, "en")
	if filled.SavingsTable.Empty {
		t.Fatalf("a salary must fill the table")
	}
	if len(filled.SavingsTable.Rows) != len(dataset.Cities) {
		t.Fatalf("savings rows = %d, want one per city (%d)", len(filled.SavingsTable.Rows), len(dataset.Cities))
	}
}

// TestSavingsTableSortsByEssentialSavingsHighestFirst checks the default order against
// the stored USD figures.
func TestSavingsTableSortsByEssentialSavingsHighestFirst(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(url.Values{"tab": {"savings"}, "gross": {"5000"}}, dataset, matrix, "en")
	rows := fragment.SavingsTable.Rows
	for index := 1; index < len(rows); index++ {
		previous := parseUSD(t, rows[index-1].SavingsRaw)
		current := parseUSD(t, rows[index].SavingsRaw)
		if current > previous {
			t.Fatalf("row %d (%v) is above row %d (%v)", index, current, index-1, previous)
		}
	}
}

// TestSavingsTableMarksNegativeSavings checks that a salary below the essentials bill
// flags the savings as negative, and a large salary does not.
func TestSavingsTableMarksNegativeSavings(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	low := calculatorpage.DecodeFragment(url.Values{"tab": {"savings"}, "gross": {"1"}}, dataset, matrix, "en")
	negative := 0
	for _, row := range low.SavingsTable.Rows {
		if row.SavingsNegative {
			negative++
		}
	}
	if negative == 0 {
		t.Fatalf("a one-dollar salary must leave some city with negative essential savings")
	}

	high := calculatorpage.DecodeFragment(url.Values{"tab": {"savings"}, "gross": {"500000"}}, dataset, matrix, "en")
	for _, row := range high.SavingsTable.Rows {
		if row.SavingsNegative || row.AfterNegative {
			t.Fatalf("a large salary must not flag %q as negative", row.CityID)
		}
	}
}

// TestSavingsTableFlagsSubNationalCities checks that the federal-plus-state marker appears
// for the cities the data marks as sub-national, and only for those.
func TestSavingsTableFlagsSubNationalCities(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(url.Values{"tab": {"savings"}, "gross": {"5000"}}, dataset, matrix, "en")
	flagged := 0
	for _, row := range fragment.SavingsTable.Rows {
		city, _ := dataset.CityByID(row.CityID)
		if row.SubNational != (city.SubNational != nil) {
			t.Fatalf("row %q sub-national flag disagrees with the data", row.CityID)
		}
		if row.SubNational {
			flagged++
		}
	}
	if flagged == 0 {
		t.Fatalf("the shared data must include a sub-national city")
	}
}

// TestSavingsTableLocalisesItsCopy checks the Indonesian empty state and column copy.
func TestSavingsTableLocalisesItsCopy(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	en := calculatorpage.DecodeFragment(url.Values{"tab": {"savings"}}, dataset, matrix, "en")
	id := calculatorpage.DecodeFragment(url.Values{"tab": {"savings"}}, dataset, matrix, "id")
	if en.SavingsTable.T["colNet"] == id.SavingsTable.T["colNet"] {
		t.Fatalf("the net column must be localised: %q", id.SavingsTable.T["colNet"])
	}
	if id.SavingsTable.T["savingsEmptyStateMessage"] == "" {
		t.Fatalf("the Indonesian empty state must not be blank")
	}
}

func parseUSD(t *testing.T, raw string) float64 {
	t.Helper()
	value, err := strconv.ParseFloat(raw, 64)
	if err != nil {
		t.Fatalf("parse %q: %v", raw, err)
	}
	return value
}

// TestAscendingSavingsSortReversesTheRows proves the ascending order lists the savings rows in the reverse of the
// descending order, and records the direction it shows.
func TestAscendingSavingsSortReversesTheRows(t *testing.T) {
	t.Parallel()
	table := calculatorpage.SavingsTable{Rows: []calculatorpage.SavingsRowView{{CityID: "a"}, {CityID: "b"}, {CityID: "c"}}}
	calculatorpage.ApplySavingsSort(&table, true)
	var got []string
	for _, row := range table.Rows {
		got = append(got, row.CityID)
	}
	if !table.Ascending || len(got) != 3 || got[0] != "c" || got[1] != "b" || got[2] != "a" {
		t.Fatalf("ascending rows = %v (ascending %v), want c b a", got, table.Ascending)
	}
}
