package web_test

import (
	"net/http"
	"regexp"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// notFoundLandmarkPattern matches the opening tag of each element with a landmark role: banner, navigation, main,
// complementary, and contentinfo.
var notFoundLandmarkPattern = regexp.MustCompile(`<(header|nav|main|aside|footer)[\s>][^>]*`)

// TestNotFoundLandmarks proves the not-found page has the old page's seven exposed landmarks (P6G-03). The phone
// drawer is hidden, so its navigation is not exposed and is not counted. The failure lists every landmark it renders.
func TestNotFoundLandmarks(t *testing.T) {
	t.Parallel()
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

// TestNotFoundPageKeepsTheContentSidebar locks the 404 page of a content route in the earlier TypeScript site's shape: the content
// frame with its sidebar, the English heading and sentence, and the usable navigation the not-found contract names.
func TestNotFoundPageKeepsTheContentSidebar(t *testing.T) {
	t.Parallel()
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
}

// notFoundHeadingPattern matches the opening tag of each heading.
var notFoundHeadingPattern = regexp.MustCompile(`<(h[1-6])[\s>][^>]*`)

// TestNotFoundHeadings proves the not-found page has the old page's heading outline (P6G-03): the page's own heading and
// the four footer column headings, all at level two, as the old not-found page renders them (its h2 and the footer's
// four h2s). The hidden phone drawer's title and the hidden search dialog's title are not exposed, so they are not
// counted; the earlier TypeScript site mounts its dialog title only when the dialog opens.
func TestNotFoundHeadings(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en/learn/courses/not-a-real-parity-page").Body.String()
	var outline []string
	for _, tag := range notFoundHeadingPattern.FindAllString(body, -1) {
		if strings.Contains(tag, "data-nav-title") || strings.Contains(tag, "data-search-title") {
			continue
		}
		outline = append(outline, notFoundHeadingPattern.FindStringSubmatch(tag)[1])
	}
	want := []string{"h2", "h2", "h2", "h2", "h2"}
	if strings.Join(outline, ",") != strings.Join(want, ",") {
		t.Fatalf("not-found heading outline = %v, want %v", outline, want)
	}
}

// TestNotFoundPageIsLocalisedInIndonesian keeps the Indonesian heading; the earlier TypeScript site's English copy is not copied.
func TestNotFoundPageIsLocalisedInIndonesian(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()

	recorder := request(t, handler, http.MethodGet, "/id/learn/courses/not-a-real-parity-page")
	if recorder.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", recorder.Code)
	}
	indexes(t, recorder.Body.String(), `lang="id"`, "Tidak ditemukan", `data-sidebar-nav`)
}

// TestNotFoundPageExplainsInBothLocales proves the not-found page carries its explanatory sentence in both locales
// (AYB-118, R2-03): the Indonesian page had only its heading, while the old page renders the sentence in both locales
// (P6P-03).
func TestNotFoundPageExplainsInBothLocales(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	for _, locale := range []string{"en", "id"} {
		body := request(t, handler, http.MethodGet, "/"+locale+"/learn/courses/not-a-real-parity-page").Body.String()
		if !strings.Contains(body, "<p>The page you are looking for does not exist or has been moved.</p>") {
			t.Fatalf("%s: not-found page lacks the explanatory sentence", locale)
		}
	}
}
