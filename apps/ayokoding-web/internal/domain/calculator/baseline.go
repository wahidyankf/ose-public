package calculator

import (
	"math"
	"strings"
)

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
		refCityID := EffectiveMinRoleCity(minRole.RefCityID, dataset)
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
		salaryCityID := EffectiveMinRoleCity(minRole.MySalaryCityID, dataset)
		if minRole.MyGrossMonthly <= 0 || salaryCityID == "" {
			return 0, false
		}
		salaryCity, ok := dataset.CityByID(salaryCityID)
		if !ok {
			return 0, false
		}
		grossUSD := minRole.MyGrossMonthly
		if minRole.MyGrossCurrency != "usd" && salaryCity.Currency != CurrencyUSD {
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

// EffectiveMinRoleCity resolves an unset reference or salary city to the first dataset city, as the old page's
// minimum-role tab does; a city that is set stays as chosen.
func EffectiveMinRoleCity(cityID string, dataset Dataset) string {
	if strings.TrimSpace(cityID) != "" {
		return cityID
	}
	if len(dataset.Cities) == 0 {
		return ""
	}
	return dataset.Cities[0].ID
}
