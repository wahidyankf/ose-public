package calculatorpage

// Calculator fragment model for the htmx input endpoint and its full-page
// fallback. The handler decodes the query, builds this fragment, and
// renders the coordinated "calculator-fragment" template: rendered cost,
// savings, and minimum-role results plus the canonical encoded URL.
// Invalid scalars recover through the codec; nested or unexpected fields
// mark invalid-filters; an engaged baseline no place clears is the empty
// state; dataset failure is a generic tool error with no misleading finite
// estimate. Salary and household input stays transient view and URL state.

import (
	"math"
	"net/url"
	"strconv"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

// The household sizes the calculator offers: one or two adults, and up to three children.
const (
	maxAdults = 2
	maxKids   = 3
)

// FragmentData is the rendered calculator result for one input state.
type FragmentData struct {
	// Copy holds the filter labels and option text for the locale.
	Copy map[string]string
	// The last-updated line sits in the shared filter area, as on the old page (D37).
	UpdatedLabel     string
	UpdatedDate      string
	UpdatedEstimates string
	Locale           string
	State            calculator.State
	Encoded          string
	Invalid          bool
	Ready            bool
	Empty            bool
	CostText         string
	CostCurrency     string
	SavingsText      string
	MinRole          string
	MinRoleID        string
	Qualifying       int
	Hidden           int

	// GrossValue and MyGrossValue are the salary fields' values: plain digits, or empty when the salary is unset (P8T-20).
	GrossValue   string
	MyGrossValue string

	// NeedsCity replaces the estimate block with selection guidance when no
	// city is selected yet, so defaults never show blank money values.
	NeedsCity bool
	// The option lists below expose the closed input vocabularies so the
	// form renders visible selects instead of free-text boxes.
	TabOptions        []calculator.Option
	RegionOptions     []calculator.Option
	CountryOptions    []calculator.Option
	CityOptions       []calculator.Option
	AdultOptions      []calculator.Option
	KidOptions        []calculator.Option
	SchoolTypeOptions []calculator.Option
	AreaOptions       []calculator.Option
	BaselineOptions   []calculator.Option
	RoleOptions       []calculator.Option
	CurrencyOptions   []calculator.Option
	GrossCurOptions   []calculator.Option
	// MinRoleCityOptions lists every dataset city for the reference and salary city selects, as the old page does.
	MinRoleCityOptions []calculator.Option
	// RefCityValue and SalaryCityValue are the selected cities, with an unset city resolved to the first city.
	RefCityValue    string
	SalaryCityValue string
	// ShowSalaryCurrency marks a salary city whose currency differs from USD, so the toggle offers both currencies.
	ShowSalaryCurrency    bool
	SalaryCurrencyOptions []calculator.Option
	// ShowForeignerNote marks public schooling with school-age children, which the old page explains.
	ShowForeignerNote bool
	// ShowCost marks the cost-of-living tab, whose table renders below the estimate.
	ShowCost  bool
	CostTable CostTable
	// ShowCityDetail replaces the table with one selected city's detail on the cost tab.
	ShowCityDetail bool
	CityDetail     CityDetailView
	// ShowSavings marks the savings tab, whose table follows the estimate.
	ShowSavings  bool
	SavingsTable SavingsTable
	// ShowMinRole marks the minimum-role tab, whose results follow the inputs.
	ShowMinRole  bool
	MinRoleTable MinRoleTable
	// RegionAdvisory is set when a country change moved the region, so the page says so once.
	RegionAdvisory bool
	// ClearRegionQuery is the encoded state with the geography cleared; the region clear control requests it.
	ClearRegionQuery string
}

// BuildFragment computes the rendered calculator result for one input
// state: the selected city's cost, its savings at the entered gross, and
// the minimum qualifying role over the scoped cities for the engaged
// baseline. Until a baseline engages the bar is unreachable so nothing
// clears; an engaged baseline nothing clears is the empty state.
func BuildFragment(dataset calculator.Dataset, matrix calculator.RoleMatrix, state calculator.State, locale string) FragmentData {
	fragment := formFragment(dataset, matrix, state, locale)
	if city, ok := dataset.CityByID(state.CityID); ok {
		addCityEstimate(&fragment, dataset, state, city)
	}
	cleared := state
	cleared.Region, cleared.CountryID, cleared.CityID = "", "", ""
	fragment.ClearRegionQuery = calculator.EncodeState(cleared)
	scope := calculator.ScopedCities(dataset, state.Region, state.CountryID, state.CityID)
	addTabTables(&fragment, dataset, matrix, state, scope, locale)
	addMinRole(&fragment, dataset, matrix, state, scope, locale)
	return fragment
}

// formFragment fills the form half of a fragment: its copy, encoded state, and every select's options.
func formFragment(dataset calculator.Dataset, matrix calculator.RoleMatrix, state calculator.State, locale string) FragmentData {
	fragment := FragmentData{
		Locale:            locale,
		Copy:              formCopy(locale),
		State:             state,
		Encoded:           calculator.EncodeState(state),
		GrossValue:        calculator.GrossInputValue(state.Gross),
		MyGrossValue:      calculator.GrossInputValue(state.MinRole.MyGrossMonthly),
		NeedsCity:         strings.TrimSpace(state.CityID) == "",
		UpdatedLabel:      calcCopy(locale, keyDataLastUpdated),
		UpdatedDate:       FormatSnapshot(dataset.SnapshotDate, locale),
		UpdatedEstimates:  calcCopy(locale, keyEstimatesOnly),
		TabOptions:        tabOptions(),
		RegionOptions:     localiseOptions(regionOptions(), locale),
		CountryOptions:    dataset.CountryOptions(state.Region, locale),
		CityOptions:       cityOptions(calculator.ScopedCities(dataset, state.Region, state.CountryID, state.CityID), locale),
		AdultOptions:      countOptions(1, maxAdults),
		KidOptions:        countOptions(0, maxKids),
		SchoolTypeOptions: localiseOptions(calculator.ValueOptions([]string{calculator.SchoolTypePublic, calculator.SchoolTypePrivate}), locale),
		AreaOptions:       localiseOptions(calculator.ValueOptions([]string{calculator.AreaCenter, calculator.AreaRural}), locale),
		BaselineOptions:   localiseBaselineOptions(locale),
		RoleOptions:       matrix.RoleOptions(locale),
		CurrencyOptions:   dataset.CurrencyOptions(),
		GrossCurOptions:   calculator.ValueOptions([]string{"local", "usd"}),
	}
	fragment.MinRoleCityOptions = cityOptions(dataset.Cities, locale)
	fragment.RefCityValue = calculator.EffectiveMinRoleCity(state.MinRole.RefCityID, dataset)
	fragment.SalaryCityValue = calculator.EffectiveMinRoleCity(state.MinRole.MySalaryCityID, dataset)
	if salaryCity, ok := dataset.CityByID(fragment.SalaryCityValue); ok && salaryCity.Currency != calculator.CurrencyUSD {
		fragment.ShowSalaryCurrency = true
		fragment.SalaryCurrencyOptions = []calculator.Option{{Value: "local", Label: salaryCity.Currency}, {Value: "usd", Label: calculator.CurrencyUSD}}
	}
	fragment.ShowForeignerNote = state.Household.SchoolKids > 0 && state.SchoolType == calculator.SchoolTypePublic
	return fragment
}

// addCityEstimate states the chosen city's essential costs, and with a gross salary also its savings.
func addCityEstimate(fragment *FragmentData, dataset calculator.Dataset, state calculator.State, city calculator.City) {
	// The country's lookup succeeds here by construction: the loader
	// rejects any city with an unknown country. The explicit scan
	// keeps the lookup guarded for the nil checker without adding an
	// unreachable error branch.
	var country calculator.Country
	for _, candidate := range dataset.Countries {
		if candidate.ID == city.CountryID {
			country = candidate
			break
		}
	}
	essentials := calculator.EssentialsLocal(&city, &country, state.Household, state.SchoolType, state.Area)
	fragment.CostText = calculator.FmtCurrency(essentials, city.Currency)
	fragment.CostCurrency = city.Currency
	if state.Gross <= 0 {
		return
	}
	if row, err := calculator.SavingsRowFor(state.Gross, &city, &country, dataset.Fx, state.Household, state.SchoolType, state.Area); err == nil {
		if _, _, display, err := calculator.ToDisplayCurrencies(dataset.Fx, row.EssentialSavings, city.Currency, state.MinRole.DisplayCurrency); err == nil {
			fragment.SavingsText = calculator.FmtCurrencyTrailing(display, state.MinRole.DisplayCurrency)
		}
	}
}

// addTabTables builds the cost tab's city detail or table, and the savings tab's table, for the tab that is open.
func addTabTables(fragment *FragmentData, dataset calculator.Dataset, matrix calculator.RoleMatrix, state calculator.State, scope []calculator.City, locale string) {
	fragment.ShowCost = state.Tab == calculator.TabCost
	if fragment.ShowCost {
		if city, ok := dataset.CityByID(state.CityID); ok {
			fragment.ShowCityDetail = true
			fragment.CityDetail = BuildCityDetail(dataset, &city, state, calculator.NamedScope{Country: true, Region: true}, locale)
		} else {
			fragment.CostTable = BuildCostTable(dataset, scope, state.Household, state.SchoolType, state.Area, locale)
			linkCostRows(&fragment.CostTable, state, dataset, locale)
		}
	}
	fragment.ShowSavings = state.Tab == calculator.TabSavings
	if fragment.ShowSavings {
		fragment.SavingsTable = BuildSavingsTable(dataset, scope, matrix, state.Gross, state.Household, state.SchoolType, state.Area, locale)
		linkSavingsRows(&fragment.SavingsTable, state, dataset, locale)
		ApplySavingsSort(&fragment.SavingsTable, state.Sort == calculator.SortAscending)
		fragment.SavingsTable.ToggleQuery = calculator.EncodeState(sortToggled(state))
	}
}

// addMinRole counts the city-role entries that clear the engaged baseline, builds the minimum-role table when its
// tab is open, and names the minimum qualifying role once a baseline engages.
func addMinRole(fragment *FragmentData, dataset calculator.Dataset, matrix calculator.RoleMatrix, state calculator.State, scope []calculator.City, locale string) {
	baseline, ready := calculator.ResolveFragmentBaseline(state, dataset, matrix)
	fragment.Ready = ready
	bar := math.Inf(1)
	if ready {
		bar = baseline
	}
	entries := calculator.EnumerateCityRoleEntries(dataset, matrix, state.Household, state.SchoolType, state.Area, scope, bar)
	for _, entry := range entries {
		if entry.Clears {
			fragment.Qualifying++
		} else {
			fragment.Hidden++
		}
	}
	fragment.ShowMinRole = state.Tab == calculator.TabMinRole
	if fragment.ShowMinRole {
		fragment.MinRoleTable = BuildMinRoleTable(state, matrix, dataset.Fx, entries, ready, baseline, locale)
	}
	if !ready {
		return
	}
	minRank := calculator.MinimumQualifyingRank(entries)
	for _, rung := range matrix.Ladder {
		if rung.Rank == minRank {
			fragment.MinRoleID = rung.Role
			fragment.MinRole = rung.Label.En
			if locale == "id" {
				fragment.MinRole = rung.Label.ID
			}
			break
		}
	}
	fragment.Empty = fragment.MinRoleID == ""
}

// DecodeFragment decodes one fragment query into its rendered fragment:
// invalid nested or unexpected fields yield the invalid-filters fragment,
// never a crash and never a misleading finite estimate. A city value that
// was selected but reconciled away (unknown or out of scope) keeps the
// fallback behavior; only a missing city selection requests guidance.
func DecodeFragment(query url.Values, dataset calculator.Dataset, matrix calculator.RoleMatrix, locale string) FragmentData {
	return DecodeFragmentFor(query, dataset, matrix, locale, "")
}

// DecodeFragmentFor decodes one fragment query for the control that sent it. The trigger is the name of the control
// htmx reports as the request's trigger: "country" or "region" for the geography selects, and "" for any other request
// (a full page load, the tab, the salary, or a clear). A country change keeps the country and backfills the region
// from it, clears a city outside that country, and sets RegionAdvisory when the region moved. A region change clears the
// country and city outside the new region, as the earlier TypeScript site does.
func DecodeFragmentFor(query url.Values, dataset calculator.Dataset, matrix calculator.RoleMatrix, locale, trigger string) FragmentData {
	state, validity := calculator.DecodeState(query, dataset)
	if validity != calculator.Valid {
		return FragmentData{
			Locale:           locale,
			State:            state,
			Invalid:          true,
			Copy:             formCopy(locale),
			UpdatedLabel:     calcCopy(locale, keyDataLastUpdated),
			UpdatedDate:      FormatSnapshot(dataset.SnapshotDate, locale),
			UpdatedEstimates: calcCopy(locale, keyEstimatesOnly),
		}
	}
	rawRegion := validRegionOrEmpty(calculator.TrimParam(firstParamValue(query, calculator.ParamRegion)))
	raw := calculator.State{Region: rawRegion, CountryID: calculator.TrimParam(firstParamValue(query, calculator.ParamCountry)), CityID: calculator.TrimParam(firstParamValue(query, calculator.ParamCity))}
	advisory := false
	switch trigger {
	case "country":
		if _, known := dataset.CountryByID(raw.CountryID); known {
			moved := calculator.ApplyCountryChange(raw, raw.CountryID, dataset)
			advisory = moved.Region != rawRegion
			state.Region, state.CountryID, state.CityID = moved.Region, moved.CountryID, moved.CityID
		}
	case "region":
		moved := calculator.ApplyRegionChange(raw, rawRegion, dataset)
		state.Region, state.CountryID, state.CityID = moved.Region, moved.CountryID, moved.CityID
	}
	fragment := BuildFragment(dataset, matrix, state, locale)
	// The city detail's back link keeps only the country and region the query named (old www URL-006). BuildFragment sees
	// the decoded state alone, so the decode layer narrows the link here, where the query is in hand.
	if fragment.ShowCityDetail {
		fragment.CityDetail.BackHref = backHref(state, calculator.QueryNamedScope(query, state), locale)
	}
	fragment.RegionAdvisory = advisory
	if rawCity, ok := calculator.FirstParam(query, calculator.ParamCity); ok && strings.TrimSpace(rawCity) != "" {
		fragment.NeedsCity = false
	}
	return fragment
}

// firstParamValue returns the first value of a query key, or "" when the key is absent.
func firstParamValue(query url.Values, key string) string {
	value, _ := calculator.FirstParam(query, key)
	return value
}

// validRegionOrEmpty keeps a known region and treats any other value as unset.
func validRegionOrEmpty(region string) string {
	if calculator.IsRegion(region) {
		return region
	}
	return ""
}

// sortToggled returns the state with the savings sort direction flipped.
func sortToggled(state calculator.State) calculator.State {
	if state.Sort == calculator.SortAscending {
		state.Sort = calculator.SortDescending
	} else {
		state.Sort = calculator.SortAscending
	}
	return state
}

// localiseBaselineOptions lists the three baseline sources in the old segmented control's order, labelled with the old
// copy.
func localiseBaselineOptions(locale string) []calculator.Option {
	keys := map[string]string{
		calculator.BaselineSavingsTarget: keyOptSavingsTarget,
		calculator.BaselineReferenceRole: keyOptReferenceRole,
		calculator.BaselineMySalary:      keyOptMySalary,
	}
	options := calculator.ValueOptions([]string{calculator.BaselineSavingsTarget, calculator.BaselineReferenceRole, calculator.BaselineMySalary})
	for index := range options {
		options[index].Label = calcCopy(locale, keys[options[index].Value])
	}
	return options
}

// tabOptions lists the calculator tabs in stable order.
func tabOptions() []calculator.Option {
	return calculator.ValueOptions([]string{calculator.TabCost, calculator.TabSavings, calculator.TabMinRole})
}

// regionOptions lists known regions in stable order.
func regionOptions() []calculator.Option {
	return calculator.ValueOptions(calculator.Regions())
}

// countOptions lists an inclusive integer range for household selects.
func countOptions(from, to int) []calculator.Option {
	options := make([]calculator.Option, 0, to-from+1)
	for value := from; value <= to; value++ {
		options = append(options, calculator.Option{Value: strconv.Itoa(value), Label: strconv.Itoa(value)})
	}
	return options
}

// cityOptions lists scoped cities with localized labels. A missing label
// falls back to the raw id so no visible option renders blank.
func cityOptions(cities []calculator.City, locale string) []calculator.Option {
	options := make([]calculator.Option, 0, len(cities))
	for _, city := range cities {
		options = append(options, calculator.Option{Value: city.ID, Label: calculator.OrID(city.ID, calculator.LocalizedName(city.Name, locale))})
	}
	return options
}
