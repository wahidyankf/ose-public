package web_test

import (
	"fmt"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// discoveryOrigin is the placeholder origin the discovery tests configure. It is a local address, never a production
// host.
const discoveryOrigin = "http://localhost:3102"

// lessonDate is the frontmatter date the canned hello-world lesson carries, in UTC.
var lessonDate = time.Date(2025, 3, 16, 0, 20, 0, 0, time.UTC)

// configuredHandler serves the parity fixture under the placeholder origin.
func configuredHandler() http.Handler {
	return web.NewServer(web.Config{Port: 3102, SiteURL: discoveryOrigin}, fixtureDeps()).Handler()
}

// TestSitemapListsEveryRouteClassUnderConfiguredOrigin locks the route classes of the sitemap: both locale roots, the
// browse and tools indexes with both tool pages, the catalog, a course landing, a path landing, and a lesson, each under
// the configured origin.
func TestSitemapListsEveryRouteClassUnderConfiguredOrigin(t *testing.T) {
	t.Parallel()
	recorder := request(t, configuredHandler(), http.MethodGet, "/sitemap.xml")
	if recorder.Code != http.StatusOK {
		t.Fatalf("sitemap status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	for _, route := range []string{
		"/en", "/id", "/en/browse", "/id/browse", "/en/tools", "/id/tools",
		"/en/tools/ai-benchmark", "/en/tools/cost-of-living-calculator",
		"/en/learn/courses", "/en/learn/courses/go-basics", "/en/learn/paths/backend-id",
		"/en/learn/courses/go-basics/learning/hello-world",
	} {
		if !strings.Contains(body, "<loc>"+discoveryOrigin+route+"</loc>") {
			t.Fatalf("sitemap misses %s under the configured origin", route)
		}
	}
	if strings.Contains(body, "ayokoding.example") || strings.Contains(body, "www.ayokoding.com") {
		t.Fatal("sitemap names a hard-coded origin instead of the configured one")
	}
}

// TestSitemapEntriesCarryDateAndSitemapPriority locks the sitemap.ts fields: a dated page carries its lastmod, every
// entry is weekly, and a page is 0.6.
func TestSitemapEntriesCarryDateAndSitemapPriority(t *testing.T) {
	t.Parallel()
	body := request(t, configuredHandler(), http.MethodGet, "/sitemap.xml").Body.String()
	want := "<loc>" + discoveryOrigin + "/en/learn/courses/go-basics/learning/hello-world</loc>" +
		"<lastmod>2025-03-16T00:20:00Z</lastmod><changefreq>weekly</changefreq><priority>0.6</priority>"
	if !strings.Contains(body, want) {
		t.Fatalf("sitemap entry for the dated lesson misses %q", want)
	}
}

// TestSitemapFailsLoudlyOverProtocolLimit locks the size rule with a synthetic oversized catalog: a sitemap that would
// list more than 50,000 URLs answers the generic server error instead of an invalid file.
func TestSitemapFailsLoudlyOverProtocolLimit(t *testing.T) {
	t.Parallel()
	deps := fixtureDeps()
	pages := make([]content.Page, 0, 50001)
	for index := range 50001 {
		pages = append(pages, content.Page{
			Locale: "en", Course: "bulk", Slug: fmt.Sprintf("page-%05d", index),
			Title: fmt.Sprintf("Page %d", index), Description: "Synthetic", Section: "bulk", SectionTitle: "Bulk",
			BodyHTML: "<p>Synthetic.</p>",
		})
	}
	deps.Content = content.NewFakeStore(pages)
	handler := web.NewServer(web.Config{Port: 3102, SiteURL: discoveryOrigin}, deps).Handler()
	recorder := request(t, handler, http.MethodGet, "/sitemap.xml")
	if recorder.Code != http.StatusInternalServerError {
		t.Fatalf("oversized sitemap status = %d, want 500 (fail loudly, never an invalid file)", recorder.Code)
	}
	if strings.Contains(recorder.Body.String(), "<urlset") {
		t.Fatal("oversized sitemap must not serve a sitemap document")
	}
}

// TestFeedLinksUseConfiguredOriginAndCarryDates locks the feed: a channel link and an atom self link under the origin,
// each entry's link under the origin, CDATA titles, and the lesson's pubDate from its frontmatter date.
func TestFeedLinksUseConfiguredOriginAndCarryDates(t *testing.T) {
	t.Parallel()
	body := request(t, configuredHandler(), http.MethodGet, "/feed.xml").Body.String()
	for _, marker := range []string{
		`<atom:link href="` + discoveryOrigin + `/feed.xml" rel="self"`,
		"<link>" + discoveryOrigin + "/en</link>",
		"<link>" + discoveryOrigin + "/en/learn/courses/go-basics/learning/hello-world</link>",
		"<title><![CDATA[Hello World]]></title>",
		"<description><![CDATA[First program]]></description>",
		"<pubDate>" + lessonDate.Format("Mon, 02 Jan 2006 15:04:05 GMT") + "</pubDate>",
	} {
		if !strings.Contains(body, marker) {
			t.Fatalf("feed misses %q", marker)
		}
	}
	if strings.Contains(body, "ayokoding.example") {
		t.Fatal("feed names a hard-coded origin")
	}
}

// TestRobotsNamesAbsoluteSitemapUnderConfiguredOrigin locks the robots sitemap line: it is the absolute sitemap URL of
// the configured origin, on a line of its own.
func TestRobotsNamesAbsoluteSitemapUnderConfiguredOrigin(t *testing.T) {
	t.Parallel()
	body := request(t, configuredHandler(), http.MethodGet, "/robots.txt").Body.String()
	found := false
	for line := range strings.SplitSeq(body, "\n") {
		if line == "Sitemap: "+discoveryOrigin+"/sitemap.xml" {
			found = true
		}
	}
	if !found {
		t.Fatalf("robots misses the absolute sitemap line for the configured origin; body %q", body)
	}
}

// TestCanonicalAndAlternateLinksUseConfiguredOrigin locks the head links: the canonical URL of a lesson and the
// alternate link to the other locale are built from the configured origin.
func TestCanonicalAndAlternateLinksUseConfiguredOrigin(t *testing.T) {
	t.Parallel()
	body := request(t, configuredHandler(), http.MethodGet, "/en/learn/courses/go-basics/learning/hello-world").Body.String()
	for _, marker := range []string{
		`<link rel="canonical" href="` + discoveryOrigin + `/en/learn/courses/go-basics/learning/hello-world" />`,
		`hreflang="id" href="` + discoveryOrigin + `/id"`,
	} {
		if !strings.Contains(body, marker) {
			t.Fatalf("lesson head misses %q", marker)
		}
	}
}

// TestDefaultOriginWhenNoneConfigured locks the default: a server built without an origin uses the public one.
func TestDefaultOriginWhenNoneConfigured(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/robots.txt").Body.String()
	if !strings.Contains(body, "Sitemap: https://www.ayokoding.com/sitemap.xml") {
		t.Fatalf("robots with no configured origin misses the public sitemap line; body %q", body)
	}
}

// TestSitemapAndFeedReadTheContentTree locks that a page held only by the content tree is listed: the sitemap and the
// feed read the tree, not the catalog alone.
func TestSitemapAndFeedReadTheContentTree(t *testing.T) {
	t.Parallel()
	deps := fixtureDeps()
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "about", Title: "About", Description: "Off catalog", BodyHTML: "<p>About.</p>"},
	})
	handler := web.NewServer(web.Config{Port: 3102, SiteURL: discoveryOrigin}, deps).Handler()
	if body := request(t, handler, http.MethodGet, "/sitemap.xml").Body.String(); !strings.Contains(body, "<loc>"+discoveryOrigin+"/en/about</loc>") {
		t.Fatal("sitemap misses a page that only the content tree holds")
	}
	if body := request(t, handler, http.MethodGet, "/feed.xml").Body.String(); !strings.Contains(body, "<link>"+discoveryOrigin+"/en/about</link>") {
		t.Fatal("feed misses a page that only the content tree holds")
	}
}

