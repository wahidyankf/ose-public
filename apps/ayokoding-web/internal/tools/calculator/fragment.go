package calculator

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
	"sort"
	"strconv"
	"strings"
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
	State            CalculatorState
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
	TabOptions        []Option
	RegionOptions     []Option
	CountryOptions    []Option
	CityOptions       []Option
	AdultOptions      []Option
	KidOptions        []Option
	SchoolTypeOptions []Option
	AreaOptions       []Option
	BaselineOptions   []Option
	RoleOptions       []Option
	CurrencyOptions   []Option
	GrossCurOptions   []Option
	// MinRoleCityOptions lists every dataset city for the reference and salary city selects, as the old page does.
	MinRoleCityOptions []Option
	// RefCityValue and SalaryCityValue are the selected cities, with an unset city resolved to the first city.
	RefCityValue    string
	SalaryCityValue string
	// ShowSalaryCurrency marks a salary city whose currency differs from USD, so the toggle offers both currencies.
	ShowSalaryCurrency    bool
	SalaryCurrencyOptions []Option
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

// Option is one closed-vocabulary select choice: the codec value and its
// visible label.
type Option struct {
	Value string
	Label string
}

// ResolveFragmentBaseline engages one baseline source exactly as the old
// tool does: a blank savings target stays disengaged while an explicit
// zero engages; the reference role needs its city; the salary baseline
// needs a positive gross and its city. Errors disengage the baseline.
func ResolveFragmentBaseline(state CalculatorState, dataset Dataset, matrix RoleMatrix) (baselineUSD float64, ready bool) {
	household := state.Household
	minRole := state.MinRole
	switch minRole.BaselineSource {
	case BaselineSavingsTarget:
		if strings.TrimSpace(minRole.TargetRaw) == "" {
			return 0, false
		}
		// Mirrors parseFloat(targetRaw) || 0: unparseable input counts as
		// zero while an infinite target stays engaged with a bar nothing
		// clears.
		amount, ok := tsParseFloat(minRole.TargetRaw)
		if !ok || math.IsNaN(amount) {
			amount = 0
		}
		if amount < 0 {
			return 0, false
		}
		resolved, err := ResolveBaselineUSD(BaselineSavingsTarget, BaselineInput{
			AmountLocal: amount, DisplayCurrency: minRole.DisplayCurrency,
		}, household, state.SchoolType, state.Area, dataset, matrix)
		if err != nil {
			return 0, false
		}
		return resolved, true
	case BaselineReferenceRole:
		refCityID := effectiveMinRoleCity(minRole.RefCityID, dataset)
		if refCityID == "" {
			return 0, false
		}
		resolved, err := ResolveBaselineUSD(BaselineReferenceRole, BaselineInput{
			Role: minRole.RefRole, CityID: refCityID,
		}, household, state.SchoolType, state.Area, dataset, matrix)
		if err != nil {
			return 0, false
		}
		return resolved, true
	case BaselineMySalary:
		salaryCityID := effectiveMinRoleCity(minRole.MySalaryCityID, dataset)
		if minRole.MyGrossMonthly <= 0 || salaryCityID == "" {
			return 0, false
		}
		salaryCity, ok := dataset.CityByID(salaryCityID)
		if !ok {
			return 0, false
		}
		grossUSD := minRole.MyGrossMonthly
		if minRole.MyGrossCurrency != "usd" && salaryCity.Currency != "USD" {
			rate, err := FxToUSD(dataset.Fx, salaryCity.Currency)
			if err != nil {
				return 0, false
			}
			grossUSD = minRole.MyGrossMonthly * rate
		}
		resolved, err := ResolveBaselineUSD(BaselineMySalary, BaselineInput{
			GrossMonthlyUSD: grossUSD, CityID: salaryCityID,
		}, household, state.SchoolType, state.Area, dataset, matrix)
		if err != nil {
			return 0, false
		}
		return resolved, true
	default:
		return 0, false
	}
}

