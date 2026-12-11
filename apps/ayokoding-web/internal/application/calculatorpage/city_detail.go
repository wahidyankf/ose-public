package calculatorpage

import "github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"

// City detail: the cost tab's view of one selected city, shown in place of the table. It
// lists the monthly expense lines in local currency, the essentials subtotal and monthly
// total, and the relocation and liquidity figures in local and USD. Every figure comes from
// the existing calc functions.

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
func detailCopyKeys() []string {
	return []string{
		keyBackToAllCities, keySectionMonthlyExpenses, keyLabelHousing, keyLabelFood, keyLabelTransport,
		keyLabelUtilities, keyLabelHealthcareOOP, keyLabelChildcare, keyLabelSchool, keyLabelEssentialsSubtotal,
		keyLabelMonthlyTotal, keySectionRelocationCosts, keyLabelRelocationSunkCost, keyLabelLiquidityReserve,
		keyPublicSchoolForeignerFlagBadge, keyHealthcareOutOfPocket, keyHealthcareTaxFunded, keyHealthcareMandatoryPayroll,
	}
}

// BuildCityDetail computes the detail view for one city, with the parent-scope back link.
func BuildCityDetail(dataset calculator.Dataset, city *calculator.City, state calculator.State, scope calculator.NamedScope, locale string) CityDetailView {
	household, schoolType, area := state.Household, state.SchoolType, state.Area
	var country calculator.Country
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
		CityName:   calculator.LocalizedName(city.Name, locale),
		HasCountry: hasCountry,
		BackHref:   backHref(state, scope, locale),
		T:          detailCopy(locale),
	}
	if hasCountry {
		view.CountryName = calculator.LocalizedName(country.Name, locale)
		view.HealthcareHue = healthcareHue(country.HealthcareModelType)
		view.HealthcareText = healthcareLabel(country.HealthcareModelType, locale)
		view.SchoolFlag = schoolType == calculator.SchoolTypePublic && household.SchoolKids > 0 && country.ForeignerPublicSchool.Access != "open"
	}
	expenses := city.Expenses
	amounts := []struct {
		key, copyKey string
		value        float64
	}{
		{"housing", keyLabelHousing, calculator.ScaleAmount(expenses.Housing.Amount, "housing", household, area)},
		{"food", keyLabelFood, calculator.ScaleAmount(expenses.Food.Amount, "food", household, area)},
		{"transport", keyLabelTransport, calculator.ScaleAmount(expenses.Transport.Amount, "transport", household, area)},
		{"utilities", keyLabelUtilities, calculator.ScaleAmount(expenses.Utilities.Amount, "utilities", household, area)},
		{"healthcare", keyLabelHealthcareOOP, calculator.ScaleAmount(expenses.Healthcare.Amount, calculator.CategoryHealthcare, household, area)},
		{"childcare", keyLabelChildcare, calculator.ChildcareLocal(city, household)},
		{"school", keyLabelSchool, calculator.SchoolLocal(city, &country, household, schoolType)},
	}
	for _, amount := range amounts {
		view.Lines = append(view.Lines, DetailLine{
			Key:   amount.key,
			Label: view.T[amount.copyKey],
			Value: calculator.FmtCurrency(amount.value, city.Currency),
			Raw:   formatRaw(amount.value),
		})
	}
	essentials := calculator.EssentialsLocal(city, &country, household, schoolType, area)
	view.Essentials = calculator.FmtCurrency(essentials, city.Currency)
	view.EssentialsRaw = formatRaw(essentials)
	view.Total = calculator.FmtCurrency(calculator.ExpensesLocal(city, &country, household, schoolType, area), city.Currency)
	view.Relocation = dualOrLocal(calculator.RelocationSunkLocal(city), city.Currency, func() (float64, error) { return calculator.RelocationSunkUSD(city, dataset.Fx) })
	view.Liquidity = dualOrLocal(calculator.LiquidityReserveLocal(city), city.Currency, func() (float64, error) { return calculator.LiquidityReserveUSD(city, dataset.Fx) })
	return view
}

// dualOrLocal shows the local amount with its USD value, or the local amount alone when the
// USD value cannot be computed for the currency.
func dualOrLocal(local float64, currency string, usd func() (float64, error)) string {
	value, err := usd()
	if err != nil {
		return calculator.FmtCurrency(local, currency)
	}
	return calculator.FmtDualCurrency(local, currency, value)
}

// backHref is the cost-tab link back to all cities: the shared state with the city cleared, so the region, the country,
// and the household, school type, and area the reader chose all stay (P8T-24).
func backHref(state calculator.State, scope calculator.NamedScope, locale string) string {
	state.CityID = ""
	state.Tab = calculator.TabCost
	// The city implies its country and region. Only a scope the query named stays on the link.
	if !scope.Country {
		state.CountryID = ""
	}
	if !scope.Region {
		state.Region = ""
	}
	return pageHref(state, locale)
}

// detailCopy copies the detail view's copy keys for the locale.
func detailCopy(locale string) map[string]string {
	out := make(map[string]string, len(detailCopyKeys()))
	for _, key := range detailCopyKeys() {
		out[key] = calcCopy(locale, key)
	}
	return out
}
