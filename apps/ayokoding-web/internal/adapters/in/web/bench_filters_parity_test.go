package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestBenchFilterPanelStacksLikeTheOldFilterPanel proves the AI benchmark filter panel has the old panel's
// structure: a screen-reader-only heading, one column of controls below 40 rem, 44 px selects and reset, and the
// result count inside the panel. The measured filter section was 202 px against the old 316 px at 375, with the
// heading visible (28 px), the controls two to a row, 40 px selects, a 21 px reset link, and the count outside.
func TestBenchFilterPanelStacksLikeTheOldFilterPanel(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()
	page := request(t, handler, http.MethodGet, "/en/tools/ai-benchmark").Body.String()

	start := strings.Index(page, `class="bench-filters"`)
	if start < 0 {
		t.Fatalf("filter panel is not rendered")
	}
	end := strings.Index(page[start:], "</section>")
	if end < 0 {
		t.Fatalf("filter panel is not closed")
	}
	panel := page[start : start+end]
	if !strings.Contains(panel, `id="ai-bench-filter-heading" class="ayk-sr-only"`) {
		t.Fatalf("filter heading must be screen-reader only, as the old panel's is")
	}
	if !strings.Contains(panel, `class="bench-count"`) {
		t.Fatalf("result count must sit inside the filter panel, as the old panel's does")
	}
	if !strings.Contains(panel, `class="bench-reset"`) {
		t.Fatalf("reset must carry the bench-reset class so it takes the 44 px control height")
	}

	controls := cssBlock(t, css, ".bench-filters .bench-controls")
	if !strings.Contains(controls, "display: grid;") || !strings.Contains(controls, "grid-template-columns: minmax(0, 1fr);") {
		t.Fatalf("filter controls must stack in one column below 40 rem like the old grid-cols-1; rule: %s", controls)
	}
	selects := cssBlock(t, css, ".bench-filters .bench-controls select")
	if !strings.Contains(selects, "min-height: 2.75rem;") || !strings.Contains(selects, "width: 100%;") {
		t.Fatalf("filter selects must be full width and 44 px tall like the old h-11; rule: %s", selects)
	}
	reset := cssBlock(t, css, ".bench-filters .bench-reset")
	if !strings.Contains(reset, "min-height: 2.75rem;") {
		t.Fatalf("reset must be 44 px tall like the old h-11 button; rule: %s", reset)
	}
	count := cssBlock(t, css, ".bench-filters .bench-count")
	if !strings.Contains(count, "margin: 0;") {
		t.Fatalf("result count must take the panel gap only; rule: %s", count)
	}
}