// BuildFragment computes the rendered calculator result for one input
// state: the selected city's cost, its savings at the entered gross, and
// the minimum qualifying role over the scoped cities for the engaged
// baseline. Until a baseline engages the bar is unreachable so nothing
// clears; an engaged baseline nothing clears is the empty state.
func BuildFragment(dataset Dataset, matrix RoleMatrix, state CalculatorState, locale string) FragmentData {
	fragment := FragmentData{
		Locale:            locale,
		Copy:              formCopy(locale),
		State:             state,
		Encoded:           EncodeState(state),
		GrossValue:        grossInputValue(state.Gross),
		MyGrossValue:      grossInputValue(state.MinRole.MyGrossMonthly),
		NeedsCity:         strings.TrimSpace(state.CityID) == "",
		UpdatedLabel:      calcCopy(locale, "dataLastUpdated"),
		UpdatedDate:       FormatSnapshot(dataset.SnapshotDate, locale),
		UpdatedEstimates:  calcCopy(locale, "estimatesOnly"),
		TabOptions:        tabOptions(),
		RegionOptions:     localiseOptions(regionOptions(), locale),
		CountryOptions:    dataset.CountryOptions(state.Region, locale),
		CityOptions:       cityOptions(ScopedCities(dataset, state.Region, state.CountryID, state.CityID), locale),
		AdultOptions:      countOptions(1, 2),
		KidOptions:        countOptions(0, 3),
		SchoolTypeOptions: localiseOptions(valueOptions([]string{"public", "private"}), locale),
		AreaOptions:       localiseOptions(valueOptions([]string{"center", "rural"}), locale),
		BaselineOptions:   localiseBaselineOptions(locale),
		RoleOptions:       matrix.RoleOptions(locale),
		CurrencyOptions:   dataset.CurrencyOptions(),
		GrossCurOptions:   valueOptions([]string{"local", "usd"}),
	}
	fragment.MinRoleCityOptions = cityOptions(dataset.Cities, locale)
	fragment.RefCityValue = effectiveMinRoleCity(state.MinRole.RefCityID, dataset)
	fragment.SalaryCityValue = effectiveMinRoleCity(state.MinRole.MySalaryCityID, dataset)
	if salaryCity, ok := dataset.CityByID(fragment.SalaryCityValue); ok && salaryCity.Currency != "USD" {
		fragment.ShowSalaryCurrency = true
		fragment.SalaryCurrencyOptions = []Option{{Value: "local", Label: salaryCity.Currency}, {Value: "usd", Label: "USD"}}
	}
	fragment.ShowForeignerNote = state.Household.SchoolKids > 0 && state.SchoolType == "public"
	if city, ok := dataset.CityByID(state.CityID); ok {
		// The country's lookup succeeds here by construction: the loader
		// rejects any city with an unknown country. The explicit scan
		// keeps the lookup guarded for the nil checker without adding an
		// unreachable error branch.
		var country Country
		for _, candidate := range dataset.Countries {
			if candidate.ID == city.CountryID {
				country = candidate
				break
			}
		}
		essentials := EssentialsLocal(&city, &country, state.Household, state.SchoolType, state.Area)
		fragment.CostText = FmtCurrency(essentials, city.Currency)
		fragment.CostCurrency = city.Currency
		if state.Gross > 0 {
			if row, err := SavingsRowFor(state.Gross, &city, &country, dataset.Fx, state.Household, state.SchoolType, state.Area); err == nil {
				if _, local, display, err := ToDisplayCurrencies(dataset.Fx, row.EssentialSavings, city.Currency, state.MinRole.DisplayCurrency); err == nil {
					_ = local
					fragment.SavingsText = FmtCurrencyTrailing(display, state.MinRole.DisplayCurrency)
				}
			}
		}
	}
	cleared := state
	cleared.Region, cleared.CountryID, cleared.CityID = "", "", ""
	fragment.ClearRegionQuery = EncodeState(cleared)
	scope := ScopedCities(dataset, state.Region, state.CountryID, state.CityID)
	fragment.ShowCost = state.Tab == "cost"
	if fragment.ShowCost {
		if city, ok := dataset.CityByID(state.CityID); ok {
			fragment.ShowCityDetail = true
			fragment.CityDetail = BuildCityDetail(dataset, &city, state, NamedScope{Country: true, Region: true}, locale)
		} else {
			fragment.CostTable = BuildCostTable(dataset, scope, state.Household, state.SchoolType, state.Area, locale)
			linkCostRows(&fragment.CostTable, state, dataset, locale)
		}
	}
	fragment.ShowSavings = state.Tab == "savings"
	if fragment.ShowSavings {
		fragment.SavingsTable = BuildSavingsTable(dataset, scope, matrix, state.Gross, state.Household, state.SchoolType, state.Area, locale)
		linkSavingsRows(&fragment.SavingsTable, state, dataset, locale)
		ApplySavingsSort(&fragment.SavingsTable, state.Sort == "asc")
		fragment.SavingsTable.ToggleQuery = EncodeState(sortToggled(state))
	}
	baseline, ready := ResolveFragmentBaseline(state, dataset, matrix)
	fragment.Ready = ready
	bar := math.Inf(1)
	if ready {
		bar = baseline
	}
	entries := EnumerateCityRoleEntries(dataset, matrix, state.Household, state.SchoolType, state.Area, scope, bar)
	for _, entry := range entries {
		if entry.Clears {
			fragment.Qualifying++
		} else {
			fragment.Hidden++
		}
	}
	fragment.ShowMinRole = state.Tab == "min-role"
	if fragment.ShowMinRole {
		fragment.MinRoleTable = BuildMinRoleTable(state, matrix, dataset.Fx, entries, ready, baseline, locale)
	}
	if ready {
		minRank := MinimumQualifyingRank(entries)
		for _, rung := range matrix.Ladder {
			if rung.Rank == minRank {
				fragment.MinRoleID = rung.Role
				if locale == "id" {
					fragment.MinRole = rung.Label.ID
				} else {
					fragment.MinRole = rung.Label.En
				}
				break
			}
		}
		fragment.Empty = fragment.MinRoleID == ""
	}
	return fragment
}

