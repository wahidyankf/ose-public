package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
)

// TestCalculatorTabLinksKeepTheSharedInputs checks the rendered tab links of the calculator page: each one is a locale
// prefixed link that carries every shared input in the canonical encoding, and only the cost tab keeps the city
// (AYB-080, P8T-04, EWT-04). Clicking Savings on this page must not reset the region, household, schooling, or area.
func TestCalculatorTabLinksKeepTheSharedInputs(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	page := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator?region=europe&country=de&city=berlin&adults=2&schoolkids=1&schooltype=private&area=rural")
	if page.Code != http.StatusOK {
		t.Fatalf("calculator status = %d, want 200", page.Code)
	}
	body := page.Body.String()
	const shared = "region=europe&amp;country=de&amp;adults=2&amp;schoolkids=1&amp;schooltype=private&amp;area=rural"
	for _, link := range []string{
		`href="/en/tools/cost-of-living-calculator?region=europe&amp;country=de&amp;city=berlin&amp;adults=2&amp;schoolkids=1&amp;schooltype=private&amp;area=rural"`,
		`href="/en/tools/cost-of-living-calculator?tab=savings&amp;` + shared + `"`,
		`href="/en/tools/cost-of-living-calculator?tab=min-role&amp;` + shared + `"`,
	} {
		if !strings.Contains(body, link) {
			t.Fatalf("calculator page must render the tab link %s", link)
		}
	}
	nav := body[strings.Index(body, `<nav class="calc-tabs"`):]
	nav = nav[:strings.Index(nav, "</nav>")]
	if strings.Contains(nav, `href="?tab=`) {
		t.Fatal("the tab navigation must not hold bare ?tab= queries that drop the shared inputs")
	}
}
