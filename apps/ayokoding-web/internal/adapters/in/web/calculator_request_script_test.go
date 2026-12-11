package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestCalculatorRequestScriptIsLoadedAndServed proves the guard that sends one results request per calculator edit ships
// as its own asset: the layout loads it on every page and the asset answers with the bundled script (P8T-20).
func TestCalculatorRequestScriptIsLoadedAndServed(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator").Body.String()
	if !strings.Contains(body, "/assets/js/calculator-request.js") {
		t.Fatal("layout does not load calculator-request.js")
	}
	script := request(t, handler, http.MethodGet, "/assets/js/calculator-request.js")
	if script.Code != http.StatusOK {
		t.Fatalf("GET /assets/js/calculator-request.js = %d, want 200", script.Code)
	}
	if script.Body.Len() == 0 {
		t.Fatal("calculator-request.js is empty")
	}
}
