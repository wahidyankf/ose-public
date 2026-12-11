package calculatorpage

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

// TestHealthcareHueMatchesTheOldBadgeColours covers every funding model and the
// fallback hue of an unknown model.
func TestHealthcareHueMatchesTheOldBadgeColours(t *testing.T) {
	t.Parallel()
	cases := map[string]string{
		"tax-funded": "sage",
		"mixed":      "honey",
		"oop":        "terracotta",
		"unknown":    "terracotta",
	}
	for model, want := range cases {
		if got := healthcareHue(model); got != want {
			t.Fatalf("healthcareHue(%q) = %q, want %q", model, got, want)
		}
	}
}

// TestHealthcareLabelFallsBackToMandatoryPayroll covers each label and the fallback that
// the old table shows for any model other than out-of-pocket or tax-funded.
func TestHealthcareLabelFallsBackToMandatoryPayroll(t *testing.T) {
	t.Parallel()
	cases := []struct {
		model, locale, want string
	}{
		{"oop", "en", "out-of-pocket"},
		{"tax-funded", "en", "tax-funded"},
		{"mixed", "en", "mandatory payroll insurance"},
		{"unknown", "en", "mandatory payroll insurance"},
		{"oop", "id", "bayar sendiri"},
		{"tax-funded", "id", "didanai pajak"},
	}
	for _, c := range cases {
		if got := healthcareLabel(c.model, c.locale); got != c.want {
			t.Fatalf("healthcareLabel(%q, %q) = %q, want %q", c.model, c.locale, got, c.want)
		}
	}
}

// TestUSDRateIsZeroForAnUnknownCurrency checks the known-currency path and the zero
// fallback for a currency missing from the FX snapshot.
func TestUSDRateIsZeroForAnUnknownCurrency(t *testing.T) {
	t.Parallel()
	fx := calculator.FxTable{RatesUSDPerUnit: map[string]float64{"IDR": 0.00006}}
	if got := usdRate(fx, "IDR"); got != 0.00006 {
		t.Fatalf("usdRate(IDR) = %v", got)
	}
	if got := usdRate(fx, "XYZ"); got != 0 {
		t.Fatalf("usdRate(unknown) = %v, want 0", got)
	}
}

// TestOptionKeyChoosesTheAreaCaption checks the rural caption and the centre default.
func TestOptionKeyChoosesTheAreaCaption(t *testing.T) {
	t.Parallel()
	if optionKey("rural") != "optRural" || optionKey("center") != "optCenter" || optionKey("") != "optCenter" {
		t.Fatalf("optionKey must map rural to optRural and everything else to optCenter")
	}
}

// TestFormatRawUsesTheShortestDecimal checks the data-raw rendering.
func TestFormatRawUsesTheShortestDecimal(t *testing.T) {
	t.Parallel()
	cases := map[float64]string{0: "0", 12: "12", 1234.5: "1234.5"}
	for value, want := range cases {
		if got := formatRaw(value); got != want {
			t.Fatalf("formatRaw(%v) = %q, want %q", value, got, want)
		}
	}
}

// TestCostRowWithoutACountryLeavesTheCountryBlank covers a city whose country is not in
// the dataset: the row keeps the country id and shows no healthcare label or flag.
func TestCostRowWithoutACountryLeavesTheCountryBlank(t *testing.T) {
	t.Parallel()
	dataset := calculator.Dataset{Cities: []calculator.City{{ID: "orphan", Name: calculator.LocalizedString{En: "Orphan", ID: ""}, CountryID: "missing", Currency: "XYZ"}}}
	table := BuildCostTable(dataset, dataset.Cities, calculator.Household{Adults: 1, SchoolKids: 1}, "public", "center", "en")
	if len(table.Rows) != 1 {
		t.Fatalf("rows = %d, want 1", len(table.Rows))
	}
	row := table.Rows[0]
	if row.HasCountry || row.CountryName != "" || row.HealthcareText != "" || row.ForeignerFlag {
		t.Fatalf("a city without a country must not show country data: %+v", row)
	}
	if row.CountryID != "missing" || row.CityName != "Orphan" {
		t.Fatalf("the row keeps the country id and city name: %+v", row)
	}
}

// TestCalcCopyFallsBackToEnglishForAnUnknownLocale checks the English fallback that
// protects every copy key when the requested locale has no entry.
func TestCalcCopyFallsBackToEnglishForAnUnknownLocale(t *testing.T) {
	t.Parallel()
	if got := calcCopy("fr", "calcTitle"); got != calcCopy("en", "calcTitle") || got == "" {
		t.Fatalf("calcCopy(fr) = %q, want the English title", got)
	}
}