// DecodeFragment decodes one fragment query into its rendered fragment:
// invalid nested or unexpected fields yield the invalid-filters fragment,
// never a crash and never a misleading finite estimate. A city value that
// was selected but reconciled away (unknown or out of scope) keeps the
// fallback behavior; only a missing city selection requests guidance.
func DecodeFragment(query url.Values, dataset Dataset, matrix RoleMatrix, locale string) FragmentData {
	return DecodeFragmentFor(query, dataset, matrix, locale, "")
}

// DecodeFragmentFor decodes one fragment query for the control that sent it. The trigger is the name of the control
// htmx reports as the request's trigger: "country" or "region" for the geography selects, and "" for any other request
// (a full page load, the tab, the salary, or a clear). A country change keeps the country and backfills the region
// from it, clears a city outside that country, and sets RegionAdvisory when the region moved. A region change clears the
// country and city outside the new region, as the earlier TypeScript site does.
func DecodeFragmentFor(query url.Values, dataset Dataset, matrix RoleMatrix, locale, trigger string) FragmentData {
	state, validity := DecodeState(query, dataset)
	if validity != Valid {
		return FragmentData{
			Locale:           locale,
			State:            state,
			Invalid:          true,
			Copy:             formCopy(locale),
			UpdatedLabel:     calcCopy(locale, "dataLastUpdated"),
			UpdatedDate:      FormatSnapshot(dataset.SnapshotDate, locale),
			UpdatedEstimates: calcCopy(locale, "estimatesOnly"),
		}
	}
	rawRegion := validRegionOrEmpty(trimParam(firstParamValue(query, ParamRegion)))
	raw := CalculatorState{Region: rawRegion, CountryID: trimParam(firstParamValue(query, ParamCountry)), CityID: trimParam(firstParamValue(query, ParamCity))}
	advisory := false
	switch trigger {
	case "country":
		if _, known := dataset.CountryByID(raw.CountryID); known {
			moved := ApplyCountryChange(raw, raw.CountryID, dataset)
			advisory = moved.Region != rawRegion
			state.Region, state.CountryID, state.CityID = moved.Region, moved.CountryID, moved.CityID
		}
	case "region":
		moved := ApplyRegionChange(raw, rawRegion, dataset)
		state.Region, state.CountryID, state.CityID = moved.Region, moved.CountryID, moved.CityID
	}
	fragment := BuildFragment(dataset, matrix, state, locale)
	// The city detail's back link keeps only the country and region the query named (old www URL-006). BuildFragment sees
	// the decoded state alone, so the decode layer narrows the link here, where the query is in hand.
	if fragment.ShowCityDetail {
		fragment.CityDetail.BackHref = backHref(state, QueryNamedScope(query, state), locale)
	}
	fragment.RegionAdvisory = advisory
	if rawCity, ok := firstParam(query, ParamCity); ok && strings.TrimSpace(rawCity) != "" {
		fragment.NeedsCity = false
	}
	return fragment
}

// firstParamValue returns the first value of a query key, or "" when the key is absent.
func firstParamValue(query url.Values, key string) string {
	value, _ := firstParam(query, key)
	return value
}

// validRegionOrEmpty keeps a known region and treats any other value as unset.
func validRegionOrEmpty(region string) string {
	if validRegions[region] {
		return region
	}
	return ""
}

