package calculator_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

// A shared dataset is validated on load, so an FX table without a city's currency cannot reach the resolver from the
// embedded copy. The resolver is still total over a Dataset a caller builds by hand, and each case pins that it reports
// the defect instead of serving a baseline.

func TestResolveBaselineUSDReportsACityWithoutAnFxRate(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	dataset.Fx = calculator.FxTable{}
	input := calculator.BaselineInput{GrossMonthlyUSD: 6000, CityID: "jakarta"}
	if _, err := calculator.ResolveBaselineUSD(calculator.BaselineMySalary, input, defaultHousehold(), "public", "center", dataset, matrix); err == nil {
		t.Fatal("a salary city whose currency has no FX rate must error")
	}
}

func TestResolveFragmentBaselineDisengagesWithoutAnFxRateForTheSalary(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	dataset.Fx = calculator.FxTable{}
	salary := calculator.CalculatorState{MinRole: calculator.MinRoleInputs{
		BaselineSource:  calculator.BaselineMySalary,
		MyGrossMonthly:  6000,
		MyGrossCurrency: "usd",
		MySalaryCityID:  "jakarta",
	}}
	if _, ready := calculator.ResolveFragmentBaseline(salary, dataset, matrix); ready {
		t.Fatal("a USD salary whose city has no FX rate disengages the baseline")
	}
	salary.MinRole.MyGrossCurrency = "local"
	if _, ready := calculator.ResolveFragmentBaseline(salary, dataset, matrix); ready {
		t.Fatal("a local-currency salary without an FX rate disengages the baseline")
	}
}

func TestInfiniteNegativeTargetDisengages(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	target := calculator.DefaultState()
	target.MinRole.BaselineSource = calculator.BaselineSavingsTarget
	target.MinRole.TargetRaw = "-1e999"
	target.MinRole.DisplayCurrency = "USD"
	if _, ready := calculator.ResolveFragmentBaseline(target, dataset, matrix); ready {
		t.Fatal("a negative infinite savings target must disengage, like any negative target")
	}
}
