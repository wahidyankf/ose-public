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

// TestCalculatorLandmarks checks that the default cost tab adds no landmark beyond the layout's own seven. Each city
// card's header was a banner-like landmark to the harness, so the cards inflated the count by one per city (P6G-02).
func TestCalculatorLandmarks(t *testing.T) {
	const wantLandmarks = 7
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	recorder := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator")
	if recorder.Code != http.StatusOK {
		t.Fatalf("calculator status = %d, want 200", recorder.Code)
	}
	got := len(landmarkPattern.FindAllString(recorder.Body.String(), -1))
	if got != wantLandmarks {
		t.Fatalf("calculator landmarks = %d, want %d", got, wantLandmarks)
	}
}
