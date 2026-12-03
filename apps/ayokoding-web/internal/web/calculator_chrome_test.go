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

// TestCalculatorMinRoleBaselineRowsMatchTheOldPage checks that the minimum-role baseline keeps the old page's rows: the
// monthly savings target and its currency share one row, and the display currency has its own row below them
// (P6-Fix-Calc, P6P-11). The old page separates these rows by one 16 px row gap.
func TestCalculatorMinRoleBaselineRowsMatchTheOldPage(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	page := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator?tab=min-role&target=3000")
	body := page.Body.String()
	const rowOpen = `<div class="calc-baseline-row">`
	first := strings.Index(body, rowOpen)
	if first < 0 {
		t.Fatal("the minimum-role baseline must group its inputs into calc-baseline-row blocks")
	}
	firstRow := body[first:]
	firstRow = firstRow[:strings.Index(firstRow, "</div>")]
	if !strings.Contains(firstRow, `name="target"`) || !strings.Contains(firstRow, `name="targetcur"`) {
		t.Fatalf("the first baseline row must hold the savings target and its currency, got %q", firstRow)
	}
	rest := body[first+len(firstRow):]
	second := strings.Index(rest, rowOpen)
	if second < 0 {
		t.Fatal("the display currency must have its own calc-baseline-row, as on the old page")
	}
	secondRow := rest[second:]
	secondRow = secondRow[:strings.Index(secondRow, "</div>")]
	if !strings.Contains(secondRow, `name="displaycur"`) || strings.Contains(secondRow, `name="target"`) {
		t.Fatalf("the second baseline row must hold only the display currency, got %q", secondRow)
	}
}
