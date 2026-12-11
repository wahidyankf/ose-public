package calculatorpage_test

import (
	"net/url"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/calculatorpage"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

// TestCostTableRendersOnlyOnTheCostTab checks that the fragment carries one row per
// city on the cost tab and no table on the savings or min-role tabs.
func TestCostTableRendersOnlyOnTheCostTab(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)

	cost := calculatorpage.DecodeFragment(url.Values{"tab": {"cost"}}, dataset, matrix, "en")
	if !cost.ShowCost {
		t.Fatalf("the cost tab must show the cost table")
	}
	if len(cost.CostTable.Rows) != len(dataset.Cities) {
		t.Fatalf("cost rows = %d, want one per city (%d)", len(cost.CostTable.Rows), len(dataset.Cities))
	}

	for _, tab := range []string{"savings", "min-role"} {
		other := calculatorpage.DecodeFragment(url.Values{"tab": {tab}}, dataset, matrix, "en")
		if other.ShowCost || len(other.CostTable.Rows) != 0 {
			t.Fatalf("tab %s must not carry the cost table: show=%v rows=%d", tab, other.ShowCost, len(other.CostTable.Rows))
		}
	}
}

// TestCostTableFollowsTheRegionScope checks that the table lists only the cities the
// region filter keeps, the same cities the scoped dataset offers the other tabs.
func TestCostTableFollowsTheRegionScope(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	region := dataset.Cities[0].Region

	fragment := calculatorpage.DecodeFragment(url.Values{"tab": {"cost"}, "region": {region}}, dataset, matrix, "en")
	want := len(calculator.ScopedCities(dataset, region, "", ""))
	if len(fragment.CostTable.Rows) != want {
		t.Fatalf("region %q rows = %d, want %d", region, len(fragment.CostTable.Rows), want)
	}
	for _, row := range fragment.CostTable.Rows {
		city, ok := dataset.CityByID(row.CityID)
		if !ok || city.Region != region {
			t.Fatalf("row %q is outside region %q", row.CityID, region)
		}
	}
}

// TestCostTableFlagsForeignerPublicSchools checks that the school flag marks only public
// schooling in a country that does not open public schools to foreign residents.
func TestCostTableFlagsForeignerPublicSchools(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)

	public := calculatorpage.DecodeFragment(url.Values{"tab": {"cost"}, "schooltype": {"public"}, "schoolkids": {"1"}}, dataset, matrix, "en")
	flagged := 0
	for _, row := range public.CostTable.Rows {
		if !row.ForeignerFlag {
			continue
		}
		flagged++
		city, _ := dataset.CityByID(row.CityID)
		country, ok := dataset.CountryByID(city.CountryID)
		if !ok || country.ForeignerPublicSchool.Access == "open" {
			t.Fatalf("row %q is flagged but its country opens public schools", row.CityID)
		}
	}
	if flagged == 0 {
		t.Fatalf("expected at least one foreigner public-school flag in the shared data")
	}

	private := calculatorpage.DecodeFragment(url.Values{"tab": {"cost"}, "schooltype": {"private"}, "schoolkids": {"1"}}, dataset, matrix, "en")
	for _, row := range private.CostTable.Rows {
		if row.ForeignerFlag {
			t.Fatalf("private schooling must not carry the public flag, row %q", row.CityID)
		}
	}
}

// TestCostTableLocalisesCaptionsAndHealthcareLabels checks the caption, legend, and
// healthcare labels in both locales, and the rural caption.
func TestCostTableLocalisesCaptionsAndHealthcareLabels(t *testing.T) {
	t.Parallel()
	dataset, _ := loadData(t)
	household := calculator.Household{Adults: 1}

	english := calculatorpage.BuildCostTable(dataset, dataset.Cities, household, "private", "center", "en")
	id := calculatorpage.BuildCostTable(dataset, dataset.Cities, household, "private", "center", "id")
	if english.Caption != "City center" || id.Caption != "Pusat kota" {
		t.Fatalf("center captions = %q / %q", english.Caption, id.Caption)
	}
	if english.OOPLegend == id.OOPLegend || english.OOPLegend == "" {
		t.Fatalf("legend must be localised: %q / %q", english.OOPLegend, id.OOPLegend)
	}
	rural := calculatorpage.BuildCostTable(dataset, dataset.Cities, household, "private", "rural", "en")
	if rural.Caption != "Rural" {
		t.Fatalf("rural caption = %q", rural.Caption)
	}

	labels := map[string]bool{"out-of-pocket": true, "tax-funded": true, "mandatory payroll insurance": true}
	for _, row := range english.Rows {
		if !row.HasCountry {
			continue
		}
		if !labels[row.HealthcareText] {
			t.Fatalf("row %q has unknown healthcare label %q", row.CityID, row.HealthcareText)
		}
		if row.HealthcareHue == "" {
			t.Fatalf("row %q has no healthcare hue", row.CityID)
		}
	}
}

// TestCostTableFormatsEveryFigure checks that each row carries every formatted figure
// and its raw counterpart, which the mobile cards and data attributes read.
func TestCostTableFormatsEveryFigure(t *testing.T) {
	t.Parallel()
	dataset, _ := loadData(t)
	table := calculatorpage.BuildCostTable(dataset, dataset.Cities, calculator.Household{Adults: 1, SchoolKids: 1}, "public", "center", "en")
	if len(table.Rows) == 0 {
		t.Fatalf("the shared data must produce cost rows")
	}
	for _, row := range table.Rows {
		figures := []string{
			row.Total, row.Essentials, row.Housing, row.Food, row.Transport, row.Utilities,
			row.Healthcare, row.Childcare, row.School, row.Lifestyle, row.Relocation, row.Liquidity,
		}
		for _, figure := range figures {
			if figure == "" {
				t.Fatalf("row %q has an empty figure", row.CityID)
			}
		}
		raw := []string{
			row.Raw.Essentials, row.Raw.Housing, row.Raw.Food, row.Raw.Utilities,
			row.Raw.Healthcare, row.Raw.Childcare, row.Raw.School, row.Raw.Lifestyle,
		}
		for _, value := range raw {
			if value == "" {
				t.Fatalf("row %q has an empty raw figure", row.CityID)
			}
		}
	}
}
