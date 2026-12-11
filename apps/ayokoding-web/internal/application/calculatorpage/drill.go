package calculatorpage

import "github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"

// Links that move the reader between geography levels on the cost tab (P8T-24). A country link and a city link merge
// the shared state as the earlier TypeScript site's country and city selects do (applyCountryChange and applyCityChange), so a drill
// never resets what the reader chose. The back link to all cities clears only the city.

// pageHref is the canonical locale-prefixed calculator URL for one state, with defaults omitted, so every link on the
// page reads as the page URL codec produces.
func pageHref(state calculator.CalculatorState, locale string) string {
	href := "/" + locale + "/tools/cost-of-living-calculator"
	if encoded := calculator.EncodeState(state); encoded != "" {
		href += "?" + encoded
	}
	return href
}

// countryHref links one country on the cost tab. The region follows the country, and the city stays only when it is in
// that country, as the old country select keeps it.
func countryHref(state calculator.CalculatorState, countryID string, dataset calculator.Dataset, locale string) string {
	next := calculator.ApplyCountryChange(state, countryID, dataset)
	next.Tab = calculator.TabCost
	return pageHref(next, locale)
}

// cityHref links one city on the cost tab. The country and region follow the city, and the rest of the state stays, as
// the old city select keeps it.
func cityHref(state calculator.CalculatorState, cityID string, dataset calculator.Dataset, locale string) string {
	next := calculator.ApplyCityChange(state, cityID, dataset)
	next.Tab = calculator.TabCost
	return pageHref(next, locale)
}

// linkCostRows sets the country and city links of every cost table row from the page state.
func linkCostRows(table *CostTable, state calculator.CalculatorState, dataset calculator.Dataset, locale string) {
	for index := range table.Rows {
		row := &table.Rows[index]
		row.CountryHref = countryHref(state, row.CountryID, dataset, locale)
		row.CityHref = cityHref(state, row.CityID, dataset, locale)
	}
}

// linkSavingsRows sets the country and city links of every savings table row from the page state.
func linkSavingsRows(table *SavingsTable, state calculator.CalculatorState, dataset calculator.Dataset, locale string) {
	for index := range table.Rows {
		row := &table.Rows[index]
		row.CountryHref = countryHref(state, row.CountryID, dataset, locale)
		row.CityHref = cityHref(state, row.CityID, dataset, locale)
	}
}
