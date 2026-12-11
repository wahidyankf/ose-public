package calculatorpage_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/calculatorpage"
)

// The drill links of a table row keep the shared inputs the reader chose, in the canonical encoding (P8T-24). A country
// link merges as the old country select does: the region follows the country and the city stays only when it is in
// that country. A city link merges as the old city select does: the country and region follow the city.

const drillShared = "adults=2&schoolkids=1&schooltype=private&area=rural"

// TestCostRowCountryLinkKeepsTheSharedInputs checks the country and city links of a cost table row on the cost tab with
// no city chosen: the country link keeps the region and the shared inputs, and the city link adds the city's country.
func TestCostRowCountryLinkKeepsTheSharedInputs(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "region=asean&"+drillShared), dataset, matrix, "en")
	row := costRowFor(t, fragment.CostTable.Rows, "jakarta")
	if want := "/en/tools/cost-of-living-calculator?region=asean&country=id&" + drillShared; row.CountryHref != want {
		t.Fatalf("country link = %q, want %q", row.CountryHref, want)
	}
	if want := "/en/tools/cost-of-living-calculator?region=asean&country=id&city=jakarta&" + drillShared; row.CityHref != want {
		t.Fatalf("city link = %q, want %q", row.CityHref, want)
	}
}

// TestSavingsRowCityLinkKeepsTheSavingsInputs checks the savings tab's city link: it opens the cost tab on that city and
// keeps the household, school type, area, and the gross salary the reader entered.
func TestSavingsRowCityLinkKeepsTheSavingsInputs(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=savings&gross=3000&region=asean&"+drillShared), dataset, matrix, "en")
	for _, row := range fragment.SavingsTable.Rows {
		if row.CityID != "jakarta" {
			continue
		}
		want := "/en/tools/cost-of-living-calculator?region=asean&country=id&city=jakarta&" + drillShared + "&gross=3000"
		if row.CityHref != want {
			t.Fatalf("savings city link = %q, want %q", row.CityHref, want)
		}
		return
	}
	t.Fatal("the savings table has no jakarta row")
}

// TestBackLinkToAllCitiesKeepsTheSharedInputs checks the back link of the city detail: it drops the city and keeps the
// region, the country, and the shared household, school type, and area, so going back loses none of them.
func TestBackLinkToAllCitiesKeepsTheSharedInputs(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "region=asean&country=id&city=jakarta&"+drillShared), dataset, matrix, "en")
	if !fragment.ShowCityDetail {
		t.Fatal("the city detail must show for a chosen city")
	}
	want := "/en/tools/cost-of-living-calculator?region=asean&country=id&" + drillShared
	if fragment.CityDetail.BackHref != want {
		t.Fatalf("back link = %q, want %q", fragment.CityDetail.BackHref, want)
	}
}

// costRowFor returns the cost row of one city id, failing the test when the table has no such row.
func costRowFor(t *testing.T, rows []calculatorpage.CostRow, cityID string) calculatorpage.CostRow {
	t.Helper()
	for _, row := range rows {
		if row.CityID == cityID {
			return row
		}
	}
	t.Fatalf("the cost table has no %s row", cityID)
	return calculatorpage.CostRow{}
}
