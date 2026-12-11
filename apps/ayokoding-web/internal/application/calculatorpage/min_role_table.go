package calculatorpage

// Minimum-role tab: the role ladder across the scoped cities, split by the savings bar.
// Qualifying rows come first, sorted by essential savings with the highest first. Below-bar
// rows are optional near-miss context, so only the closest twelve show, and the rest are
// counted. Every figure comes from the existing role entries and currency conversion.

import (
	"sort"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

// minRoleNonQualifyingPreview is how many below-bar pairs the table shows before it counts the rest.
const minRoleNonQualifyingPreview = 12

// MoneyCell is one amount shown in display and city currency, with its USD raw value.
type MoneyCell struct {
	Display string
	Local   string
	USDText string
	Raw     string
	Missing bool
}

// RoleRowView is one city-and-role row, formatted for display.
type RoleRowView struct {
	CityID          string
	CityLabel       string
	CountryID       string
	Currency        string
	RoleLabel       string
	Track           string
	ConfidenceFlag  string
	Rank            int
	Min             bool
	Dimmed          bool
	P25             MoneyCell
	Median          MoneyCell
	P75             MoneyCell
	Savings         MoneyCell
	NonSalary       MoneyCell
	Total           MoneyCell
	SavingsNegative bool
}

// MinRoleTable is the minimum-role results with their copy and state.
type MinRoleTable struct {
	Ready               bool
	ShowEmpty           bool
	NoQualifiers        bool
	ShowDivider         bool
	DisplayCurrency     string
	SavingsDisplay      bool
	BaselineRaw         string
	MinRank             int
	Rows                []RoleRowView
	DividerAt           int
	NonQualifyingHidden int
	T                   map[string]string
}

// minRoleCopyKeys are the min-role results' copy keys, copied into the view for the template.
func minRoleCopyKeys() []string {
	return []string{
		keyRankBasisNote, keyNonSalaryRankNote, keyNoQualifierMessage, keyMinRoleEmptyStateMessage,
		keySeRolesCaption, keyColRole, keyColTrack, keyColCity, keyColP25, keyColMedian, keyColP75,
		keyColEssentialSavings, keyColNonSalaryCompInfo, keyColTotalComp, keyTooltipP25, keyTooltipMedian,
		keyTooltipP75, keyTooltipNonSalaryComp, keyQualifyingDivider, keyMoreBelowBar, keyMinimumMarker,
		keyTrackIc, keyTrackMgmt, keyMinRoleTableLabel,
	}
}

// BuildMinRoleTable turns the enumerated role entries into the tab's view. Entries are only
// shown once the baseline is ready, and the empty state covers a blank savings target.
func BuildMinRoleTable(state calculator.State, matrix calculator.RoleMatrix, rates calculator.FxTable, entries []calculator.CityRoleEntry, ready bool, baselineUSD float64, locale string) MinRoleTable {
	table := MinRoleTable{
		Ready:           ready,
		DisplayCurrency: state.MinRole.DisplayCurrency,
		SavingsDisplay:  state.MinRole.DisplayCurrency != calculator.CurrencyUSD,
		BaselineRaw:     formatRaw(baselineUSD),
		T:               minRoleCopy(locale),
	}
	table.ShowEmpty = state.MinRole.BaselineSource == calculator.BaselineSavingsTarget && strings.TrimSpace(state.MinRole.TargetRaw) == ""
	if !ready {
		return table
	}
	qualifying, nonQualifying := splitRoleEntries(entries)
	table.NoQualifiers = len(qualifying) == 0
	table.ShowDivider = len(qualifying) > 0
	table.MinRank = calculator.MinimumQualifyingRank(entries)
	for _, entry := range qualifying {
		table.Rows = append(table.Rows, roleRowView(entry, matrix, rates, table, locale, false))
	}
	table.DividerAt = len(table.Rows)
	preview := nonQualifying
	if len(preview) > minRoleNonQualifyingPreview {
		preview = preview[:minRoleNonQualifyingPreview]
	}
	table.NonQualifyingHidden = len(nonQualifying) - len(preview)
	for _, entry := range preview {
		table.Rows = append(table.Rows, roleRowView(entry, matrix, rates, table, locale, true))
	}
	return table
}

// splitRoleEntries splits the entries by the bar, each group sorted by essential savings, highest first.
func splitRoleEntries(entries []calculator.CityRoleEntry) ([]calculator.CityRoleEntry, []calculator.CityRoleEntry) {
	var qualifying, nonQualifying []calculator.CityRoleEntry
	for _, entry := range entries {
		if entry.Clears {
			qualifying = append(qualifying, entry)
		} else {
			nonQualifying = append(nonQualifying, entry)
		}
	}
	byUSD := func(group []calculator.CityRoleEntry) {
		sort.SliceStable(group, func(a, b int) bool { return group[a].EssentialSavingsUSD > group[b].EssentialSavingsUSD })
	}
	byUSD(qualifying)
	byUSD(nonQualifying)
	return qualifying, nonQualifying
}

// roleRowView formats one entry. The minimum marker goes to the entries that clear at the lowest qualifying rank.
func roleRowView(entry calculator.CityRoleEntry, matrix calculator.RoleMatrix, fx calculator.FxTable, table MinRoleTable, locale string, dimmed bool) RoleRowView {
	money := func(usd float64) MoneyCell {
		return moneyCell(usd, entry.City.Currency, table.DisplayCurrency, fx)
	}
	view := RoleRowView{
		CityID:          entry.City.ID,
		CityLabel:       calculator.LocalizedName(entry.City.Name, locale) + ", " + calculator.LocalizedName(entry.Country.Name, locale),
		CountryID:       entry.Country.ID,
		Currency:        entry.City.Currency,
		RoleLabel:       roleLabel(matrix, entry.Role),
		Track:           trackLabel(entry.Track, table.T),
		Rank:            entry.Rank,
		Min:             entry.Clears && table.MinRank != 0 && entry.Rank == table.MinRank,
		Dimmed:          dimmed,
		P25:             money(entry.P25USD),
		Median:          money(entry.MedianUSD),
		P75:             money(entry.P75USD),
		Savings:         money(entry.EssentialSavingsUSD),
		NonSalary:       money(entry.NonSalaryCompUSD),
		Total:           money(entry.TotalCompUSD),
		SavingsNegative: entry.EssentialSavingsUSD < 0,
	}
	if entry.Confidence == "proxy" || entry.Confidence == "moderate" {
		view.ConfidenceFlag = "[" + entry.Confidence + "]"
	}
	return view
}

// moneyCell converts a USD amount into the display and city currencies. A currency without a
// rate shows no figure, so a missing rate never reads as a real amount.
func moneyCell(usd float64, cityCurrency, displayCurrency string, fx calculator.FxTable) MoneyCell {
	cell := MoneyCell{USDText: calculator.FmtCurrencyTrailing(usd, calculator.CurrencyUSD), Raw: formatRaw(usd)}
	_, local, display, err := calculator.ToDisplayCurrencies(fx, usd, cityCurrency, displayCurrency)
	if err != nil {
		cell.Missing = true
		return cell
	}
	cell.Local = calculator.FmtCurrencyTrailing(local, cityCurrency)
	cell.Display = calculator.FmtCurrencyTrailing(display, displayCurrency)
	return cell
}

// roleLabel is the English ladder label, as the old tab shows it, or the role id when the ladder lacks it.
func roleLabel(matrix calculator.RoleMatrix, role string) string {
	for _, rung := range matrix.Ladder {
		if rung.Role == role {
			return rung.Label.En
		}
	}
	return role
}

// trackLabel expands the bare track codes to their copy, and keeps any other track as written.
func trackLabel(track string, labels map[string]string) string {
	switch track {
	case "ic":
		return labels[keyTrackIc]
	case "mgmt":
		return labels[keyTrackMgmt]
	}
	return track
}

// minRoleCopy copies the min-role copy keys for the locale.
func minRoleCopy(locale string) map[string]string {
	out := make(map[string]string, len(minRoleCopyKeys()))
	for _, key := range minRoleCopyKeys() {
		out[key] = calcCopy(locale, key)
	}
	return out
}
