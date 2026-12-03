package web_test

import (
	"net/http"
	"regexp"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
)

// notFoundLandmarkPattern matches the opening tag of each element with a landmark role: banner, navigation, main,
// complementary, and contentinfo.
var notFoundLandmarkPattern = regexp.MustCompile(`<(header|nav|main|aside|footer)[\s>][^>]*`)

// TestNotFoundLandmarks proves the not-found page has the old page's seven exposed landmarks (P6G-03). The phone
// drawer is hidden, so its navigation is not exposed and is not counted. The failure lists every landmark it renders.
func TestNotFoundLandmarks(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en/learn/courses/not-a-real-parity-page").Body.String()
	var exposed []string
	for _, tag := range notFoundLandmarkPattern.FindAllString(body, -1) {
		if !strings.Contains(tag, `aria-label="Mobile navigation"`) {
			exposed = append(exposed, tag)
		}
	}
	if len(exposed) != 7 {
		t.Fatalf("not-found landmarks = %d, want 7; rendered: %q", len(exposed), exposed)
	}
}

// TestNotFoundPageKeepsTheContentSidebar locks the 404 page of a content route in the old app's shape: the content
// frame with its sidebar, the English heading and sentence, and the usable navigation the not-found contract names.
func TestNotFoundPageKeepsTheContentSidebar(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()

	recorder := request(t, handler, http.MethodGet, "/en/learn/courses/not-a-real-parity-page")
	if recorder.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", recorder.Code)
	}
	body := recorder.Body.String()
	indexes(t, body,
		`lang="en"`,
		`data-sidebar-nav`,
		"Page Not Found",
		"The page you are looking for does not exist or has been moved.",
		`href="/en"`,
		`data-usable-nav`,
		`href="/en/learn/courses"`)
	if strings.Count(body, "<h1>") != 1 {
		t.Fatalf("the not-found page must keep one h1 for its heading")
	}
}

// TestNotFoundPageIsLocalisedInIndonesian keeps the Indonesian heading; the old app's English copy is not copied.
func TestNotFoundPageIsLocalisedInIndonesian(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()

	recorder := request(t, handler, http.MethodGet, "/id/learn/courses/not-a-real-parity-page")
	if recorder.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", recorder.Code)
	}
	indexes(t, recorder.Body.String(), `lang="id"`, "Tidak ditemukan", `data-sidebar-nav`)
}