// TestSitemapFailsLoudlyOverByteLimit locks the 50 MB rule with one page whose route alone exceeds the limit: the sitemap
// answers the generic server error instead of an oversized file.
func TestSitemapFailsLoudlyOverByteLimit(t *testing.T) {
	t.Parallel()
	deps := fixtureDeps()
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Course: "bulk", Slug: strings.Repeat("s", 50<<20), Title: "Huge", Description: "Synthetic", Section: "bulk", SectionTitle: "Bulk", BodyHTML: "<p>Synthetic.</p>"},
	})
	handler := web.NewServer(web.Config{Port: 3102, SiteURL: discoveryOrigin}, deps).Handler()
	recorder := request(t, handler, http.MethodGet, "/sitemap.xml")
	if recorder.Code != http.StatusInternalServerError {
		t.Fatalf("oversized sitemap status = %d, want 500 (fail loudly, never an oversized file)", recorder.Code)
	}
}

// TestSitemapWithoutCourseCatalogStillListsContentTree locks that a server with no course-path store still serves the
// sitemap and lists the content tree and the static routes.
func TestSitemapWithoutCourseCatalogStillListsContentTree(t *testing.T) {
	t.Parallel()
	deps := fixtureDeps()
	deps.Paths = nil
	handler := web.NewServer(web.Config{Port: 3102, SiteURL: discoveryOrigin}, deps).Handler()
	recorder := request(t, handler, http.MethodGet, "/sitemap.xml")
	if recorder.Code != http.StatusOK {
		t.Fatalf("sitemap without a course catalog status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	for _, marker := range []string{"<loc>" + discoveryOrigin + "/en/learn/courses</loc>", "<loc>" + discoveryOrigin + "/en/learn/courses/go-basics/learning/hello-world</loc>"} {
		if !strings.Contains(body, marker) {
			t.Fatalf("sitemap without a course catalog misses %q", marker)
		}
	}
}
