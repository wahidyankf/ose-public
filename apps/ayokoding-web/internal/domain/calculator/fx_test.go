package calculator_test

import (
	"math"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

func TestFmtCurrencyWithoutCodeReturnsBareNumber(t *testing.T) {
	t.Parallel()
	if got := calculator.FmtCurrency(5500, ""); got != "5,500" {
		t.Fatalf("FmtCurrency without code = %q, want %q", got, "5,500")
	}
	if got := calculator.FmtCurrency(5500, "SGD"); got != "SGD 5,500" {
		t.Fatalf("FmtCurrency with code = %q, want %q", got, "SGD 5,500")
	}
}

func TestFmtDualCurrencyRendersBothAmounts(t *testing.T) {
	t.Parallel()
	if got := calculator.FmtDualCurrency(5500, "SGD", 100); got != "SGD 5,500 / $100" {
		t.Fatalf("FmtDualCurrency = %q, want %q", got, "SGD 5,500 / $100")
	}
}

// TestFmtNumWritesEveryFiniteNumberInFullDigits pins EWT-17 (P8T-21): a value beyond the 64-bit integer range is written in
// full, as the old page's toLocaleString writes it, and never saturates to 9,223,372,036,854,775,807.
func TestFmtNumWritesEveryFiniteNumberInFullDigits(t *testing.T) {
	t.Parallel()
	cases := map[float64]string{
		0:       "0",
		5500:    "5,500",
		-5500:   "-5,500",
		1e20:    "100,000,000,000,000,000,000",
		1.2e21:  "1,200,000,000,000,000,000,000",
		-1e20:   "-100,000,000,000,000,000,000",
		0.5:     "1",
		2.5:     "3",
		-2.5:    "-3",
		1234.4:  "1,234",
		99999.5: "100,000",
	}
	for input, want := range cases {
		if got := calculator.FmtNum(input); got != want {
			t.Errorf("FmtNum(%v) = %q, want %q", input, got, want)
		}
	}
}

// TestFmtNumWritesTheLargestFiniteNumberWithoutSaturating checks the extreme case: the largest float64 keeps all 309
// digits of its shortest decimal form.
func TestFmtNumWritesTheLargestFiniteNumberWithoutSaturating(t *testing.T) {
	t.Parallel()
	got := calculator.FmtNum(math.MaxFloat64)
	digits := strings.ReplaceAll(got, ",", "")
	if len(digits) != 309 || !strings.HasPrefix(digits, "17976931348623157") {
		t.Fatalf("FmtNum(MaxFloat64) = %q, want 309 digits starting 17976931348623157", got)
	}
}

// TestFmtNumNeverPrintsANonFiniteAsANumber mirrors the old runtime's rendering of the non-finite values: NaN and the
// infinities are named, never printed as a figure.
func TestFmtNumNeverPrintsANonFiniteAsANumber(t *testing.T) {
	t.Parallel()
	if got := calculator.FmtNum(math.NaN()); got != "NaN" {
		t.Fatalf("FmtNum(NaN) = %q, want NaN", got)
	}
	if got := calculator.FmtNum(math.Inf(1)); got != "∞" {
		t.Fatalf("FmtNum(+Inf) = %q, want ∞", got)
	}
	if got := calculator.FmtNum(math.Inf(-1)); got != "-∞" {
		t.Fatalf("FmtNum(-Inf) = %q, want -∞", got)
	}
}

// TestCalculatorEncodeKeepsALargeSalaryAsDigits pins the canonical URL: the encoder writes the digits of a salary beyond
// the 64-bit range, not the saturated 9223372036854775807 that an int64 conversion would produce.
func TestCalculatorEncodeKeepsALargeSalaryAsDigits(t *testing.T) {
	t.Parallel()
	dataset, _ := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "tab=savings&gross=99999999999999999999")
	encoded := calculator.EncodeState(state)
	if !strings.Contains(encoded, "gross=100000000000000000000") {
		t.Fatalf("EncodeState = %q, want the digits gross=100000000000000000000", encoded)
	}
}
