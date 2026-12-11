package calculatorpage

import (
	"strconv"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

// Cost-of-living table: one row per scoped city with every figure the old table
// shows, each computed by the existing calc functions and formatted as the old
// page formats it (local amount and USD). The desktop table and the mobile cards
// both read from these rows.

// CostRow is one city's figures, formatted for display.
type CostRow struct {
	CityID      string
	CityName    string
	CountryID   string
	CountryName string
	HasCountry  bool
	// CountryHref and CityHref are the cost-tab links of the row, with the shared inputs kept (P8T-24).
	CountryHref    string
	CityHref       string
	HealthcareHue  string
	HealthcareText string
	Total          string
	Essentials     string
	Housing        string
	Food           string
	Transport      string
	Utilities      string
	Healthcare     string
	Childcare      string
	School         string
	Lifestyle      string
	Relocation     string
	Liquidity      string
	ForeignerFlag  bool
	Raw            RawCosts
}

// RawCosts holds the unformatted figures, which the old table exposes as data-raw.
type RawCosts struct {
	Essentials string
	Housing    string
	Food       string
	Utilities  string
	Healthcare string
	Childcare  string
	School     string
	Lifestyle  string
}

// CostTable is the cost-of-living table with its legend, caption, rows, and copy.
type CostTable struct {
	Caption   string
	OOPLegend string
	Rows      []CostRow
	T         map[string]string
}

// costCopyKeys are the table's copy keys, copied into the view for the template.
func costCopyKeys() []string {
	return []string{
		keyColCountry, keyColCity, keyColHealthcareScheme, keyTooltipHealthcareScheme, keyColHousing, keyColFood,
		keyColTransport, keyColUtilities, keyColHealthcareOOPPrefix, keyColChildcare, keyColSchool, keyColLifestyle,
		keyColEssentials, keyColTotal, keyColRelocationSunk, keyColLiquidityReserve, keyTooltipRelocationSunk,
		keyTooltipLiquidityReserve, keyOopLegend, keyHealthcareTaxFunded, keyHealthcareMandatoryPayroll,
		keyHealthcareOutOfPocket, keyOptCenter, keyOptRural, keyPublicSchoolForeignerFlagBadge, keyCostTableLabel,
	}
}

// BuildCostTable computes every scoped city's figures for the household, school type, and area.
func BuildCostTable(dataset calculator.Dataset, cities []calculator.City, household calculator.Household, schoolType, area, locale string) CostTable {
	table := CostTable{
		Caption:   calcCopy(locale, optionKey(area)),
		OOPLegend: calcCopy(locale, keyOopLegend),
		T:         costCopy(locale),
	}
	for index := range cities {
		table.Rows = append(table.Rows, costRow(dataset, &cities[index], household, schoolType, area, locale))
	}
	return table
}

// optionKey is the copy key of the area caption.
func optionKey(area string) string {
	if area == calculator.AreaRural {
		return keyOptRural
	}
	return keyOptCenter
}

// costCopy copies the table's copy keys for the locale.
func costCopy(locale string) map[string]string {
	out := make(map[string]string, len(costCopyKeys()))
	for _, key := range costCopyKeys() {
		out[key] = calcCopy(locale, key)
	}
	return out
}

// costRow computes one city's row. The foreigner flag mirrors the old table: the
// shown school figure is the private one when public schooling is not open to
// foreign residents.
func costRow(dataset calculator.Dataset, city *calculator.City, household calculator.Household, schoolType, area, locale string) CostRow {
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
	fxRate := usdRate(dataset.Fx, city.Currency)
	row := CostRow{
		CityID:     city.ID,
		CityName:   calculator.LocalizedName(city.Name, locale),
		CountryID:  city.CountryID,
		HasCountry: hasCountry,
	}
	amounts := amountsFor(city, &country, household, schoolType, area)
	if hasCountry {
		row.CountryName = calculator.LocalizedName(country.Name, locale)
		row.HealthcareHue = healthcareHue(country.HealthcareModelType)
		row.HealthcareText = healthcareLabel(country.HealthcareModelType, locale)
		row.ForeignerFlag = schoolType == calculator.SchoolTypePublic && household.SchoolKids > 0 && country.ForeignerPublicSchool.Access != "open"
	}
	money := func(amount float64) string { return calculator.FmtDualCurrency(amount, city.Currency, amount*fxRate) }
	row.Total = money(amounts.total)
	row.Essentials = money(amounts.essentials)
	row.Housing = money(amounts.housing)
	row.Food = money(amounts.food)
	row.Transport = money(amounts.transport)
	row.Utilities = money(amounts.utilities)
	row.Healthcare = money(amounts.healthcare)
	row.Childcare = money(amounts.childcare)
	row.School = money(amounts.school)
	row.Lifestyle = money(amounts.lifestyle)
	row.Relocation = money(amounts.relocation)
	row.Liquidity = money(amounts.liquidity)
	row.Raw = RawCosts{
		Essentials: formatRaw(amounts.essentials),
		Housing:    formatRaw(amounts.housing),
		Food:       formatRaw(amounts.food),
		Utilities:  formatRaw(amounts.utilities),
		Healthcare: formatRaw(amounts.healthcare),
		Childcare:  formatRaw(amounts.childcare),
		School:     formatRaw(amounts.school),
		Lifestyle:  formatRaw(amounts.lifestyle),
	}
	return row
}

// costAmounts are one city's monthly amounts in its local currency, scaled for the household.
type costAmounts struct {
	housing, food, transport, utilities, healthcare, childcare, school, lifestyle float64
	essentials, total, relocation, liquidity                                      float64
}

// amountsFor scales each expense of a city for the household, school type, and area.
func amountsFor(city *calculator.City, country *calculator.Country, household calculator.Household, schoolType, area string) costAmounts {
	expenses := city.Expenses
	return costAmounts{
		housing:    calculator.ScaleAmount(expenses.Housing.Amount, "housing", household, area),
		food:       calculator.ScaleAmount(expenses.Food.Amount, "food", household, area),
		transport:  calculator.ScaleAmount(expenses.Transport.Amount, "transport", household, area),
		utilities:  calculator.ScaleAmount(expenses.Utilities.Amount, "utilities", household, area),
		healthcare: calculator.ScaleAmount(expenses.Healthcare.Amount, calculator.CategoryHealthcare, household, area),
		childcare:  calculator.ChildcareLocal(city, household),
		school:     calculator.SchoolLocal(city, country, household, schoolType),
		lifestyle:  expenses.Lifestyle.Amount,
		essentials: calculator.EssentialsLocal(city, country, household, schoolType, area),
		total:      calculator.ExpensesLocal(city, country, household, schoolType, area),
		relocation: calculator.RelocationSunkLocal(city),
		liquidity:  calculator.LiquidityReserveLocal(city),
	}
}

// usdRate is the USD value of one unit of a currency, or zero for an unknown currency.
func usdRate(fx calculator.FxTable, currency string) float64 {
	rate, err := calculator.FxToUSD(fx, currency)
	if err != nil {
		return 0
	}
	return rate
}

// healthcareHue is the badge hue of a healthcare funding model: tax-funded is sage,
// mixed is honey, and everything else is terracotta, as the old table draws it.
func healthcareHue(model string) string {
	switch model {
	case calculator.HealthcareTaxFunded:
		return "sage"
	case calculator.HealthcareMixed:
		return "honey"
	}
	return "terracotta"
}

// healthcareLabel is the copy label of a healthcare funding model. Any model other
// than out-of-pocket or tax-funded shows the mandatory-payroll label, as the old table does.
func healthcareLabel(model, locale string) string {
	switch model {
	case calculator.HealthcareOutOfPocket:
		return calcCopy(locale, keyHealthcareOutOfPocket)
	case calculator.HealthcareTaxFunded:
		return calcCopy(locale, keyHealthcareTaxFunded)
	}
	return calcCopy(locale, keyHealthcareMandatoryPayroll)
}

// formatRaw renders a figure as the old table's data-raw attribute: its shortest decimal form.
func formatRaw(value float64) string {
	return strconv.FormatFloat(value, 'f', -1, 64)
}
