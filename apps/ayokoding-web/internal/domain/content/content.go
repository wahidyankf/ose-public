package content

import (
	"sort"
	"strings"
	"time"
)

// Corpus track names inside a course. Course overviews live at the course
// root ("course"); legacy pages live outside courses ("legacy").
const (
	KindLearning = "learning"
	KindDrilling = "drilling"
	KindCourse   = "course"
	KindLegacy   = "legacy"
)

// Page is one published content unit. P2 fills weight/title ordering,
// section behavior, and outline rules behind these fields. Kind records the
// source track inside a course ("learning", "drilling", "course" for the
// course overview, "legacy" for legacy pages); fixture pages leave it empty.
type Page struct {
	Locale string
	Course string
	Slug   string
	Kind   string
	// Path is the canonical route path below the locale: the source path without .md, with a section
	// (_index.md) addressed by its directory. The empty path is the locale home.
	Path        string
	Title       string
	Description string
	// Date is the frontmatter publication date; the zero time when the source names none.
	Date         time.Time
	BodyHTML     string
	TOC          []Heading
	Draft        bool
	Weight       int
	Section      string
	SectionTitle string
	// IsSection marks a section (_index.md) source; sections list their children instead of rendering a lesson.
	IsSection bool
	// Source is the full path of the markdown source a loaded page renders from, which the catalog's Highlighter reads on
	// first display; a seeded page has none.
	Source string
}

// FakeStore is the content catalog and the tree of every authored source: the in-memory double for seeded pages and
// the store the corpus adapter fills from the real corpus.
type FakeStore struct {
	pages      []Page
	diagnostic []string
	showDrafts bool
	// highlighter renders the highlighted body of a loaded page on display; a seeded catalog has none.
	highlighter Highlighter
}

// NewFakeStore seeds the in-memory double. A seeded page without a Path takes the path its course, kind, and slug imply.
func NewFakeStore(pages []Page) *FakeStore {
	for index := range pages {
		if pages[index].Path == "" && !pages[index].IsSection {
			pages[index].Path = routePath(pages[index])
		}
	}
	return &FakeStore{pages: pages}
}

// routePath derives the canonical path of a seeded page from its course, kind, and slug.
func routePath(page Page) string {
	kind := page.Kind
	switch {
	case page.Course == KindLegacy:
		return "learn/legacy/" + page.Slug
	case page.Course == "":
		return page.Slug
	case kind == KindCourse:
		return "learn/courses/" + page.Course + "/" + page.Slug
	case kind == "":
		kind = KindLearning
	}
	return "learn/courses/" + page.Course + "/" + kind + "/" + page.Slug
}

// ShowDrafts enables draft routes for owned test fixtures.
func (s *FakeStore) ShowDrafts(enabled bool) {
	s.showDrafts = enabled
}

// Published lists visible course and legacy pages for a locale in catalog order. Sections and generic pages are
// addressable through the tree but are not catalog entries.
func (s *FakeStore) Published(locale string) []Page {
	var visible []Page
	for _, page := range s.pages {
		if page.Locale != locale || page.Course == "" || page.IsSection {
			continue
		}
		if page.Draft && !s.showDrafts {
			continue
		}
		visible = append(visible, page)
	}
	sort.SliceStable(visible, func(i, j int) bool {
		if visible[i].Weight != visible[j].Weight {
			return visible[i].Weight < visible[j].Weight
		}
		return visible[i].Title < visible[j].Title
	})
	return visible
}

// Diagnostics reports skipped-source warnings such as invalid frontmatter.
func (s *FakeStore) Diagnostics() []string {
	return s.diagnostic
}

// Report records one skipped-source warning.
func (s *FakeStore) Report(diagnostic string) {
	s.diagnostic = append(s.diagnostic, diagnostic)
}

// SplitFrontmatter separates leading +++ or --- frontmatter from the body.
// A missing fence yields empty frontmatter and the whole source as body.
// strings.Split always yields at least one line, so no empty guard is needed.
func SplitFrontmatter(source string) (front, body string) {
	lines := strings.Split(source, "\n")
	fence := strings.TrimSpace(lines[0])
	if fence != "+++" && fence != "---" {
		return "", source
	}
	for index := 1; index < len(lines); index++ {
		if strings.TrimSpace(lines[index]) == fence {
			return strings.Join(lines[1:index], "\n"), strings.Join(lines[index+1:], "\n")
		}
	}
	return "", source
}

// Highlighter renders the highlighted body a reader sees for a loaded page: its code blocks gain their token spans on the
// first display. The corpus adapter implements it; it reports false when the page has no readable source.
type Highlighter interface {
	Highlight(page Page) (string, bool)
}

// UseHighlighter attaches the renderer DisplayHTML asks for a loaded page's highlighted body.
func (s *FakeStore) UseHighlighter(highlighter Highlighter) {
	s.highlighter = highlighter
}

// DisplayHTML returns the body HTML a reader sees. The loader keeps each page's body plain, which is what search reads
// and carries the same text, so a loaded page's code blocks gain their token spans through the Highlighter. A seeded
// page, or a page whose source can no longer be read, shows its BodyHTML.
func (s *FakeStore) DisplayHTML(page Page) string {
	if s.highlighter == nil {
		return page.BodyHTML
	}
	if html, ok := s.highlighter.Highlight(page); ok {
		return html
	}
	return page.BodyHTML
}
