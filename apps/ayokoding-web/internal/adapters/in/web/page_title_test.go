package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestPageTitleEndsWithSiteName locks D51: every page title is the page's own title followed by " | AyoKoding", and the
// home page in each locale is the bare site name. Each title uses the same word as the page's own heading in its locale.
func TestPageTitleEndsWithSiteName(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	for _, tc := range []struct {
		target string
		title  string
	}{
		{"/en", "AyoKoding"},
		{"/id", "AyoKoding"},
		{"/en/learn/courses/go-basics/learning/hello-world", "Hello World | AyoKoding"},
		{"/id/learn/courses/go-basics/learning/hello-world", "Halo Dunia | AyoKoding"},
		{"/en/tools/cost-of-living-calculator", "Cost of Living Calculator | AyoKoding"},
		{"/id/tools/cost-of-living-calculator", "Kalkulator Biaya Hidup | AyoKoding"},
		{"/en/tools/ai-benchmark", "AI Model Benchmark | AyoKoding"},
		{"/id/tools/ai-benchmark", "Tolok Ukur Model AI | AyoKoding"},
		{"/en/tools", "Tools | AyoKoding"},
		{"/id/tools", "Alat | AyoKoding"},
		{"/en/browse", "Browse | AyoKoding"},
		{"/id/browse", "Jelajahi | AyoKoding"},
		{"/en/learn", "Learn | AyoKoding"},
		{"/id/learn", "Belajar | AyoKoding"},
		{"/en/learn/courses", "Courses | AyoKoding"},
		{"/id/learn/courses", "Kursus | AyoKoding"},
		{"/en/learn/paths", "Paths | AyoKoding"},
		{"/en/search", "Search | AyoKoding"},
		{"/id/search", "Cari | AyoKoding"},
		{"/en/definitely-missing", "Not Found | AyoKoding"},
		{"/id/definitely-missing", "Tidak ditemukan | AyoKoding"},
	} {
		body := request(t, handler, http.MethodGet, tc.target).Body.String()
		want := "<title>" + tc.title + "</title>"
		if !strings.Contains(body, want) {
			t.Fatalf("GET %s misses %q", tc.target, want)
		}
	}
}

// TestServerErrorPageTitleEndsWithSiteName keeps the generic 500 page's English title with the site-name suffix.
func TestServerErrorPageTitleEndsWithSiteName(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps("unavailable-catalog", web.CannedSources)).Handler()
	body := request(t, handler, http.MethodGet, "/en/learn/courses").Body.String()
	if !strings.Contains(body, "<title>Something went wrong | AyoKoding</title>") {
		t.Fatal("500 page misses the suffixed title")
	}
}
