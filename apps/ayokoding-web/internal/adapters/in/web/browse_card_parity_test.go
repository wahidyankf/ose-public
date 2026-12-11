package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestBrowseCardsTakeTheOldCardHeights proves the browse cards take the old shadcn card's stack: a 6 px step between the
// title and the description (space-y-1.5), and a 28 px title line (text-lg). With the shared 8 px gap and 18 px title line
// the browse list measured 16 px shorter than the old list at 375 (en 903 against 919; id 1003 against 1027): two cards at
// 8 px each. The browse rules are their own selectors so the landing path grid keeps its values.
func TestBrowseCardsTakeTheOldCardHeights(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	card := cssBlock(t, css, ".entry-cards .card")
	if !strings.Contains(card, "gap: 0.375rem;") {
		t.Fatalf("browse card must take the old 6 px header step; rule: %s", card)
	}
	title := cssBlock(t, css, ".entry-cards .card-title")
	if !strings.Contains(title, "line-height: 1.75rem;") {
		t.Fatalf("browse card title must take the old text-lg 28 px line; rule: %s", title)
	}
}
