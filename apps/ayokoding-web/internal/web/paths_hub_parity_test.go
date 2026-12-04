package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
)

// TestPathsHubCategoryHeadingIsTheOldEyebrow proves the hub's category heading takes the old CategorySection style: a
// 14px semibold uppercase muted label with tracking, not a 1.5rem page heading. Category pages use the flat branch, so
// this rule is hub-only.
func TestPathsHubCategoryHeadingIsTheOldEyebrow(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	block := cssBlock(t, css, "section.paths-category > h2")
	for _, want := range []string{
		"font-size: 0.875rem;", "font-weight: 600;", "letter-spacing: 0.025em;", "text-transform: uppercase;",
		"color: var(--ayk-muted-fg);", "margin: 0;",
	} {
		if !strings.Contains(block, want) {
			t.Fatalf("hub category heading must take the old eyebrow style with %q; rule: %s", want, block)
		}
	}
}

// TestPathsHubStraplineIsScreenReaderOnly proves the hub's category strapline is visually hidden, as the old hub's
// strapline is (sr-only). The category page keeps its visible paragraph.
func TestPathsHubStraplineIsScreenReaderOnly(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en/learn/paths").Body.String()

	if !strings.Contains(body, `<p class="paths-strapline ayk-sr-only">`) {
		t.Fatalf("hub category straplines must be screen-reader only, as the old hub's are")
	}
}

// TestPathsHubArcLabelAndGridsAreTheOldLayout proves the arc label and the arc card list take the old ArcGroup layout:
// text-xs medium label with mt-6, and a mt-2 card list. The old three columns from lg are not restored: at 1280 they
// made both the hub and the category taller (measured), so the grid stays at two columns.
func TestPathsHubArcLabelAndGridsAreTheOldLayout(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	label := cssBlock(t, css, ".paths-category .arc-group > h3")
	for _, want := range []string{"font-size: 0.75rem;", "font-weight: 500;", "margin: 1.5rem 0 0;"} {
		if !strings.Contains(label, want) {
			t.Fatalf("arc label must take the old text-xs mt-6 layout with %q; rule: %s", want, label)
		}
	}

	grid := cssBlock(t, css, ".paths-category .card-grid")
	if !strings.Contains(grid, "margin-top: 0.5rem;") {
		t.Fatalf("arc card list must take the old mt-2; rule: %s", grid)
	}

}
