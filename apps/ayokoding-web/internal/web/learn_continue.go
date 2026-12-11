package web

import (
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// continueCatalog is what the Learn home's Continue card resumes from in the browser. The browser fills the card from this
// catalog and the reader's stored record, with no request, so the card never leaves its fixed box to ask the server. It
// holds every path with its title, link, courses, and core, and every course with its title, landing, and page keys and
// links in sequence order (AYB-096 to AYB-098).
type continueCatalog struct {
	Paths   []continuePath
	Courses []continueCourse
}

// continuePath is one path the card can resume: its ID, title, and link, every course it holds, and its core courses,
// all space-separated course IDs in path order.
type continuePath struct {
	ID      string
	Title   string
	Href    string
	Members string
	Core    string
}

// continueCourse is one course the card can resume: its ID, title, and landing link, and its page keys and page links,
// space-separated and in the same order.
type continueCourse struct {
	ID    string
	Title string
	Href  string
	Keys  string
	Hrefs string
}

// continueCatalogFor builds the Continue card's catalog for a locale. A course with no lesson sequence in either
// locale keeps an empty key list, so the card never resumes it. A course with no sequence in the requested locale
// falls back to the fallback locale's sequence and landing, so the card resumes stored progress instead of staying
// in start mode on a locale with no lessons (UWT-02, R2-01).
func (s *Server) continueCatalogFor(locale string) continueCatalog {
	var catalog continueCatalog
	for _, path := range s.deps.Paths.Paths() {
		members, core := pathCourseIDs(path)
		catalog.Paths = append(catalog.Paths, continuePath{
			ID:      path.ID,
			Title:   path.Title,
			Href:    "/" + locale + "/learn/paths/" + path.ID,
			Members: strings.Join(members, " "),
			Core:    strings.Join(core, " "),
		})
	}
	here := s.publishedCourses(locale)
	fallback := map[string]bool{}
	if locale != fallbackLocale {
		fallback = s.publishedCourses(fallbackLocale)
	}
	for _, course := range s.deps.Paths.Courses() {
		sequence := s.lessonSequence(locale, course.ID)
		hrefLocale := locale
		if len(sequence) == 0 && locale != fallbackLocale {
			if fallbackSequence := s.lessonSequence(fallbackLocale, course.ID); len(fallbackSequence) != 0 {
				sequence, hrefLocale = fallbackSequence, fallbackLocale
			}
		}
		catalog.Courses = append(catalog.Courses, continueCourse{
			ID:    course.ID,
			Title: course.Title,
			Href:  courseLandingHref(locale, here, fallback, course.ID),
			Keys:  pageKeysOf(sequence),
			Hrefs: pageHrefsOf(hrefLocale, sequence),
		})
	}
	return catalog
}

// pageHrefsOf is the absolute link of each page of a sequence, in the same order as pageKeysOf.
func pageHrefsOf(locale string, sequence []content.Page) string {
	hrefs := make([]string, 0, len(sequence))
	for _, page := range sequence {
		hrefs = append(hrefs, "/"+locale+"/"+page.Path)
	}
	return strings.Join(hrefs, " ")
}
