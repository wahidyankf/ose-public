package calculator

import (
	"errors"
	"testing"
)

// TestDualOrLocalShowsTheLocalAmountAlone checks the missing-rate path and the dual path.
func TestDualOrLocalShowsTheLocalAmountAlone(t *testing.T) {
	missing := dualOrLocal(100, "XYZ", func() (float64, error) { return 0, errors.New("no rate") })
	if missing != FmtCurrency(100, "XYZ") {
		t.Fatalf("missing rate = %q, want the local amount alone", missing)
	}
	dual := dualOrLocal(100, "XYZ", func() (float64, error) { return 40, nil })
	if dual != FmtDualCurrency(100, "XYZ", 40) {
		t.Fatalf("dual = %q", dual)
	}
}

// TestBackHrefWithoutAScopeIsTheBareCostTab checks the bare back link: with no input chosen it is the calculator's cost tab.
func TestBackHrefWithoutAScopeIsTheBareCostTab(t *testing.T) {
	if got := backHref(DefaultState(), NamedScope{}, "en"); got != "/en/tools/cost-of-living-calculator" {
		t.Fatalf("backHref = %q, want /en/tools/cost-of-living-calculator", got)
	}
}

// TestCityDetailWithoutACountryShowsNoCountryData checks a city whose country is missing:
// no country name, badge, or flag, and the USD figures fall back to local amounts.
func TestCityDetailWithoutACountryShowsNoCountryData(t *testing.T) {
	dataset := Dataset{Cities: []City{{ID: "x", Name: LocalizedString{En: "X"}, CountryID: "missing", Currency: "XYZ"}}}
	state := CalculatorState{Household: Household{Adults: 1, SchoolKids: 1}, SchoolType: "public", Area: "center"}
	detail := BuildCityDetail(dataset, &dataset.Cities[0], state, NamedScope{}, "en")
	if detail.HasCountry || detail.CountryName != "" || detail.HealthcareText != "" || detail.SchoolFlag {
		t.Fatalf("a city without a country must show no country data: %+v", detail)
	}
	if detail.Relocation != FmtCurrency(0, "XYZ") || detail.CityName != "X" {
		t.Fatalf("missing rates must show local amounts: %+v", detail)
	}
}
