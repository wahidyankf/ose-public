package web_test

import (
	"net/http"
	"regexp"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
)

// landmarkPattern matches the elements the design-parity harness counts as landmarks (its readStructure selector):
// the header, nav, main, aside, and footer tags, and the explicit landmark roles.
var landmarkPattern = regexp.MustCompile(`<(header|nav|main|aside|footer)[\s>]|role="(banner|navigation|main|complementary|contentinfo|search|region)"`)

// TestCalculatorLandmarks checks that each calculator tab adds no landmark beyond the layout's own. Each city
// card's header was a banner-like landmark to the harness, so the cards inflated the count by one per city (P6G-02).
// The old page also nests a second main inside the layout's main, which is invalid HTML; the new page keeps one main,
// The new page has one main but adds the calculator tab list as a navigation landmark; the old tab list is not one.
// The expected count is the old count of seven, with that tab nav as the one accepted difference (decision D33).
//
// The savings and minimum-role tabs render one card per city, so a card header written as a header tag would add one
// landmark per card. The card head is a div, which carries no landmark role (P6-Fix-Calc).
func TestCalculatorLandmarks(t *testing.T) {
	const wantLandmarks = 7
	tabs := []string{
		"/en/tools/cost-of-living-calculator",
		"/en/tools/cost-of-living-calculator?tab=savings&gross=3000",
		"/en/tools/cost-of-living-calculator?tab=min-role&target=3000",
	}
	for _, path := range tabs {
		t.Run(path, func(t *testing.T) {
			handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
			recorder := request(t, handler, http.MethodGet, path)
			if recorder.Code != http.StatusOK {
				t.Fatalf("calculator status = %d, want 200", recorder.Code)
			}
			got := len(landmarkPattern.FindAllString(exposedMarkup(recorder.Body.String()), -1))
			if got != wantLandmarks {
				t.Fatalf("calculator landmarks = %d, want %d", got, wantLandmarks)
			}
		})
	}
}
