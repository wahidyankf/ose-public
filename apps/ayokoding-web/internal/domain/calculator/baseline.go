package calculator

import (
	"math"
	"strings"
)

// ResolveFragmentBaseline engages one baseline source exactly as the old
// tool does: a blank savings target stays disengaged while an explicit
// zero engages; the reference role needs its city; the salary baseline
// needs a positive gross and its city. Errors disengage the baseline.
func ResolveFragmentBaseline(state State, dataset Dataset, matrix RoleMatrix) (float64, bool) {
	switch state.MinRole.BaselineSource {
	case BaselineSavingsTarget:
		return savingsTargetBaseline(state, dataset, matrix)
	case BaselineReferenceRole:
		return referenceRoleBaseline(state, dataset, matrix)
	case BaselineMySalary:
		return mySalaryBaseline(state, dataset, matrix)
	default:
		return 0, false
	}
}

// engagedBaseline resolves one baseline in USD for the state's household, and disengages it on any error.
func engagedBaseline(source string, input BaselineInput, state State, dataset Dataset, matrix RoleMatrix) (float64, bool) {
	resolved, err := ResolveBaselineUSD(source, input, state.Household, state.SchoolType, state.Area, dataset, matrix)
	if err != nil {
		return 0, false
	}
	return resolved, true
}

// savingsTargetBaseline engages the savings target: a blank target stays disengaged, and an explicit zero engages.
func savingsTargetBaseline(state State, dataset Dataset, matrix RoleMatrix) (float64, bool) {
	minRole := state.MinRole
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
	return engagedBaseline(BaselineSavingsTarget, BaselineInput{
		AmountLocal: amount, DisplayCurrency: minRole.DisplayCurrency,
	}, state, dataset, matrix)
}

// referenceRoleBaseline engages the reference role, which needs its city.
func referenceRoleBaseline(state State, dataset Dataset, matrix RoleMatrix) (float64, bool) {
	refCityID := EffectiveMinRoleCity(state.MinRole.RefCityID, dataset)
	if refCityID == "" {
		return 0, false
	}
	return engagedBaseline(BaselineReferenceRole, BaselineInput{
		Role: state.MinRole.RefRole, CityID: refCityID,
	}, state, dataset, matrix)
}

// mySalaryBaseline engages the reader's salary, which needs a positive gross and its city. A gross in the city's local
// currency is converted to USD first.
func mySalaryBaseline(state State, dataset Dataset, matrix RoleMatrix) (float64, bool) {
	minRole := state.MinRole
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
	return engagedBaseline(BaselineMySalary, BaselineInput{
		GrossMonthlyUSD: grossUSD, CityID: salaryCityID,
	}, state, dataset, matrix)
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
