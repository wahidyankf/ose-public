package web_test

import (
	"net/http"
	"regexp"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// The stylesheet's comments and rule blocks. A rule is its selector list and its declarations; nested at-rules are read
// through their innermost blocks.
var (
	styleComment      = regexp.MustCompile(`(?s)/\*.*?\*/`)
	styleRule         = regexp.MustCompile(`([^{}]+)\{([^{}]*)\}`)
	borderDeclaration = regexp.MustCompile(`(?:^|[;\s])border:([^;]*)`)
)

// draws reports whether a declaration block gives a control a box: a minimum height, or a border that is not zero. The
// block is read in canonical form, so a prettier line wrap never hides a declaration from it.
func draws(declarations string) bool {
	declarations = cssCanonical(declarations)
	if strings.Contains(declarations, "min-height") {
		return true
	}
	for _, match := range borderDeclaration.FindAllStringSubmatch(declarations, -1) {
		if strings.TrimSpace(match[1]) != "0" {
			return true
		}
	}
	return false
}

// TestRegionClearControlIsAnUnderlinedTextButton proves the region's Clear control is the earlier TypeScript site's small underlined text
// button with no box (AYB-102). A shared outline-button rule must not box it: a boxed control is wider than the old text,
// and at tablet width the City field wrapped onto a second row, so the page grew 57 px (P8T-18, the calculator
// filters at 768 px).
func TestRegionClearControlIsAnUnderlinedTextButton(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	sheet := request(t, handler, http.MethodGet, "/assets/css/site.css")
	if sheet.Code != http.StatusOK {
		t.Fatalf("GET /assets/css/site.css = %d, want 200", sheet.Code)
	}
	css := styleComment.ReplaceAllString(sheet.Body.String(), "")
	boxed, textOnly := false, false
	for _, rule := range styleRule.FindAllStringSubmatch(css, -1) {
		selectors, declarations := rule[1], rule[2]
		if !strings.Contains(selectors, "[data-clear-region]") {
			continue
		}
		if draws(declarations) {
			boxed = true
		}
		if cssCanonical(selectors) == "[data-clear-region]" && hasDeclaration(declarations, "text-decoration: underline") {
			textOnly = true
		}
	}
	if boxed {
		t.Fatal("a shared rule boxes the region clear control (min-height or border); it must stay the old text button")
	}
	if !textOnly {
		t.Fatal("the region clear control has no rule of its own that underlines it as a text button")
	}
}
