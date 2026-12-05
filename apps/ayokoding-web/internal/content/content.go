package content

import (
	"fmt"
	"io/fs"
	"sort"
	"strings"
	"time"

	"github.com/yuin/goldmark"
	"github.com/yuin/goldmark/renderer"
	"github.com/yuin/goldmark/util"
	"gopkg.in/yaml.v3"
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
	// source names the markdown source a loaded page renders from, which DisplayHTML highlights on first read; a seeded
	// page has none.
	source sourceRef
}

// FakeStore is the content double and the tree of every authored source. The loader tracks consumed sources so
// every markdown file lands in the tree or is reported as excluded.
type FakeStore struct {
	pages      []Page
	diagnostic []string
	showDrafts bool
	consumed   map[string]bool
	// rendered holds the plain bodies the concurrent pre-pass rendered, by source path; the loader releases it once
	// every locale is loaded.
	rendered map[string]RenderedBody
	// source reads the corpus again when a reader opens a page, so its code blocks can be highlighted then.
	source fs.FS
	// highlights keeps the highlighted bodies readers recently opened, within highlightLimit.
	highlights *highlightCache
}

// NewFakeStore seeds the in-memory double. A seeded page without a Path takes the path its course, kind, and slug imply.
func NewFakeStore(pages []Page) *FakeStore {
	for index := range pages {
		if pages[index].Path == "" && !pages[index].IsSection {
			pages[index].Path = routePath(pages[index])
		}
	}
	return &FakeStore{
		pages:      pages,
		consumed:   map[string]bool{},
		rendered:   map[string]RenderedBody{},
		highlights: newHighlightCache(),
	}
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

// ParseFrontmatter decodes YAML frontmatter into metadata.
func ParseFrontmatter(front string) (map[string]any, error) {
	meta := map[string]any{}
	if strings.TrimSpace(front) == "" {
		return meta, nil
	}
	if err := yaml.Unmarshal([]byte(front), &meta); err != nil {
		return nil, fmt.Errorf("content: parse frontmatter: %w", err)
	}
	return meta, nil
}

// RenderMarkdown converts GFM Markdown to HTML. P2 fills shortcodes, TOC,
// and link rules; the base pipeline is real.
func RenderMarkdown(source string) string {
	converter := newConverter(true)
	var output strings.Builder
	// Every node renderer writes to the in-memory builder and returns no error, so Convert cannot fail here.
	_ = converter.Convert([]byte(source), &output)
	return output.String()
}

// SanitizeHTML removes executable markup while keeping authored content. The
// fenced-code markup from codeBlockRenderer is allowed through by codeBlockPolicy.
func SanitizeHTML(html string) string {
	return codeBlockPolicy().Sanitize(html)
}

// codeBlockExtension installs codeBlockRenderer on the Markdown converter.
type codeBlockExtension struct {
	highlight bool
}

// Extend registers the fenced-code renderer in place of goldmark's default one.
// goldmark registers node renderers from the highest priority down and keeps
// the last registration, so the lowest value wins: 1 beats the HTML renderer's 1000.
func (extension codeBlockExtension) Extend(m goldmark.Markdown) {
	m.Renderer().AddOptions(renderer.WithNodeRenderers(util.Prioritized(codeBlockRenderer(extension), 1)))
}