// sortToggled returns the state with the savings sort direction flipped.
func sortToggled(state CalculatorState) CalculatorState {
	if state.Sort == "asc" {
		state.Sort = "desc"
	} else {
		state.Sort = "asc"
	}
	return state
}

// effectiveMinRoleCity resolves an unset reference or salary city to the first dataset city, as the old page's
// minimum-role tab does; a city that is set stays as chosen.
func effectiveMinRoleCity(cityID string, dataset Dataset) string {
	if strings.TrimSpace(cityID) != "" {
		return cityID
	}
	if len(dataset.Cities) == 0 {
		return ""
	}
	return dataset.Cities[0].ID
}

// localiseBaselineOptions lists the three baseline sources in the old segmented control's order, labelled with the old
// copy.
func localiseBaselineOptions(locale string) []Option {
	keys := map[string]string{
		BaselineSavingsTarget: "optSavingsTarget",
		BaselineReferenceRole: "optReferenceRole",
		BaselineMySalary:      "optMySalary",
	}
	options := valueOptions([]string{BaselineSavingsTarget, BaselineReferenceRole, BaselineMySalary})
	for index := range options {
		options[index].Label = calcCopy(locale, keys[options[index].Value])
	}
	return options
}

// tabOptions lists the calculator tabs in stable order.
func tabOptions() []Option {
	return valueOptions([]string{"cost", "savings", "min-role"})
}

// regionOptions lists known regions in stable order.
func regionOptions() []Option {
	regions := make([]string, 0, len(validRegions))
	for region := range validRegions {
		regions = append(regions, region)
	}
	sort.Strings(regions)
	return valueOptions(regions)
}

// countOptions lists an inclusive integer range for household selects.
func countOptions(from, to int) []Option {
	options := make([]Option, 0, to-from+1)
	for value := from; value <= to; value++ {
		options = append(options, Option{Value: strconv.Itoa(value), Label: strconv.Itoa(value)})
	}
	return options
}

// valueOptions lifts raw codec values into self-labeled options.
func valueOptions(values []string) []Option {
	options := make([]Option, 0, len(values))
	for _, value := range values {
		options = append(options, Option{Value: value, Label: value})
	}
	return options
}

// localizedName resolves the visible dataset name for the locale,
// falling back across languages before the raw id.
func localizedName(name LocalizedString, locale string) string {
	if locale == "id" && name.ID != "" {
		return name.ID
	}
	if name.En != "" {
		return name.En
	}
	return name.ID
}

// CountryOptions lists countries with a city in the region scope, or every
// country when no region is selected, with localized labels. A missing
// label falls back to the raw id so no visible option renders blank.
func (d Dataset) CountryOptions(region, locale string) []Option {
	inScope := make(map[string]bool, len(d.Countries))
	if region == "" {
		for _, country := range d.Countries {
			inScope[country.ID] = true
		}
	} else {
		for _, city := range d.Cities {
			if city.Region == region {
				inScope[city.CountryID] = true
			}
		}
	}
	options := make([]Option, 0, len(d.Countries))
	for _, country := range d.Countries {
		if !inScope[country.ID] {
			continue
		}
		options = append(options, Option{Value: country.ID, Label: orID(country.ID, localizedName(country.Name, locale))})
	}
	return options
}

// cityOptions lists scoped cities with localized labels. A missing label
// falls back to the raw id so no visible option renders blank.
func cityOptions(cities []City, locale string) []Option {
	options := make([]Option, 0, len(cities))
	for _, city := range cities {
		options = append(options, Option{Value: city.ID, Label: orID(city.ID, localizedName(city.Name, locale))})
	}
	return options
}

// RoleOptions lists the salary ladder roles with localized labels. A missing
// label falls back to the raw role so no visible option renders blank.
func (m RoleMatrix) RoleOptions(locale string) []Option {
	options := make([]Option, 0, len(m.Ladder))
	for _, rung := range m.Ladder {
		options = append(options, Option{Value: rung.Role, Label: orID(rung.Role, localizedName(rung.Label, locale))})
	}
	return options
}

// orID keeps the visible label non-blank by falling back to the raw value.
func orID(value, label string) string {
	if label == "" {
		return value
	}
	return label
}

// CurrencyOptions lists known FX currencies in stable order.
func (d Dataset) CurrencyOptions() []Option {
	codes := make([]string, 0, len(d.Fx.RatesUSDPerUnit))
	for code := range d.Fx.RatesUSDPerUnit {
		codes = append(codes, code)
	}
	sort.Strings(codes)
	return valueOptions(codes)
}
