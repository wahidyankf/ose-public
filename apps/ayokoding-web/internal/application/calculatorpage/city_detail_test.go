package calculatorpage_test

import (
	"net/url"
	"strconv"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/calculatorpage"
)

// TestCityDetailReplacesTheTableWhenACityIsSelected checks that a selected city shows its
// detail on the cost tab, and that no city keeps the table.
func TestCityDetailReplacesTheTableWhenACityIsSelected(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	city := dataset.Cities[0].ID
	selected := calculatorpage.DecodeFragment(url.Values{"tab": {"cost"}, "city": {city}}, dataset, matrix, "en")
	if !selected.ShowCityDetail || selected.CityDetail.CityName == "" || len(selected.CostTable.Rows) != 0 {
		t.Fatalf("a selected city must replace the table with its detail: %+v", selected.CityDetail)
	}
	none := calculatorpage.DecodeFragment(url.Values{"tab": {"cost"}}, dataset, matrix, "en")
	if none.ShowCityDetail || len(none.CostTable.Rows) == 0 {
		t.Fatalf("no city must keep the table")
	}
}

// TestCityDetailListsTheExpenseLinesAndTotals checks the seven expense lines and the
// subtotal and total lines the detail shows.
func TestCityDetailListsTheExpenseLinesAndTotals(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(url.Values{"tab": {"cost"}, "city": {dataset.Cities[0].ID}}, dataset, matrix, "en")
	detail := fragment.CityDetail
	if len(detail.Lines) != 7 {
		t.Fatalf("expense lines = %d, want 7", len(detail.Lines))
	}
	for _, line := range detail.Lines {
		if line.Label == "" || line.Value == "" || line.Raw == "" {
			t.Fatalf("line %q is missing its label, value, or raw figure: %+v", line.Key, line)
		}
		if _, err := strconv.ParseFloat(line.Raw, 64); err != nil {
			t.Fatalf("line %q raw figure %q is not a number", line.Key, line.Raw)
		}
	}
	if detail.Essentials == "" || detail.EssentialsRaw == "" || detail.Total == "" {
		t.Fatalf("the subtotal and total must be shown: %+v", detail)
	}
	if !strings.Contains(detail.Relocation, "$") || !strings.Contains(detail.Liquidity, "$") {
		t.Fatalf("relocation and liquidity must show their USD value: %q / %q", detail.Relocation, detail.Liquidity)
	}
}

// TestCityDetailBackLinkKeepsTheScopeNotTheCity checks that the back link keeps the region and
// country the user chose and drops the city.
func TestCityDetailBackLinkKeepsTheScopeNotTheCity(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	city := dataset.Cities[0]
	fragment := calculatorpage.DecodeFragment(url.Values{
		"tab": {"cost"}, "city": {city.ID}, "region": {city.Region}, "country": {city.CountryID},
	}, dataset, matrix, "en")
	back := fragment.CityDetail.BackHref
	if strings.Contains(back, "city=") {
		t.Fatalf("the back link must drop the city: %q", back)
	}
	if !strings.Contains(back, "country="+city.CountryID) || !strings.Contains(back, "region=") {
		t.Fatalf("the back link must keep the scope: %q", back)
	}
}

// TestCityDetailShowsTheForeignerSchoolFlag checks the flag for public schooling in a country
// that does not open public schools to foreign residents, and not for private schooling.
func TestCityDetailShowsTheForeignerSchoolFlag(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	limited := ""
	for _, city := range dataset.Cities {
		country, ok := dataset.CountryByID(city.CountryID)
		if ok && country.ForeignerPublicSchool.Access != "open" {
			limited = city.ID
			break
		}
	}
	if limited == "" {
		t.Fatalf("the shared data must include a country that is not open to foreigners")
	}
	public := calculatorpage.DecodeFragment(url.Values{
		"tab": {"cost"}, "city": {limited}, "schooltype": {"public"}, "schoolkids": {"1"},
	}, dataset, matrix, "en")
	if !public.CityDetail.SchoolFlag {
		t.Fatalf("public schooling in a limited country must carry the flag")
	}
	private := calculatorpage.DecodeFragment(url.Values{
		"tab": {"cost"}, "city": {limited}, "schooltype": {"private"}, "schoolkids": {"1"},
	}, dataset, matrix, "en")
	if private.CityDetail.SchoolFlag {
		t.Fatalf("private schooling must not carry the flag")
	}
}

// TestCityDetailLocalisesItsHeadings checks the Indonesian section heading.
func TestCityDetailLocalisesItsHeadings(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	query := url.Values{"tab": {"cost"}, "city": {dataset.Cities[0].ID}}
	en := calculatorpage.DecodeFragment(query, dataset, matrix, "en").CityDetail
	id := calculatorpage.DecodeFragment(query, dataset, matrix, "id").CityDetail
	if en.T["sectionMonthlyExpenses"] == id.T["sectionMonthlyExpenses"] || id.T["sectionMonthlyExpenses"] == "" {
		t.Fatalf("the heading must be localised: %q / %q", en.T["sectionMonthlyExpenses"], id.T["sectionMonthlyExpenses"])
	}
}
