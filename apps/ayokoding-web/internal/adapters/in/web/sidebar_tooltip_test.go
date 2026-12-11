package web_test

import (
	"net/http"
	"regexp"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// sidebarLinkElement matches one sidebar link: its attributes and its visible label.
var sidebarLinkElement = regexp.MustCompile(`<a ([^>]*)>([^<]*)</a>`)

// TestSidebarLinksCarryTheirFullLabelAsTooltip locks S-02 (EWT-19): the sidebar clips a long label silently, so each link
// carries its full label as its title, and the tooltip adds no accessible name of its own (the old tree's title={node.title}).
func TestSidebarLinksCarryTheirFullLabelAsTooltip(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en/learn/courses/go-basics/learning/hello-world").Body.String()
	start := strings.Index(body, "<aside data-sidebar-nav")
	if start < 0 {
		t.Fatal("the lesson page has no sidebar")
	}
	end := strings.Index(body[start:], "</aside>")
	if end < 0 {
		t.Fatal("the sidebar is not closed")
	}
	sidebar := body[start : start+end]
	links := sidebarLinkElement.FindAllStringSubmatch(sidebar, -1)
	if len(links) < 3 {
		t.Fatalf("the sidebar holds %d links, want the course tree", len(links))
	}
	for _, link := range links {
		attrs, label := link[1], link[2]
		if !strings.Contains(attrs, ` title="`+label+`"`) {
			t.Fatalf("sidebar link %q must carry its full label as its title: %q", label, attrs)
		}
		if strings.Contains(attrs, "aria-label") {
			t.Fatalf("sidebar link %q must keep its label as its accessible name, got %q", label, attrs)
		}
	}
}
