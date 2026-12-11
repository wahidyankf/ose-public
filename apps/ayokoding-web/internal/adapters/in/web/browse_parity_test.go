package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestBrowseSectionTitlesAreLevelThreeHeadings proves each browse section card names its section in an h3, as the old
// browse grid's shared card title does, so the browse outline is h1, one h3 per section, then the footer's headings
// (P6P-02). Both locales keep the same shape.
func TestBrowseSectionTitlesAreLevelThreeHeadings(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, entryDeps(bilingualSections(), nil)).Handler()
	for _, locale := range []string{"en", "id"} {
		body := request(t, handler, http.MethodGet, "/"+locale+"/browse").Body.String()
		sections := strings.Count(body, "data-browse-section=")
		titles := strings.Count(body, `<h3 class="card-title">`)
		if sections == 0 || titles != sections {
			t.Fatalf("/%s browse has %d sections and %d h3 card titles; each section needs one h3", locale, sections, titles)
		}
	}
}
