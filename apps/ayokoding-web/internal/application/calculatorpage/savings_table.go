package calculatorpage

import "github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"

// Savings tab: one row per scoped city for the entered monthly gross. Net, essentials,
// and both savings figures come from SavingsRowFor, and the non-salary comp column comes
// from RoleNonSalaryCompUSD for the reference role. Rows sort by essential savings, highest
// first, or lowest first when the sort field is asc (ApplySavingsSort). The annual gross line,
// the total comp column (AnnualGross plus the non-salary comp, TotalComp), and the percent of
// net beside each savings figure (PercentOfNet) follow the old savings tab.

// referenceRole is the role whose non-salary comp the savings tab shows.
const referenceRole = "senior_swe"

// SavingsRowView is one city's savings figures, formatted for display.
type SavingsRowView struct {
	CityID      string
	CityName    string
	CountryID   string
	CountryName string
	HasCountry  bool
	// CountryHref and CityHref are the cost-tab links of the row, with the shared inputs kept (P8T-24).
	CountryHref      string
	CityHref         string
	SubNational      bool
	Net              string
	Essentials       string
	EssentialSavings string
	AfterLifestyle   string
	NonSalary        string
	TotalComp        string
	EssentialPct     string
	AfterPct         string
	SavingsNegative  bool
	AfterNegative    bool
	NetRaw           string
	EssentialsRaw    string
	SavingsRaw       string
	AfterRaw         string
	NonSalaryRaw     string
	TotalCompRaw     string
	Currency         string
}

// SavingsTable is the savings tab with its copy and rows. Empty is true until a salary is entered.
// AnnualGross is the annual gross line's figure, Ascending the sort direction shown, and ToggleQuery the
// encoded state that flips the sort (the savings header and the phone sort button request it).
type SavingsTable struct {
	Empty       bool
	Locale      string
	Rows        []SavingsRowView
	T           map[string]string
	AnnualGross string
	Ascending   bool
	ToggleQuery string
}

// savingsCopyKeys are the savings tab's copy keys, copied into the view for the template.
func savingsCopyKeys() []string {
	return []string{
		keyColCountry, keyColCity, keyColNet, keyColEssentials, keyColSavingsEssential, keyColSavingsLifestyle,
		keyColNonSalaryComp, keyColTotalComp, keySubNationalIndicator, keySavingsEmptyStateMessage, keyNonSalaryCompNote,
		keyAnnualGrossLabel, keySortBySavings, keySavingsTableLabel,
	}
}

// BuildSavingsTable computes the savings rows for the scoped cities. A city whose currency
// has no FX rate has no savings row, so it is left out rather than shown with a wrong figure.
func BuildSavingsTable(dataset calculator.Dataset, cities []calculator.City, matrix calculator.RoleMatrix, gross float64, household calculator.Household, schoolType, area, locale string) SavingsTable {
	table := SavingsTable{T: savingsCopy(locale), Locale: locale, Empty: gross <= 0}
	if table.Empty {
		return table
	}
	table.AnnualGross = calculator.FmtCurrencyTrailing(calculator.AnnualGross(gross), calculator.CurrencyUSD)
	rows := make([]calculator.SavingsRow, 0, len(cities))
	for index := range cities {
		city := &cities[index]
		var country calculator.Country
		// The scan keeps each lookup a plain value for the nil checker, as the fragment does.
		for _, candidate := range dataset.Countries {
			if candidate.ID == city.CountryID {
				country = candidate
				break
			}
		}
		row, err := calculator.SavingsRowFor(gross, city, &country, dataset.Fx, household, schoolType, area)
		if err != nil {
			continue
		}
		rows = append(rows, row)
	}
	for _, row := range calculator.SortByEssentialSavings(rows) {
		// Every row came from one of these cities, so the scan always finds its match. The pointer
		// targets the caller's slice element, which the nil checker sees as non-nil.
		for index := range cities {
			if cities[index].ID == row.CityID {
				table.Rows = append(table.Rows, savingsRowView(dataset, &cities[index], row, matrix, locale))
				break
			}
		}
	}
	return table
}

// savingsRowView formats one row. The local figure is the USD figure converted at the city's rate.
func savingsRowView(dataset calculator.Dataset, city *calculator.City, row calculator.SavingsRow, matrix calculator.RoleMatrix, locale string) SavingsRowView {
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
	rate := usdRate(dataset.Fx, city.Currency)
	nonSalary := calculator.RoleNonSalaryCompUSD(dataset.Fx, matrix, city, referenceRole)
	totalComp := calculator.TotalComp(calculator.AnnualGross(row.GrossMonthlyUSD), nonSalary)
	view := SavingsRowView{
		CityID:          city.ID,
		CityName:        calculator.LocalizedName(city.Name, locale),
		CountryID:       city.CountryID,
		HasCountry:      hasCountry,
		SubNational:     hasCountry && city.SubNational != nil,
		Currency:        city.Currency,
		SavingsNegative: row.EssentialSavings < 0,
		AfterNegative:   row.AfterLifestyleSavings < 0,
		NetRaw:          formatRaw(row.NetUSD),
		EssentialsRaw:   formatRaw(row.EssentialsUSD),
		SavingsRaw:      formatRaw(row.EssentialSavings),
		AfterRaw:        formatRaw(row.AfterLifestyleSavings),
		NonSalaryRaw:    formatRaw(nonSalary),
		TotalCompRaw:    formatRaw(totalComp),
		EssentialPct:    "(" + calculator.PercentOfNet(row.EssentialSavings, row.NetUSD) + ")",
		AfterPct:        "(" + calculator.PercentOfNet(row.AfterLifestyleSavings, row.NetUSD) + ")",
	}
	if hasCountry {
		view.CountryName = calculator.LocalizedName(country.Name, locale)
	}
	money := func(usd float64) string { return calculator.FmtDualCurrency(usd/rate, city.Currency, usd) }
	view.Net = money(row.NetUSD)
	view.Essentials = money(row.EssentialsUSD)
	view.EssentialSavings = money(row.EssentialSavings)
	view.AfterLifestyle = money(row.AfterLifestyleSavings)
	view.NonSalary = money(nonSalary)
	view.TotalComp = money(totalComp)
	return view
}

// ApplySavingsSort orders the savings rows for the sort direction. The rows arrive highest essential savings first; an
// ascending table reverses them, and the table records the direction it shows.
func ApplySavingsSort(table *SavingsTable, ascending bool) {
	table.Ascending = ascending
	if !ascending {
		return
	}
	for left, right := 0, len(table.Rows)-1; left < right; left, right = left+1, right-1 {
		table.Rows[left], table.Rows[right] = table.Rows[right], table.Rows[left]
	}
}

// savingsCopy copies the savings tab's copy keys for the locale.
func savingsCopy(locale string) map[string]string {
	out := make(map[string]string, len(savingsCopyKeys()))
	for _, key := range savingsCopyKeys() {
		out[key] = calcCopy(locale, key)
	}
	return out
}
