package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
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

// declarationsFor joins the declarations of every rule whose selector list is exactly the given selector.
func declarationsFor(css, selector string) string {
	var out strings.Builder
	for _, rule := range styleRule.FindAllStringSubmatch(css, -1) {
		if strings.TrimSpace(rule[1]) == selector {
			out.WriteString(rule[2])
		}
	}
	return out.String()
}

// TestPrimaryNavLinkHoverChangesColourWithoutUnderline proves the header's primary links change colour on hover and gain
// no underline, as the old header link does (P8T-23, DWT-010). Only the current page keeps its underline. Behaviour: AYB-111.
func TestPrimaryNavLinkHoverChangesColourWithoutUnderline(t *testing.T) {
	css := siteStylesheet(t)
	hover := declarationsFor(css, `[data-shell="header"] nav[aria-label="Primary"] a:hover`)
	if hover == "" {
		t.Fatal("the primary navigation links have no hover rule of their own")
	}
	if strings.Contains(hover, "underline") {
		t.Fatalf("the primary navigation hover rule underlines the link (%q); the old hover changes colour only", hover)
	}
	if !strings.Contains(hover, "color:") {
		t.Fatalf("the primary navigation hover rule does not change the text colour (%q)", hover)
	}
	current := declarationsFor(css, `[data-shell="header"] nav[aria-label="Primary"] a[aria-current="page"]`)
	if !strings.Contains(current, "text-decoration: underline") {
		t.Fatal("the current page's primary navigation link lost its underline")
	}
}
