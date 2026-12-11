package web_test

import (
	"net/http"
	"regexp"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// siteStylesheet returns the served stylesheet with its comments removed, so the rule readers below see only the rules.
func siteStylesheet(t *testing.T) string {
	t.Helper()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	sheet := request(t, handler, http.MethodGet, "/assets/css/site.css")
	if sheet.Code != http.StatusOK {
		t.Fatalf("GET /assets/css/site.css = %d, want 200", sheet.Code)
	}
	return styleComment.ReplaceAllString(sheet.Body.String(), "")
}

// cssWhitespace and cssSeparator normalise a stylesheet fragment before a reader compares it: every run of whitespace
// becomes one space, and each comma and colon is followed by exactly one space. Prettier wraps a comma list such as
// box-shadow over several lines, so a reader that matches the raw text fails on formatting alone (P8T-23).
var (
	cssWhitespace = regexp.MustCompile(`\s+`)
	cssSeparator  = regexp.MustCompile(`\s*([,:])\s*`)
)

// cssCanonical returns a stylesheet fragment in the normalised form cssWhitespace and cssSeparator define.
func cssCanonical(s string) string {
	s = cssWhitespace.ReplaceAllString(s, " ")
	return strings.TrimSpace(cssSeparator.ReplaceAllString(s, "$1 "))
}

// hasDeclaration reports whether the declarations contain the wanted declaration, with both read in canonical form.
func hasDeclaration(declarations, want string) bool {
	return strings.Contains(cssCanonical(declarations), cssCanonical(want))
}

// declarationsFor joins the declarations, in canonical form, of every rule whose selector list is exactly the given
// selector (compared in canonical form too).
func declarationsFor(css, selector string) string {
	var out strings.Builder
	want := cssCanonical(selector)
	for _, rule := range styleRule.FindAllStringSubmatch(css, -1) {
		if cssCanonical(rule[1]) == want {
			out.WriteString(cssCanonical(rule[2]))
			out.WriteString(" ")
		}
	}
	return cssCanonical(out.String())
}

// TestDeclarationReadersIgnoreLineWraps proves the declaration readers match a rule the way prettier writes it: a selector
// list and a comma list wrapped over several lines, and a colon with no space after it. A reformat of the stylesheet must
// never hide a declaration from these readers (P8T-23, DWT-010).
func TestDeclarationReadersIgnoreLineWraps(t *testing.T) {
	t.Parallel()
	css := ".landing-path-grid .card:hover,\n.entry-cards .card:hover {\n  background: var(--ayk-accent);\n  box-shadow:\n" +
		"    0 4px 8px -2px oklch(20% 0.02 75 / 0.08),\n    0 2px 4px -2px oklch(20% 0.02 75 / 0.06);\n}\n" +
		".entry-cards .card {\n  align-content:start;\n}\n"
	hover := declarationsFor(css, ".landing-path-grid .card:hover, .entry-cards .card:hover")
	if !hasDeclaration(hover, "box-shadow: 0 4px 8px -2px oklch(20% 0.02 75 / 0.08)") {
		t.Fatalf("a wrapped box-shadow hides its first layer from the reader (rule %q)", hover)
	}
	if !hasDeclaration(hover, "background: var(--ayk-accent)") {
		t.Fatalf("a wrapped selector list hides its declarations from the reader (rule %q)", hover)
	}
	if !hasDeclaration(declarationsFor(css, ".entry-cards .card"), "align-content: start") {
		t.Fatal("a colon with no space after it hides the declaration from the reader")
	}
	if hasDeclaration(hover, "border: 0") {
		t.Fatal("the reader reports a declaration the rule does not have")
	}
}

// TestPrimaryNavLinkHoverChangesColourWithoutUnderline proves the header's primary links change colour on hover and gain
// no underline, as the old header link does (P8T-23, DWT-010). Only the current page keeps its underline. Behaviour: AYB-111.
func TestPrimaryNavLinkHoverChangesColourWithoutUnderline(t *testing.T) {
	t.Parallel()
	css := siteStylesheet(t)
	hover := declarationsFor(css, `[data-shell="header"] nav[aria-label="Primary"] a:hover`)
	if hover == "" {
		t.Fatal("the primary navigation links have no hover rule of their own")
	}
	if strings.Contains(hover, "underline") {
		t.Fatalf("the primary navigation hover rule underlines the link (%q); the old hover changes colour only", hover)
	}
	if !hasDeclaration(hover, "color:") {
		t.Fatalf("the primary navigation hover rule does not change the text colour (%q)", hover)
	}
	current := declarationsFor(css, `[data-shell="header"] nav[aria-label="Primary"] a[aria-current="page"]`)
	if !hasDeclaration(current, "text-decoration: underline") {
		t.Fatal("the current page's primary navigation link lost its underline")
	}
}
