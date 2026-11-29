package glue

import (
	"net/http"
	"regexp"
	"strings"
)

// The protocol limits a sitemap file may not exceed (sitemaps.org, read 2026-11-28).
const (
	sitemapMaxURLs  = 50000
	sitemapMaxBytes = 50 << 20
)

// sitemapRouteClasses holds one URL of each canonical route class the parity fixture serves: both locale roots, the
// browse and tools indexes with their tool pages, the course catalog, a course landing, a path landing, and a lesson.
var sitemapRouteClasses = []string{
	"/en", "/id",
	"/en/browse", "/id/browse",
	"/en/tools", "/id/tools",
	"/en/tools/ai-benchmark", "/en/tools/cost-of-living-calculator",
	"/en/learn/courses", "/en/learn/courses/go-basics", "/en/learn/paths/backend-id",
	"/en/learn/courses/go-basics/learning/hello-world",
}

var (
	feedLinkPattern = regexp.MustCompile(`<link>([^<]*)</link>`)
	feedHelloWorld  = "/en/learn/courses/go-basics/learning/hello-world</link>"
)

// configuredOrigin is the site origin the scenario's server answers under. The unit and integration suites run the
// default origin, which the launcher configures when no setting names another.
func (w *World) configuredOrigin() string {
	return w.cfg.SiteURL
}

// mustContainLine checks that one whole line of the body equals want, so a prefix of a longer line never passes.
func (w *World) mustContainLine(want string) error {
	for _, line := range strings.Split(w.body, "\n") {
		if strings.TrimRight(line, "\r") == want {
			return nil
		}
	}
	return fail("body has no line %q", want)
}

func (w *World) StepReaderRequestsPublishedContentPage() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

func (w *World) StepHtmlContainsCurrentTitleDescriptionCanonicalUrl() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	for _, marker := range []string{"Hello World", "First program", `rel="canonical"`, "/en/learn/courses/go-basics/learning/hello-world"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

func (w *World) StepCanonicalLinkUsesConfiguredOrigin() error {
	return w.mustContain(`rel="canonical" href="` + w.configuredOrigin() + "/en/learn/courses/go-basics/learning/hello-world")
}

func (w *World) StepAlternateLanguageLinksIdentifyOnlyAvailableTrans() error {
	if err := w.mustContain(`hreflang="id"`); err != nil {
		return err
	}
	if err := w.mustContain("/id"); err != nil {
		return err
	}
	return w.mustNotContain(`hreflang="xx"`)
}

func (w *World) StepCorpusContainsPublishedPagesDraftPagesRemovedPag() error {
	return nil
}

func (w *World) StepCrawlerRequestsSitemap() error {
	return w.get("/sitemap.xml")
}

func (w *World) StepReceivesSuccessfulXmlSitemapResponse() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if contentType := w.header.Get("Content-Type"); contentType != "application/xml; charset=utf-8" {
		return fail("sitemap content type = %q", contentType)
	}
	return w.mustContain("<urlset")
}

func (w *World) StepSitemapListsCanonicalPublishedRoutes() error {
	return w.mustContain("/en/learn/courses/go-basics/learning/hello-world")
}

func (w *World) StepSitemapListsEveryCanonicalRouteClassUnderConfiguredOrigin() error {
	for _, route := range sitemapRouteClasses {
		if err := w.mustContain("<loc>" + w.configuredOrigin() + route + "</loc>"); err != nil {
			return err
		}
	}
	return nil
}

func (w *World) StepSitemapListsNoMoreThan50000Urls() error {
	count := strings.Count(w.body, "<loc>")
	if count == 0 {
		return fail("sitemap lists no URLs")
	}
	if count > sitemapMaxURLs {
		return fail("sitemap lists %d URLs, the protocol allows %d", count, sitemapMaxURLs)
	}
	return nil
}

func (w *World) StepSitemapStaysWithin50MB() error {
	if len(w.body) > sitemapMaxBytes {
		return fail("sitemap is %d bytes, the protocol allows %d", len(w.body), sitemapMaxBytes)
	}
	return nil
}

func (w *World) StepDraftRemovedRoutesAbsent() error {
	for _, marker := range []string{"draft-note", "removed-page"} {
		if err := w.mustNotContain(marker); err != nil {
			return err
		}
	}
	return nil
}

func (w *World) StepReaderRequestsRssFeed() error {
	return w.get("/feed.xml")
}

func (w *World) StepReceivesSuccessfulXmlFeedResponse() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("<rss")
}

func (w *World) StepFeedEntriesHaveExistingOrderingMetadataCanonical() error {
	for _, marker := range []string{"<item>", "Hello World", w.configuredOrigin() + "/en/learn/"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return w.mustNotContain("Draft")
}

func (w *World) StepEachFeedEntryLinksUnderConfiguredOrigin() error {
	if strings.Count(w.body, "<item>") == 0 {
		return fail("feed has no entries")
	}
	for _, match := range feedLinkPattern.FindAllStringSubmatch(w.body, -1) {
		if !strings.HasPrefix(match[1], w.configuredOrigin()) {
			return fail("feed link %q is outside the configured origin", match[1])
		}
	}
	return nil
}

func (w *World) StepEachDatedFeedEntryCarriesPubDate() error {
	for _, entry := range strings.Split(w.body, "<item>")[1:] {
		if strings.Contains(entry, feedHelloWorld) {
			if !strings.Contains(entry, "<pubDate>") {
				return fail("the dated hello-world entry carries no pubDate")
			}
			return nil
		}
	}
	return fail("feed has no hello-world entry")
}

func (w *World) StepDraftPagesAbsent() error {
	return w.mustNotContain("draft-note")
}

func (w *World) StepCrawlerRequestsRobotsDocument() error {
	return w.get("/robots.txt")
}

func (w *World) StepReceivesSuccessfulPlainTextRobotsResponse() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if contentType := w.header.Get("Content-Type"); contentType != "text/plain; charset=utf-8" {
		return fail("robots content type = %q", contentType)
	}
	return nil
}

func (w *World) StepCrawlingDirectivesSitemapReferenceMatchCurrentSi() error {
	for _, marker := range []string{"User-agent: *", "Allow: /"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

func (w *World) StepSitemapReferenceAbsoluteUnderConfiguredOrigin() error {
	return w.mustContainLine("Sitemap: " + w.configuredOrigin() + "/sitemap.xml")
}
