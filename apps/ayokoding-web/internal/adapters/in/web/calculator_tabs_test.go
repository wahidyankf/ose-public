package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestCalculatorTabLinksKeepTheSharedInputs checks the rendered tab links of the calculator page: each one is a locale
// prefixed link that carries every shared input in the canonical encoding, and only the cost tab keeps the city
// (AYB-080, P8T-04, EWT-04). Clicking Savings on this page must not reset the region, household, schooling, or area.
func TestCalculatorTabLinksKeepTheSharedInputs(t *testing.T) {
	t.Parallel()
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

// TestCalculatorDrillLinksKeepTheSharedInputs checks the rendered country and city links of the cost table and the back
// link of the city detail (P8T-24). A country link keeps the region and the shared household, school type, and area; a
// city link also carries the city's country; the back link drops only the city. None is a bare ?tab= query.
// TestCalculatorWideTablesAreFocusableLabelledRegions proves each calculator tab's wide table wrapper is a labelled
// region a keyboard reader can focus to scroll (AYB-121, UWT-11): the cost table overflows into an auto-scrolling div
// the keyboard could not reach. The label is localized per tab.
func TestCalculatorWideTablesAreFocusableLabelledRegions(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	for _, route := range []struct{ query, label string }{
		{"tab=cost&gross=5000", "Cost of living table"},
		{"tab=savings&gross=5000", "Savings table"},
		{"tab=min-role&target=3000", "Minimum role table"},
	} {
		body := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator?"+route.query).Body.String()
		if !strings.Contains(body, `class="calc-cost-desktop"`) {
			t.Fatalf("%s: page has no wide-table scroll region", route.query)
		}
		for _, want := range []string{`tabindex="0"`, `role="region"`, `aria-label="` + route.label + `"`} {
			if !strings.Contains(body, want) {
				t.Fatalf("%s: scroll region lacks %s", route.query, want)
			}
		}
	}
	idBody := request(t, handler, http.MethodGet, "/id/tools/cost-of-living-calculator?tab=savings&gross=5000").Body.String()
	if !strings.Contains(idBody, `aria-label="Tabel tabungan"`) {
		t.Fatal("id: savings scroll region lacks its Indonesian label")
	}
}

func TestCalculatorDrillLinksKeepTheSharedInputs(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	const shared = "adults=2&amp;schoolkids=1&amp;schooltype=private&amp;area=rural"
	table := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator?region=asean&adults=2&schoolkids=1&schooltype=private&area=rural")
	if table.Code != http.StatusOK {
		t.Fatalf("calculator status = %d, want 200", table.Code)
	}
	tableBody := table.Body.String()
	for _, link := range []string{
		`href="/en/tools/cost-of-living-calculator?region=asean&amp;country=id&amp;` + shared + `"`,
		`href="/en/tools/cost-of-living-calculator?region=asean&amp;country=id&amp;city=jakarta&amp;` + shared + `"`,
	} {
		if !strings.Contains(tableBody, link) {
			t.Fatalf("cost table must render the drill link %s", link)
		}
	}
	for _, bare := range []string{`href="?tab=cost&amp;country=`, `href="?tab=cost&amp;city=`, `href="?tab=cost&country=`, `href="?tab=cost&city=`} {
		if strings.Contains(tableBody, bare) {
			t.Fatalf("the drill links must not hold the bare query %s", bare)
		}
	}
	detail := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator?region=asean&country=id&city=jakarta&adults=2&schoolkids=1&schooltype=private&area=rural")
	if detail.Code != http.StatusOK {
		t.Fatalf("city detail status = %d, want 200", detail.Code)
	}
	back := `href="/en/tools/cost-of-living-calculator?region=asean&amp;country=id&amp;` + shared + `" data-back-link="true"`
	if !strings.Contains(detail.Body.String(), back) {
		t.Fatalf("the city detail must render the back link %s", back)
	}
}
