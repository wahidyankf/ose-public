package calculatorpage_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/calculatorpage"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

func TestFmtCurrencyTrailing(t *testing.T) {
	t.Parallel()
	if got := calculator.FmtCurrencyTrailing(5500, "SGD"); got != "5,500 SGD" {
		t.Fatalf("trailing = %q", got)
	}
	if got := calculator.FmtCurrency(26147, "IDR"); got != "IDR 26,147" {
		t.Fatalf("prefixed = %q", got)
	}
}

func TestCalculatorFragmentCostAndSavings(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "region=asean&country=id&city=jakarta&adults=2&preschool=1&schoolkids=2&schooltype=private&area=rural")
	fragment := calculatorpage.BuildFragment(dataset, matrix, state, "en")
	if fragment.Invalid || fragment.Empty {
		t.Fatalf("cost fragment = %+v", fragment)
	}
	if fragment.CostText != "IDR 48,167,500" || fragment.CostCurrency != "IDR" {
		t.Fatalf("cost = %q %q, want the shared essentials vector", fragment.CostText, fragment.CostCurrency)
	}
	if fragment.SavingsText != "" {
		t.Fatalf("zero gross must show no savings, got %q", fragment.SavingsText)
	}
	if fragment.Ready {
		t.Fatal("blank savings target must not engage the baseline")
	}
	// The savings vector's household at a 3000 gross shows converted savings.
	saving, _ := decodeCalculatorState(t, dataset, "region=asean&country=id&city=jakarta&adults=2&preschool=1&schoolkids=2&schooltype=private&area=rural&tab=savings&gross=3000")
	savingFragment := calculatorpage.BuildFragment(dataset, matrix, saving, "en")
	if savingFragment.SavingsText == "" {
		t.Fatal("entered gross must render a savings figure")
	}
}

func TestCalculatorFragmentExposesInputOptions(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.BuildFragment(dataset, matrix, calculator.DefaultState(), "en")
	checkOptionCounts(t, fragment)
	checkCityOptions(t, fragment.CityOptions)
	localized := calculatorpage.BuildFragment(dataset, matrix, calculator.DefaultState(), "id")
	checkIndonesianOptionLabels(t, localized)
	checkRoleLabelFallbacks(t)
}

// checkOptionCounts fails unless each option list holds its closed vocabulary or the dataset roster.
func checkOptionCounts(t *testing.T, fragment calculatorpage.FragmentData) {
	t.Helper()
	if len(fragment.TabOptions) != 3 || len(fragment.RegionOptions) == 0 {
		t.Fatal("tab and region options must list the closed vocabularies")
	}
	if len(fragment.AdultOptions) != 2 || len(fragment.KidOptions) != 4 {
		t.Fatal("household options must list the closed counts")
	}
	if len(fragment.CountryOptions) == 0 || len(fragment.CityOptions) == 0 {
		t.Fatal("country and city options must list the dataset roster")
	}
	if len(fragment.RoleOptions) == 0 || len(fragment.CurrencyOptions) == 0 {
		t.Fatal("role and currency options must list the closed rosters")
	}
}

// checkCityOptions fails unless every city option has a value and label and singapore is among them.
func checkCityOptions(t *testing.T, options []calculator.Option) {
	t.Helper()
	singapore := false
	for _, option := range options {
		if anyEmpty(option.Value, option.Label) {
			t.Fatalf("city option = %+v, want value and label", option)
		}
		if option.Value == "singapore" {
			singapore = true
		}
	}
	if !singapore {
		t.Fatal("city options must include singapore")
	}
}

// checkIndonesianOptionLabels fails unless the Indonesian fragment names a city and a role in Indonesian.
func checkIndonesianOptionLabels(t *testing.T, localized calculatorpage.FragmentData) {
	t.Helper()
	for _, option := range localized.CityOptions {
		if option.Value == "singapore" && option.Label != "Singapura" {
			t.Fatalf("id city label = %q, want the Indonesian name", option.Label)
		}
	}
	for _, option := range localized.RoleOptions {
		if option.Value == "senior_swe" && option.Label != "Insinyur Perangkat Lunak Senior" {
			t.Fatalf("id role label = %q, want the Indonesian name", option.Label)
		}
	}
}

// checkRoleLabelFallbacks checks role labels fall back to the Indonesian name, then to the raw role.
func checkRoleLabelFallbacks(t *testing.T) {
	t.Helper()
	unlabeled := calculator.RoleMatrix{Ladder: []calculator.LadderRung{
		{Role: "id-only", Rank: 1, Label: calculator.LocalizedString{ID: "Hanya ID", En: ""}},
		{Role: "nameless", Rank: 2, Label: calculator.LocalizedString{En: "", ID: ""}},
	}}
	english := unlabeled.RoleOptions("en")
	if english[0].Label != "Hanya ID" {
		t.Fatalf("missing English label = %q, want the Indonesian fallback", english[0].Label)
	}
	if english[1].Label != "nameless" {
		t.Fatalf("missing labels = %q, want the raw role", english[1].Label)
	}
	if got := unlabeled.RoleOptions("id")[0].Label; got != "Hanya ID" {
		t.Fatalf("id label = %q, want the Indonesian name", got)
	}
}

