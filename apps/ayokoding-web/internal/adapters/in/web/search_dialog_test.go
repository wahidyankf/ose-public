package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestSearchDialogAnnouncesResultsPolitely proves the search dialog carries a polite, atomic status region whose
// localised result messages are rendered as data attributes in each locale (the script sets the text from them).
func TestSearchDialogAnnouncesResultsPolitely(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	cases := map[string][]string{
		"/en": {
			`role="status"`,
			`aria-live="polite"`,
			`aria-atomic="true"`,
			`data-search-status`,
			`data-search-status-none="No results found"`,
			`data-search-status-one="1 result"`,
			`data-search-status-many="{count} results"`,
		},
		"/id": {
			`role="status"`,
			`aria-live="polite"`,
			`aria-atomic="true"`,
			`data-search-status`,
			`data-search-status-none="Tidak ada hasil"`,
			`data-search-status-one="1 hasil"`,
			`data-search-status-many="{count} hasil"`,
		},
	}
	for path, markers := range cases {
		body := request(t, handler, http.MethodGet, path).Body.String()
		for _, marker := range markers {
			if !strings.Contains(body, marker) {
				t.Fatalf("%s search dialog misses %q", path, marker)
			}
		}
	}
}

// TestSearchDialogScriptIsServedFromItsOwnAsset proves the dialog behaviour ships as the search-dialog script the
// layout references, and that the inline layout script no longer carries the search code.
func TestSearchDialogScriptIsServedFromItsOwnAsset(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en").Body.String()
	if !strings.Contains(body, "/assets/js/search-dialog.js") {
		t.Fatal("layout does not reference search-dialog.js")
	}
	if strings.Contains(body, "lastSearchOpener") {
		t.Fatal("inline layout script still carries the search dialog code")
	}
	if !strings.Contains(body, `id="mobile-nav"`) {
		t.Fatal("layout lost the mobile navigation sheet the inline script still drives")
	}
	script := request(t, handler, http.MethodGet, "/assets/js/search-dialog.js")
	if script.Code != http.StatusOK {
		t.Fatalf("GET /assets/js/search-dialog.js = %d, want 200", script.Code)
	}
	if script.Body.Len() == 0 {
		t.Fatal("search-dialog.js is empty")
	}
}
