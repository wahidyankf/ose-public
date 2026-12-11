package calculatorpage

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

// TestSavingsTableSkipsACityWithoutAnFXRate checks that a city whose currency has no
// rate gets no savings row instead of a wrong figure.
func TestSavingsTableSkipsACityWithoutAnFXRate(t *testing.T) {
	t.Parallel()
	dataset := calculator.Dataset{Cities: []calculator.City{{ID: "x", Name: calculator.LocalizedString{En: "X", ID: ""}, CountryID: "c", Currency: "XYZ"}}}
	table := BuildSavingsTable(dataset, dataset.Cities, calculator.RoleMatrix{}, 5000, calculator.Household{Adults: 1}, "public", "center", "en")
	if table.Empty || len(table.Rows) != 0 {
		t.Fatalf("a city without an FX rate must have no row: empty=%v rows=%d", table.Empty, len(table.Rows))
	}
}

// TestSavingsRowForAMissingCountryShowsNoCountryData checks the row for a city whose
// country is not in the dataset: no country name and no sub-national marker.
func TestSavingsRowForAMissingCountryShowsNoCountryData(t *testing.T) {
	t.Parallel()
	dataset := calculator.Dataset{
		Fx:     calculator.FxTable{RatesUSDPerUnit: map[string]float64{"XYZ": 1}},
		Cities: []calculator.City{{ID: "x", Name: calculator.LocalizedString{En: "X", ID: ""}, CountryID: "missing", Currency: "XYZ"}},
	}
	table := BuildSavingsTable(dataset, dataset.Cities, calculator.RoleMatrix{}, 5000, calculator.Household{Adults: 1}, "public", "center", "en")
	if len(table.Rows) != 1 {
		t.Fatalf("rows = %d, want 1", len(table.Rows))
	}
	row := table.Rows[0]
	if row.HasCountry || row.CountryName != "" || row.SubNational {
		t.Fatalf("a city without a country must show no country data: %+v", row)
	}
}
