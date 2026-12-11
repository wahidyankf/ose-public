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
func sitemapRouteClasses() []string {
	return []string{
		"/en", "/id",
		"/en/browse", "/id/browse",
		"/en/tools", "/id/tools",
		"/en/tools/ai-benchmark", "/en/tools/cost-of-living-calculator",
		"/en/learn/courses", "/en/learn/courses/go-basics", "/en/learn/paths/backend-id",
		"/en/learn/courses/go-basics/learning/hello-world",
	}
}

var feedLinkPattern = regexp.MustCompile(`<link>([^<]*)</link>`)

const feedHelloWorld = "/en/learn/courses/go-basics/learning/hello-world</link>"

// configuredOrigin is the site origin the scenario's server answers under. The unit and integration suites run the
// default origin, which the launcher configures when no setting names another.
func (w *World) configuredOrigin() string {
	return w.cfg.SiteURL
}

// mustContainLine checks that one whole line of the body equals want, so a prefix of a longer line never passes.
func (w *World) mustContainLine(want string) error {
	for line := range strings.SplitSeq(w.body, "\n") {
		if strings.TrimRight(line, "\r") == want {
			return nil
		}
	}
	return fail("body has no line %q", want)
}

// StepReaderRequestsPublishedContentPage runs the step "a reader requests a published content page".
func (w *World) StepReaderRequestsPublishedContentPage() error {
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepHTMLContainsCurrentTitleDescriptionCanonicalURL runs the step "its HTML contains the current title,
// description, and canonical URL".
func (w *World) StepHTMLContainsCurrentTitleDescriptionCanonicalURL() error {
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

// StepCanonicalLinkUsesConfiguredOrigin runs the step "its canonical link uses the configured origin".
func (w *World) StepCanonicalLinkUsesConfiguredOrigin() error {
	return w.mustContain(`rel="canonical" href="` + w.configuredOrigin() + "/en/learn/courses/go-basics/learning/hello-world")
}

// StepAlternateLanguageLinksIdentifyOnlyAvailableTrans runs the step "alternate-language links identify only
// available translations".
func (w *World) StepAlternateLanguageLinksIdentifyOnlyAvailableTrans() error {
	if err := w.mustContain(`hreflang="id"`); err != nil {
		return err
	}
	if err := w.mustContain("/id"); err != nil {
		return err
	}
	return w.mustNotContain(`hreflang="xx"`)
}

// StepCorpusContainsPublishedPagesDraftPagesRemovedPag runs the step "the corpus contains published pages, draft
// pages, and a removed page".
func (w *World) StepCorpusContainsPublishedPagesDraftPagesRemovedPag() error {
	return nil
}

// StepCrawlerRequestsSitemap runs the step "a crawler requests the sitemap".
func (w *World) StepCrawlerRequestsSitemap() error {
	return w.get("/sitemap.xml")
}

// StepReceivesSuccessfulXMLSitemapResponse runs the step "it receives a successful XML sitemap response".
func (w *World) StepReceivesSuccessfulXMLSitemapResponse() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if contentType := w.header.Get("Content-Type"); contentType != "application/xml; charset=utf-8" {
		return fail("sitemap content type = %q", contentType)
	}
	return w.mustContain("<urlset")
}

// StepSitemapListsCanonicalPublishedRoutes runs the step "the sitemap lists canonical published routes".
func (w *World) StepSitemapListsCanonicalPublishedRoutes() error {
	return w.mustContain("/en/learn/courses/go-basics/learning/hello-world")
}

// StepSitemapListsEveryCanonicalRouteClassUnderConfiguredOrigin runs the step "the sitemap lists every canonical
// route class under the configured origin".
func (w *World) StepSitemapListsEveryCanonicalRouteClassUnderConfiguredOrigin() error {
	for _, route := range sitemapRouteClasses() {
		if err := w.mustContain("<loc>" + w.configuredOrigin() + route + "</loc>"); err != nil {
			return err
		}
	}
	return nil
}

// StepSitemapListsNoMoreThan50000Urls runs the step "the sitemap lists no more than 50000 URLs".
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

// StepSitemapStaysWithin50MB runs the step "the sitemap stays within 50 MB".
func (w *World) StepSitemapStaysWithin50MB() error {
	if len(w.body) > sitemapMaxBytes {
		return fail("sitemap is %d bytes, the protocol allows %d", len(w.body), sitemapMaxBytes)
	}
	return nil
}

// StepDraftRemovedRoutesAbsent runs the step "draft and removed routes are absent".
func (w *World) StepDraftRemovedRoutesAbsent() error {
	for _, marker := range []string{"draft-note", "removed-page"} {
		if err := w.mustNotContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepReaderRequestsRssFeed runs the step "a reader requests the RSS feed".
func (w *World) StepReaderRequestsRssFeed() error {
	return w.get("/feed.xml")
}

// StepReceivesSuccessfulXMLFeedResponse runs the step "it receives a successful XML feed response".
func (w *World) StepReceivesSuccessfulXMLFeedResponse() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("<rss")
}

// StepFeedEntriesHaveExistingOrderingMetadataCanonical runs the step "feed entries have the existing ordering,
// metadata, and canonical destinations".
func (w *World) StepFeedEntriesHaveExistingOrderingMetadataCanonical() error {
	for _, marker := range []string{"<item>", "Hello World", w.configuredOrigin() + "/en/learn/"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return w.mustNotContain("Draft")
}

// StepEachFeedEntryLinksUnderConfiguredOrigin runs the step "each feed entry links under the configured origin".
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

// StepEachDatedFeedEntryCarriesPubDate runs the step "each dated feed entry carries its publication date as pubDate".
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

// StepDraftPagesAbsent runs the step "draft pages are absent".
func (w *World) StepDraftPagesAbsent() error {
	return w.mustNotContain("draft-note")
}

// StepCrawlerRequestsRobotsDocument runs the step "a crawler requests the robots document".
func (w *World) StepCrawlerRequestsRobotsDocument() error {
	return w.get("/robots.txt")
}

// StepReceivesSuccessfulPlainTextRobotsResponse runs the step "it receives a successful plain-text robots response".
func (w *World) StepReceivesSuccessfulPlainTextRobotsResponse() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if contentType := w.header.Get("Content-Type"); contentType != "text/plain; charset=utf-8" {
		return fail("robots content type = %q", contentType)
	}
	return nil
}

// StepCrawlingDirectivesSitemapReferenceMatchCurrentSi runs the step "the crawling directives and sitemap reference
// match the current site contract".
func (w *World) StepCrawlingDirectivesSitemapReferenceMatchCurrentSi() error {
	for _, marker := range []string{"User-agent: *", "Allow: /"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepSitemapReferenceAbsoluteUnderConfiguredOrigin runs the step "the sitemap reference is an absolute URL under the
// configured origin".
func (w *World) StepSitemapReferenceAbsoluteUnderConfiguredOrigin() error {
	return w.mustContainLine("Sitemap: " + w.configuredOrigin() + "/sitemap.xml")
}