func TestCalculatorFragmentNeedsCityGuidance(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	if !calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, ""), dataset, matrix, "en").NeedsCity {
		t.Fatal("a missing city selection must request guidance")
	}
	if calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "city=no-such-city"), dataset, matrix, "en").NeedsCity {
		t.Fatal("a reconciled-away city keeps the fallback behavior, not guidance")
	}
	withCity, _ := decodeCalculatorState(t, dataset, "city=singapore")
	if calculatorpage.BuildFragment(dataset, matrix, withCity, "en").NeedsCity {
		t.Fatal("a selected city must not request guidance")
	}
}

func TestCalculatorFragmentBaselineEngagement(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	blank, _ := decodeCalculatorState(t, dataset, "tab=min-role")
	if fragment := calculatorpage.BuildFragment(dataset, matrix, blank, "en"); fragment.Ready || fragment.MinRoleID != "" || fragment.Empty {
		t.Fatalf("blank target disengages, got %+v", fragment)
	}
	zero, _ := decodeCalculatorState(t, dataset, "tab=min-role&target=0")
	zeroFragment := calculatorpage.BuildFragment(dataset, matrix, zero, "en")
	if !zeroFragment.Ready {
		t.Fatal("explicit zero target engages the baseline")
	}
	if zeroFragment.MinRoleID == "" {
		t.Fatal("zero baseline must qualify a minimum role")
	}
	salary, _ := decodeCalculatorState(t, dataset, "tab=min-role&baseline=my_salary&target=0&targetcur=EUR&refcity=singapore&mygross=5000&mysalarycity=jakarta&mygrosscur=usd&displaycur=IDR")
	salaryFragment := calculatorpage.BuildFragment(dataset, matrix, salary, "en")
	if !salaryFragment.Ready {
		t.Fatal("salary baseline must engage")
	}
	reference, _ := decodeCalculatorState(t, dataset, "tab=min-role&baseline=reference_role&refcity=singapore")
	if fragment := calculatorpage.BuildFragment(dataset, matrix, reference, "en"); !fragment.Ready {
		t.Fatal("reference baseline must engage")
	}
	dangling, _ := decodeCalculatorState(t, dataset, "tab=min-role&baseline=my_salary&mygross=5000")
	if fragment := calculatorpage.BuildFragment(dataset, matrix, dangling, "en"); !fragment.Ready {
		t.Fatal("salary baseline without its city resolves to the first city, as the old page does")
	}
	// An infinite target engages with a bar nothing clears.
	infinite, _ := decodeCalculatorState(t, dataset, "tab=min-role&target=Infinity")
	requireEngagedButEmpty(t, calculatorpage.BuildFragment(dataset, matrix, infinite, "en"))
}

// requireEngagedButEmpty fails unless the fragment engages the baseline yet qualifies no minimum role.
func requireEngagedButEmpty(t *testing.T, infiniteFragment calculatorpage.FragmentData) {
	t.Helper()
	if !infiniteFragment.Ready || !infiniteFragment.Empty || infiniteFragment.MinRoleID != "" {
		t.Fatalf("infinite target = %+v, want engaged but empty", infiniteFragment)
	}
}

func TestCalculatorFragmentInvalidFilters(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&salary=5000"), dataset, matrix, "en")
	if !fragment.Invalid {
		t.Fatal("unexpected field must yield the invalid-filters fragment")
	}
	if fragment.CostText != "" || fragment.SavingsText != "" || fragment.MinRoleID != "" {
		t.Fatal("invalid-filters fragment must carry no estimates")
	}
}

// TestCalculatorFragmentSavingsToggleFlipsTheSortDirection proves the savings table's toggle link asks for the
// opposite sort direction to the one the table shows.
func TestCalculatorFragmentSavingsToggleFlipsTheSortDirection(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	ascending, _ := decodeCalculatorState(t, dataset, "tab=savings&gross=5000&sort=asc")
	fragment := calculatorpage.BuildFragment(dataset, matrix, ascending, "en")
	toggled, _ := decodeCalculatorState(t, dataset, fragment.SavingsTable.ToggleQuery)
	if toggled.Sort != "desc" {
		t.Fatalf("toggle from ascending asks for %q, want desc", toggled.Sort)
	}
}

// TestCountryTriggerMovesTheRegionAndSaysSo proves a country change from another region moves the region to the
// country's own region and raises the advisory once.
func TestCountryTriggerMovesTheRegionAndSaysSo(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragmentFor(mustParseCalculatorQuery(t, "region=europe&country=id"), dataset, matrix, "en", "country")
	if !fragment.RegionAdvisory || fragment.State.Region != "asean" {
		t.Fatalf("country change = region %q advisory %v, want asean with the advisory", fragment.State.Region, fragment.RegionAdvisory)
	}
	same := calculatorpage.DecodeFragmentFor(mustParseCalculatorQuery(t, "region=asean&country=id"), dataset, matrix, "en", "country")
	if same.RegionAdvisory {
		t.Fatal("a country already in its region must not raise the advisory")
	}
}

// TestRegionTriggerClearsACountryOutsideTheRegion proves a region change drops a country that is not in the new region.
func TestRegionTriggerClearsACountryOutsideTheRegion(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragmentFor(mustParseCalculatorQuery(t, "region=europe&country=id&city=jakarta"), dataset, matrix, "en", "region")
	if fragment.State.Region != "europe" || fragment.State.CountryID != "" {
		t.Fatalf("region change state = region %q country %q, want europe with no country", fragment.State.Region, fragment.State.CountryID)
	}
}
