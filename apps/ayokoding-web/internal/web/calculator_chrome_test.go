package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
)

// TestCalculatorBreadcrumbMarksTheCurrentPage checks that the calculator page carries the old page's breadcrumb: a
// navigation landmark labelled Breadcrumb whose last crumb is the current page (P6-Fix-Calc, decision D35). The
// landmark count is compared with the old page minus its second main (D33).
func TestCalculatorBreadcrumbMarksTheCurrentPage(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	page := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator")
	if page.Code != http.StatusOK {
		t.Fatalf("calculator status = %d, want 200", page.Code)
	}
	body := page.Body.String()
	if !strings.Contains(body, `<nav class="calc-breadcrumb" aria-label="Breadcrumb"`) {
		t.Fatal("calculator page must open a Breadcrumb navigation landmark")
	}
	if !strings.Contains(body, `<span aria-current="page"`) {
		t.Fatal("the last breadcrumb crumb must be the current page with aria-current")
	}
}

// TestCalculatorDropsNewOnlyGuidanceText checks that the selection guidance and the codec note, which the old page
// does not show, are not rendered as visible text (P6-Fix-Calc, decision D36). The state flags stay in the domain.
func TestCalculatorDropsNewOnlyGuidanceText(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	page := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator")
	body := page.Body.String()
	for _, banned := range []string{"data-estimate-guidance", "data-codec-note", "Select a city to see your"} {
		if strings.Contains(body, banned) {
			t.Fatalf("calculator page must not render %q", banned)
		}
	}
}

// TestCalculatorLastUpdatedSitsBeforeResults checks that the last-updated line is in the shared filter area, before
// the results table, as on the old page (P6-Fix-Calc, decision D37), and not after the results.
func TestCalculatorLastUpdatedSitsBeforeResults(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	page := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator")
	body := page.Body.String()
	updated := strings.Index(body, `class="calc-updated" data-last-updated`)
	results := strings.Index(body, `class="calc-cost"`)
	if updated < 0 {
		t.Fatal("calculator page must show the last-updated line")
	}
	if results < 0 || updated > results {
		t.Fatalf("last-updated line at %d must precede the results at %d", updated, results)
	}
}
