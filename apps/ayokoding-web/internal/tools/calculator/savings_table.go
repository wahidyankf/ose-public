package calculator

// Savings tab: one row per scoped city for the entered monthly gross. Net, essentials,
// and both savings figures come from SavingsRowFor, and the non-salary comp column comes
// from RoleNonSalaryCompUSD for the reference role. Rows sort by essential savings, highest
// first. The annual gross and total comp columns and the percent-of-net shares need
// computation the Go package does not have, so the view leaves them out (see P6P rows).

// referenceRole is the role whose non-salary comp the savings tab shows.
const referenceRole = "senior_swe"

// SavingsRowView is one city's savings figures, formatted for display.
type SavingsRowView struct {
	CityID           string
	CityName         string
	CountryID        string
	CountryName      string
	HasCountry       bool
	SubNational      bool
	Net              string
	Essentials       string
	EssentialSavings string
	AfterLifestyle   string
	NonSalary        string
	SavingsNegative  bool
	AfterNegative    bool
	NetRaw           string
	EssentialsRaw    string
	SavingsRaw       string
	AfterRaw         string
	NonSalaryRaw     string
	Currency         string
}

// SavingsTable is the savings tab with its copy and rows. Empty is true until a salary is entered.
type SavingsTable struct {
	Empty bool
	Rows  []SavingsRowView
	T     map[string]string
}

// savingsCopyKeys are the savings tab's copy keys, copied into the view for the template.
var savingsCopyKeys = []string{
	"colCountry", "colCity", "colNet", "colEssentials", "colSavingsEssential", "colSavingsLifestyle",
	"colNonSalaryComp", "subNationalIndicator", "savingsEmptyStateMessage", "nonSalaryCompNote",
}

// BuildSavingsTable computes the savings rows for the scoped cities. A city whose currency
// has no FX rate has no savings row, so it is left out rather than shown with a wrong figure.
func BuildSavingsTable(dataset Dataset, cities []City, matrix RoleMatrix, gross float64, household Household, schoolType, area, locale string) SavingsTable {
	table := SavingsTable{T: savingsCopy(locale), Empty: gross <= 0}
	if table.Empty {
		return table
	}
	rows := make([]SavingsRow, 0, len(cities))
	for index := range cities {
		city := &cities[index]
		var country Country
		// The scan keeps each lookup a plain value for the nil checker, as the fragment does.
		for _, candidate := range dataset.Countries {
			if candidate.ID == city.CountryID {
				country = candidate
				break
			}
		}
		row, err := SavingsRowFor(gross, city, &country, dataset.Fx, household, schoolType, area)
		if err != nil {
			continue
		}
		rows = append(rows, row)
	}
	for _, row := range SortByEssentialSavings(rows) {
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
func savingsRowView(dataset Dataset, city *City, row SavingsRow, matrix RoleMatrix, locale string) SavingsRowView {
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
	rate := usdRate(dataset.Fx, city.Currency)
	nonSalary := RoleNonSalaryCompUSD(dataset.Fx, matrix, city, referenceRole)
	view := SavingsRowView{
		CityID:          city.ID,
		CityName:        localizedName(city.Name, locale),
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
	}
	if hasCountry {
		view.CountryName = localizedName(country.Name, locale)
	}
	money := func(usd float64) string { return FmtDualCurrency(usd/rate, city.Currency, usd) }
	view.Net = money(row.NetUSD)
	view.Essentials = money(row.EssentialsUSD)
	view.EssentialSavings = money(row.EssentialSavings)
	view.AfterLifestyle = money(row.AfterLifestyleSavings)
	view.NonSalary = money(nonSalary)
	return view
}

// savingsCopy copies the savings tab's copy keys for the locale.
func savingsCopy(locale string) map[string]string {
	out := make(map[string]string, len(savingsCopyKeys))
	for _, key := range savingsCopyKeys {
		out[key] = calcCopy(locale, key)
	}
	return out
}
