package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestSwapFocusScriptIsLoadedAndServed proves the focus-restoring script after an htmx swap ships as its own asset, the
// layout loads it on every page, and the asset answers with the bundled script (AYB-081, P8T-08).
func TestSwapFocusScriptIsLoadedAndServed(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en/tools/ai-benchmark").Body.String()
	if !strings.Contains(body, "/assets/js/swap-focus.js") {
		t.Fatal("layout does not load swap-focus.js")
	}
	script := request(t, handler, http.MethodGet, "/assets/js/swap-focus.js")
	if script.Code != http.StatusOK {
		t.Fatalf("GET /assets/js/swap-focus.js = %d, want 200", script.Code)
	}
	if script.Body.Len() == 0 {
		t.Fatal("swap-focus.js is empty")
	}
}
