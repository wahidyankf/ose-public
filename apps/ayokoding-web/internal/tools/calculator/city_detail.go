package calculator

// City detail: the cost tab's view of one selected city, shown in place of the table. It
// lists the monthly expense lines in local currency, the essentials subtotal and monthly
// total, and the relocation and liquidity figures in local and USD. Every figure comes from
// the existing calc functions.

import (
	"net/url"
)

// DetailLine is one monthly expense line in the detail view.
type DetailLine struct {
	Key   string
	Label string
	Value string
	Raw   string
}

// CityDetailView is the selected city's detail, with its copy and back link.
type CityDetailView struct {
	CityName       string
	CountryName    string
	HasCountry     bool
	HealthcareHue  string
	HealthcareText string
	BackHref       string
	Lines          []DetailLine
	SchoolFlag     bool
	Essentials     string
	EssentialsRaw  string
	Total          string
	Relocation     string
	Liquidity      string
	T              map[string]string
}

// detailCopyKeys are the detail view's copy keys, copied into the view for the template.
var detailCopyKeys = []string{
	"backToAllCities", "sectionMonthlyExpenses", "labelHousing", "labelFood", "labelTransport",
	"labelUtilities", "labelHealthcareOOP", "labelChildcare", "labelSchool", "labelEssentialsSubtotal",
	"labelMonthlyTotal", "sectionRelocationCosts", "labelRelocationSunkCost", "labelLiquidityReserve",
	"publicSchoolForeignerFlagBadge", "healthcareOutOfPocket", "healthcareTaxFunded", "healthcareMandatoryPayroll",
}

// BuildCityDetail computes the detail view for one city, with the parent-scope back link.
func BuildCityDetail(dataset Dataset, city *City, state CalculatorState, locale string) CityDetailView {
	household, schoolType, area := state.Household, state.SchoolType, state.Area
	var country Country
	hasCountry := false
	// The scan keeps each lookup a plain value for the nil checker, as the fragment does.
	for _, candidate := range dataset.Countries {
		if candidate.ID == city.CountryID {
			country = candidate
			hasCountry = true
			break
		}
	}
	view := CityDetailView{
		CityName:   localizedName(city.Name, locale),
		HasCountry: hasCountry,
		BackHref:   backHref(state),
		T:          detailCopy(locale),
	}
	if hasCountry {
		view.CountryName = localizedName(country.Name, locale)
		view.HealthcareHue = healthcareHue(country.HealthcareModelType)
		view.HealthcareText = healthcareLabel(country.HealthcareModelType, locale)
		view.SchoolFlag = schoolType == "public" && household.SchoolKids > 0 && country.ForeignerPublicSchool.Access != "open"
	}
	expenses := city.Expenses
	amounts := []struct {
		key, copyKey string
		value        float64
	}{
		{"housing", "labelHousing", ScaleAmount(expenses.Housing.Amount, "housing", household, area)},
		{"food", "labelFood", ScaleAmount(expenses.Food.Amount, "food", household, area)},
		{"transport", "labelTransport", ScaleAmount(expenses.Transport.Amount, "transport", household, area)},
		{"utilities", "labelUtilities", ScaleAmount(expenses.Utilities.Amount, "utilities", household, area)},
		{"healthcare", "labelHealthcareOOP", ScaleAmount(expenses.Healthcare.Amount, CategoryHealthcare, household, area)},
		{"childcare", "labelChildcare", ChildcareLocal(city, household)},
		{"school", "labelSchool", SchoolLocal(city, &country, household, schoolType)},
	}
	for _, amount := range amounts {
		view.Lines = append(view.Lines, DetailLine{
			Key:   amount.key,
			Label: view.T[amount.copyKey],
			Value: FmtCurrency(amount.value, city.Currency),
			Raw:   formatRaw(amount.value),
		})
	}
	essentials := EssentialsLocal(city, &country, household, schoolType, area)
	view.Essentials = FmtCurrency(essentials, city.Currency)
	view.EssentialsRaw = formatRaw(essentials)
	view.Total = FmtCurrency(ExpensesLocal(city, &country, household, schoolType, area), city.Currency)
	view.Relocation = dualOrLocal(RelocationSunkLocal(city), city.Currency, func() (float64, error) { return RelocationSunkUSD(city, dataset.Fx) })
	view.Liquidity = dualOrLocal(LiquidityReserveLocal(city), city.Currency, func() (float64, error) { return LiquidityReserveUSD(city, dataset.Fx) })
	return view
}

// dualOrLocal shows the local amount with its USD value, or the local amount alone when the
// USD value cannot be computed for the currency.
func dualOrLocal(local float64, currency string, usd func() (float64, error)) string {
	value, err := usd()
	if err != nil {
		return FmtCurrency(local, currency)
	}
	return FmtDualCurrency(local, currency, value)
}

// backHref returns the bare calculator for the cost tab, keeping the region and country
// scope but not the city, so the back link returns to the scope the user chose.
func backHref(state CalculatorState) string {
	query := url.Values{"tab": {"cost"}}
	if state.Region != "" {
		query.Set("region", state.Region)
	}
	if state.CountryID != "" {
		query.Set("country", state.CountryID)
	}
	return "?" + query.Encode()
}

// detailCopy copies the detail view's copy keys for the locale.
func detailCopy(locale string) map[string]string {
	out := make(map[string]string, len(detailCopyKeys))
	for _, key := range detailCopyKeys {
		out[key] = calcCopy(locale, key)
	}
	return out
}
