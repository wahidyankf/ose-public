package web

import (
	"bytes"
	"encoding/xml"
	"net/http"
	"strings"
	"text/template"
	"time"
)

// The sitemaps.org limits one sitemap file may not exceed. A catalog that would pass either limit answers the generic
// server error instead of an invalid file.
const (
	sitemapMaxURLs  = 50000
	sitemapMaxBytes = 50 << 20
)

// feedDateLayout is the RFC 822 form the feed's pubDate uses, in GMT.
const feedDateLayout = "Mon, 02 Jan 2006 15:04:05 GMT"

// discoveryTemplates holds the three discovery documents. They are text templates, not HTML templates, because the
// documents are XML and plain text; every value is escaped by the function that writes it.
//
//nolint:gochecknoglobals // parsed once at start-up from constant sources; a parse per document would repeat it
var discoveryTemplates = template.Must(template.New("discovery").Funcs(template.FuncMap{
	"xmlText": xmlText,
	"cdata":   cdata,
}).ParseFS(templates, "templates/sitemap.xml", "templates/feed.xml", "templates/robots.txt"))

// xmlText escapes character data for an XML element or attribute value.
func xmlText(value string) string {
	var escaped strings.Builder
	_ = xml.EscapeText(&escaped, []byte(value)) //nolint:errcheck // a strings.Builder writer never fails
	return escaped.String()
}

// cdata wraps a value for a CDATA section, splitting any terminator the value carries so the section never closes early.
func cdata(value string) string {
	return strings.ReplaceAll(value, "]]>", "]]]]><![CDATA[>")
}

// sitemapEntry is one URL of the sitemap. LastMod is empty when the source names no date.
type sitemapEntry struct {
	Loc      string
	LastMod  string
	Priority string
}

// Sitemap priorities follow the earlier TypeScript site's sitemap: index and landing routes at 0.8, authored pages at 0.6.
const (
	sitemapSectionPriority = "0.8"
	sitemapPagePriority    = "0.6"
)

// staticSitemapRoutes are the locale-scoped index and tool routes every locale serves.
func staticSitemapRoutes() []string {
	return []string{
		"", "/browse", "/tools", "/tools/ai-benchmark", "/tools/cost-of-living-calculator",
		"/learn", "/learn/courses", "/learn/paths",
	}
}

// sitemapEntries lists the canonical routes of the site under the configured origin: the index and tool routes, the
// course and path landings, and every visible authored page with its publication date.
func (s *Server) sitemapEntries() []sitemapEntry {
	origin := s.cfg.SiteURL
	var entries []sitemapEntry
	for _, locale := range []string{"en", "id"} {
		for _, route := range staticSitemapRoutes() {
			entries = append(entries, sitemapEntry{Loc: origin + "/" + locale + route, Priority: sitemapSectionPriority})
		}
		if s.deps.Paths != nil {
			// A course landing is listed only in a locale where the course has a published page (the landing answers 404 otherwise).
			published := s.publishedCourses(locale)
			for _, course := range s.deps.Paths.Courses() {
				if !published[course.ID] {
					continue
				}
				entries = append(entries, sitemapEntry{Loc: origin + "/" + locale + "/learn/courses/" + course.ID, Priority: sitemapSectionPriority})
			}
			for _, learningPath := range s.deps.Paths.Paths() {
				entries = append(entries, sitemapEntry{Loc: origin + "/" + locale + "/learn/paths/" + learningPath.ID, Priority: sitemapSectionPriority})
			}
		}
		for _, page := range s.deps.Content.Visible(locale) {
			entry := sitemapEntry{Loc: origin + "/" + locale + "/" + page.Path, Priority: sitemapPagePriority}
			if !page.Date.IsZero() {
				entry.LastMod = page.Date.UTC().Format(time.RFC3339)
			}
			entries = append(entries, entry)
		}
	}
	return entries
}

// renderSitemap writes the sitemap document, or reports false when it would exceed a sitemaps.org limit.
func (s *Server) renderSitemap(entries []sitemapEntry) (string, bool) {
	if len(entries) > sitemapMaxURLs {
		return "", false
	}
	var document bytes.Buffer
	_ = discoveryTemplates.ExecuteTemplate(&document, "sitemap", map[string]any{"URLs": entries}) //nolint:errcheck // a fixed template over plain strings into a buffer; its tests render every field
	if document.Len() > sitemapMaxBytes {
		return "", false
	}
	return document.String(), true
}

func (s *Server) handleSitemap(writer http.ResponseWriter, request *http.Request) {
	if s.unavailable(writer) {
		return
	}
	document, ok := s.renderSitemap(s.sitemapEntries())
	if !ok {
		s.serverError(writer)
		return
	}
	if s.revalidate(writer, request) {
		return
	}
	writer.Header().Set("Content-Type", "application/xml; charset=utf-8")
	_, _ = writer.Write([]byte(document))
}

// feedEntry is one item of the feed. PubDate is empty when the source names no date.
type feedEntry struct {
	Title       string
	Description string
	Link        string
	PubDate     string
}

func (s *Server) handleFeed(writer http.ResponseWriter, request *http.Request) {
	if s.unavailable(writer) {
		return
	}
	origin := s.cfg.SiteURL
	var entries []feedEntry
	for _, page := range s.deps.Content.Visible("en") {
		entry := feedEntry{Title: page.Title, Description: page.Description, Link: origin + "/en/" + page.Path}
		if !page.Date.IsZero() {
			entry.PubDate = page.Date.UTC().Format(feedDateLayout)
		}
		entries = append(entries, entry)
	}
	var document bytes.Buffer
	_ = discoveryTemplates.ExecuteTemplate(&document, "feed", map[string]any{"Origin": origin, "Entries": entries}) //nolint:errcheck // a fixed template over plain strings into a buffer; its tests render every field
	if s.revalidate(writer, request) {
		return
	}
	writer.Header().Set("Content-Type", "application/rss+xml; charset=utf-8")
	_, _ = writer.Write(document.Bytes())
}

func (s *Server) handleRobots(writer http.ResponseWriter, request *http.Request) {
	if s.revalidate(writer, request) {
		return
	}
	writer.Header().Set("Content-Type", "text/plain; charset=utf-8")
	_ = discoveryTemplates.ExecuteTemplate(writer, "robots", s.cfg.SiteURL) //nolint:errcheck // a fixed template; a write error means the client has gone
}
