package calculator

import "testing"

// TestSavingsTableSkipsACityWithoutAnFXRate checks that a city whose currency has no
// rate gets no savings row instead of a wrong figure.
func TestSavingsTableSkipsACityWithoutAnFXRate(t *testing.T) {
	dataset := Dataset{Cities: []City{{ID: "x", Name: LocalizedString{En: "X"}, CountryID: "c", Currency: "XYZ"}}}
	table := BuildSavingsTable(dataset, dataset.Cities, RoleMatrix{}, 5000, Household{Adults: 1}, "public", "center", "en")
	if table.Empty || len(table.Rows) != 0 {
		t.Fatalf("a city without an FX rate must have no row: empty=%v rows=%d", table.Empty, len(table.Rows))
	}
}

// TestSavingsRowForAMissingCountryShowsNoCountryData checks the row for a city whose
// country is not in the dataset: no country name and no sub-national marker.
func TestSavingsRowForAMissingCountryShowsNoCountryData(t *testing.T) {
	dataset := Dataset{
		Fx:     FxTable{RatesUSDPerUnit: map[string]float64{"XYZ": 1}},
		Cities: []City{{ID: "x", Name: LocalizedString{En: "X"}, CountryID: "missing", Currency: "XYZ"}},
	}
	table := BuildSavingsTable(dataset, dataset.Cities, RoleMatrix{}, 5000, Household{Adults: 1}, "public", "center", "en")
	if len(table.Rows) != 1 {
		t.Fatalf("rows = %d, want 1", len(table.Rows))
	}
	row := table.Rows[0]
	if row.HasCountry || row.CountryName != "" || row.SubNational {
		t.Fatalf("a city without a country must show no country data: %+v", row)
	}
}
