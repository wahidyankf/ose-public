package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestCalculatorShowsAVeryLargeSalaryInFullDigits pins the rendered page for a salary beyond the 64-bit integer range
// (AYB-109, EWT-17, P8T-21). The input shows the digits, the annual gross line prints every digit, and the canonical
// address keeps the digits too. None of the page shows an exponent or the saturated 9,223,372,036,854,775,807.
func TestCalculatorShowsAVeryLargeSalaryInFullDigits(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	page := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator?tab=savings&gross=99999999999999999999")
	if page.Code != http.StatusOK {
		t.Fatalf("calculator status = %d, want 200", page.Code)
	}
	body := flatMarkup(page.Body.String())
	for _, want := range []string{
		`id="gross-salary-input" type="number" min="0" name="gross" value="100000000000000000000"`,
		`1,200,000,000,000,000,000,000 USD`,
		`gross=100000000000000000000`,
	} {
		if !strings.Contains(body, want) {
			t.Fatalf("calculator page must contain %s", want)
		}
	}
	for _, bad := range []string{"1e+20", "1e+21", "9,223,372,036,854,775,807", "9223372036854775807"} {
		if strings.Contains(body, bad) {
			t.Fatalf("calculator page must not show %s", bad)
		}
	}
}

// flatMarkup folds every run of whitespace to one space. Prettier wraps a long tag's attributes across lines, and the
// whitespace between attributes is not part of the markup contract, so the attribute checks compare the folded body.
func flatMarkup(s string) string {
	return strings.Join(strings.Fields(s), " ")
}

// TestCalculatorSavingsInputStartsEmptyWithoutASalary pins the rendered Savings tab for an unset salary (AYB-107, P8T-20):
// the field is empty and the address carries no gross salary.
func TestCalculatorSavingsInputStartsEmptyWithoutASalary(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	page := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator?tab=savings")
	if page.Code != http.StatusOK {
		t.Fatalf("calculator status = %d, want 200", page.Code)
	}
	body := flatMarkup(page.Body.String())
	if !strings.Contains(body, `id="gross-salary-input" type="number" min="0" name="gross" value=""`) {
		t.Fatal("the Savings tab must render an empty gross salary input when no salary is entered")
	}
	if strings.Contains(body, "gross=0") {
		t.Fatal("the address must not carry a zero gross salary")
	}
}
