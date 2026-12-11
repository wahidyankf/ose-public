package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestCourseWithNoPageInTheLocaleAnswersTheLocalizedNotFound proves a course with no published page in a locale has no
// landing there: the locale answers its localized 404, with no-store like every other 404. The fixture course "web" has
// English pages only; "go-basics" has Indonesian pages and keeps its landing.
func TestCourseWithNoPageInTheLocaleAnswersTheLocalizedNotFound(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, web.SeedFixtureDeps(web.FixtureParity, web.CannedSources)).Handler()

	missing := request(t, handler, http.MethodGet, "/id/learn/courses/web")
	if missing.Code != http.StatusNotFound {
		t.Fatalf("Indonesian landing of a course with no Indonesian page = %d, want 404", missing.Code)
	}
	body := missing.Body.String()
	for _, want := range []string{`lang="id"`, "<h2>Tidak ditemukan</h2>"} {
		if !strings.Contains(body, want) {
			t.Fatalf("localized not-found page misses %q", want)
		}
	}
	if cache := missing.Header().Get("Cache-Control"); cache != "no-store" {
		t.Fatalf("Cache-Control = %q, want no-store", cache)
	}

	present := request(t, handler, http.MethodGet, "/id/learn/courses/go-basics")
	if present.Code != http.StatusOK {
		t.Fatalf("Indonesian landing of a course with Indonesian pages = %d, want 200", present.Code)
	}
}

// TestSitemapListsOnlyCourseLandingsWithAPageInTheLocale proves the sitemap lists a course landing in a locale only when
// the course has a published page there, and still lists the locale's Learn home, catalog, and paths.
func TestSitemapListsOnlyCourseLandingsWithAPageInTheLocale(t *testing.T) {
	t.Parallel()
	recorder := request(t, web.NewServer(web.Config{Port: web.DefaultPort, SiteURL: "https://example.test"}, web.SeedFixtureDeps(web.FixtureParity, web.CannedSources)).Handler(), http.MethodGet, "/sitemap.xml")
	if recorder.Code != http.StatusOK {
		t.Fatalf("sitemap status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	for _, want := range []string{
		"<loc>https://example.test/en/learn/courses/web</loc>",
		"<loc>https://example.test/id/learn/courses/go-basics</loc>",
		"<loc>https://example.test/id/learn</loc>",
		"<loc>https://example.test/id/learn/courses</loc>",
		"<loc>https://example.test/id/learn/paths</loc>",
	} {
		if !strings.Contains(body, want) {
			t.Fatalf("sitemap misses %q", want)
		}
	}
	if strings.Contains(body, "<loc>https://example.test/id/learn/courses/web</loc>") {
		t.Fatal("sitemap lists the Indonesian landing of a course with no Indonesian page")
	}
}
