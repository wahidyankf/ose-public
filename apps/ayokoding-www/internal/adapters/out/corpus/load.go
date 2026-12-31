// Package corpus is the outbound adapter that reads the authored markdown corpus: it walks an fs.FS, decodes YAML
// frontmatter, renders bodies with goldmark, chroma and bluemonday, and fills the domain content catalog. It also
// renders a loaded page's highlighted body on display, behind the catalog's Highlighter port.
package corpus

import (
	"errors"
	"fmt"
	"io/fs"
	"path"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/content"
)

// LoadFS reads the real corpus rooted at fsys and returns the
// content tree. Every markdown source under <locale>/ becomes a node at its
// canonical path: the source path without .md, with a section (_index.md)
// addressed by its directory. Course lessons and legacy pages also carry their
// course, kind, and progress slug, so the catalog lists them.
//
// The caller chooses the root: the server passes os.DirFS of the configured
// content directory, and unit tests pass an in-memory tree. LoadFS reads only
// through fsys.
//
// A slug shared by learning/ and drilling/ inside one course fails the whole
// load with an error: publishing both would make one route ambiguous. Invalid
// frontmatter, unreadable sources, and missing titles are excluded per source
// with a diagnostic. Drafts load but stay hidden unless drafts are shown.
// Unreadable subtrees contribute nothing.
func LoadFS(fsys fs.FS) (*content.FakeStore, error) {
	store, _, err := load(fsys)
	return store, err
}

// load is LoadFS that also returns the highlighter it attached, so the package's own tests can inspect its cache.
func load(fsys fs.FS) (*content.FakeStore, *highlighter, error) {
	entries, err := fs.ReadDir(fsys, ".")
	if err != nil {
		return nil, nil, fmt.Errorf("content: read content root: %w", err)
	}
	var locales []string
	for _, entry := range entries {
		if entry.IsDir() {
			locales = append(locales, entry.Name())
		}
	}
	sort.Strings(locales)
	run := &loader{fsys: fsys, consumed: map[string]bool{}, rendered: map[string]RenderedBody{}}
	run.prerender(locales)
	for _, locale := range locales {
		if err := run.loadLocale(locale); err != nil {
			return nil, nil, err
		}
	}
	// The pre-pass bodies are now held by their pages, so the loader that carried them is dropped here.
	store := content.NewFakeStore(run.pages)
	for _, diagnostic := range run.diagnostics {
		store.Report(diagnostic)
	}
	highlights := newHighlighter(fsys)
	store.UseHighlighter(highlights)
	return store, highlights, nil
}

// loader carries the state of one corpus load: the pages in load order, the skipped-source diagnostics, the sources a
// course or legacy loader consumed, and the plain bodies the concurrent pre-pass rendered, by source path.
type loader struct {
	fsys        fs.FS
	pages       []content.Page
	diagnostics []string
	consumed    map[string]bool
	rendered    map[string]RenderedBody
}

// report records one skipped-source warning.
func (l *loader) report(diagnostic string) {
	l.diagnostics = append(l.diagnostics, diagnostic)
}

// loadLocale loads one locale tree: courses first, then legacy, then every
// remaining source as a generic node.
func (l *loader) loadLocale(locale string) error {
	learnDir := path.Join(locale, "learn")
	if courseEntries, err := fs.ReadDir(l.fsys, path.Join(learnDir, "courses")); err == nil {
		for _, entry := range courseEntries {
			if !entry.IsDir() {
				continue
			}
			if courseErr := l.loadCourse(learnDir, locale, entry.Name()); courseErr != nil {
				return courseErr
			}
		}
	} else if !errors.Is(err, fs.ErrNotExist) {
		return fmt.Errorf("content: read courses: %w", err)
	}
	l.loadLegacy(learnDir, locale)
	l.loadRemaining(locale)
	return nil
}

// loadCourse maps one courses/<course>/ tree into pages. Lessons come from
// learning/ and drilling/; course-root markdown (overview.md) maps to its
// basename with Kind "course". Other files stay for the generic pass.
func (l *loader) loadCourse(learnDir, locale, course string) error {
	courseDir := path.Join(learnDir, "courses", course)
	seen := map[string]string{}
	for _, full := range listMarkdownFiles(l.fsys, courseDir) {
		rel := strings.TrimPrefix(full, courseDir+"/")
		display := "courses/" + course + "/" + rel
		if path.Base(rel) == sectionIndexFile {
			continue
		}
		var kind, slug string
		switch {
		case !strings.Contains(rel, "/"):
			kind, slug = content.KindCourse, strings.TrimSuffix(rel, ".md")
		case strings.HasPrefix(rel, content.KindLearning+"/"):
			kind, slug = content.KindLearning, kindSlug(content.KindLearning, strings.TrimPrefix(rel, content.KindLearning+"/"))
		case strings.HasPrefix(rel, content.KindDrilling+"/"):
			kind, slug = content.KindDrilling, kindSlug(content.KindDrilling, strings.TrimPrefix(rel, content.KindDrilling+"/"))
		default:
			continue
		}
		if other, exists := seen[slug]; exists && other != kind {
			return fmt.Errorf("%w in course %q: %q from learning/ and drilling/ (failing closed)", errSlugCollision, course, slug)
		}
		seen[slug] = kind
		l.loadPage(locale, course, kind, slug, full, display)
	}
	return nil
}

// kindSlug maps a kind-relative markdown path to its progress slug. The track
// overview keeps the track slug so progress identity stays stable; its route
// path is still the canonical overview path.
func kindSlug(kind, rel string) string {
	slug := strings.TrimSuffix(rel, ".md")
	if slug == "overview" {
		return kind
	}
	return slug
}

// loadLegacy maps learn/legacy/**/*.md into Course "legacy" pages whose slug
// joins the rest path; _index.md files load through the generic pass.
func (l *loader) loadLegacy(learnDir, locale string) {
	legacyDir := path.Join(learnDir, "legacy")
	for _, full := range listMarkdownFiles(l.fsys, legacyDir) {
		rel := strings.TrimPrefix(full, legacyDir+"/")
		if path.Base(rel) == sectionIndexFile {
			continue
		}
		slug := strings.TrimSuffix(rel, ".md")
		display := "legacy/" + rel
		l.loadPage(locale, content.KindLegacy, content.KindLegacy, slug, full, display)
	}
}

// loadRemaining adds every markdown source that no course or legacy loader
// consumed: section metadata becomes a section node, and any other source a
// generic page addressed by its path.
func (l *loader) loadRemaining(locale string) {
	for _, full := range listMarkdownFiles(l.fsys, locale) {
		if l.consumed[full] {
			continue
		}
		rel := strings.TrimPrefix(full, locale+"/")
		page, ok := l.readSource(locale, full, rel)
		if !ok {
			continue
		}
		page.Slug = page.Path
		page.IsSection = path.Base(full) == sectionIndexFile
		l.pages = append(l.pages, page)
	}
}

// listMarkdownFiles returns every markdown source under root as sorted full
// fs paths. Unreadable subtrees contribute nothing; callers surface gaps.
func listMarkdownFiles(fsys fs.FS, root string) []string {
	var out []string
	stack := []string{root}
	for len(stack) > 0 {
		dir := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		entries, _ := fs.ReadDir(fsys, dir) //nolint:errcheck // an unreadable subtree contributes nothing; callers surface the gap
		for _, entry := range entries {
			full := path.Join(dir, entry.Name())
			if entry.IsDir() {
				stack = append(stack, full)
			} else if strings.HasSuffix(entry.Name(), ".md") {
				out = append(out, full)
			}
		}
	}
	sort.Strings(out)
	return out
}

// SourcePaths lists the markdown sources the loader reads under fsys, sorted by full path: every markdown file under each
// top-level locale directory. The source digest reads this same list, so it covers what a page can come from. An
// unreadable root lists nothing; the loader fails on that root before any digest runs.
func SourcePaths(fsys fs.FS) []string {
	entries, _ := fs.ReadDir(fsys, ".") //nolint:errcheck // an unreadable root lists nothing; the loader reports it first
	var out []string
	for _, entry := range entries {
		if entry.IsDir() {
			out = append(out, listMarkdownFiles(fsys, entry.Name())...)
		}
	}
	sort.Strings(out)
	return out
}

// loadPage parses one course or legacy source into a catalog page and marks it
// consumed so the generic pass leaves it alone.
func (l *loader) loadPage(locale, course, kind, slug, full, display string) {
	l.consumed[full] = true
	page, ok := l.readSource(locale, full, display)
	if !ok {
		return
	}
	page.Course = course
	page.Kind = kind
	page.Slug = slug
	l.pages = append(l.pages, page)
}

// readSource parses one markdown source into a node with its canonical path. Unreadable sources, invalid
// frontmatter, and missing titles are excluded with a diagnostic.
func (l *loader) readSource(locale, full, display string) (content.Page, bool) {
	raw, err := fs.ReadFile(l.fsys, full)
	if err != nil {
		l.report(fmt.Sprintf("content: excluded %q: unreadable source", display))
		return content.Page{}, false
	}
	front, body := content.SplitFrontmatter(string(raw))
	meta, err := ParseFrontmatter(front)
	if err != nil {
		l.report(fmt.Sprintf("content: excluded %q: invalid frontmatter", display))
		return content.Page{}, false
	}
	title := frontString(meta["title"])
	if title == "" {
		l.report(fmt.Sprintf("content: excluded %q: missing title", display))
		return content.Page{}, false
	}
	// The render context is the locale-relative source path, so relative links resolve from the file's own directory.
	source := strings.TrimSuffix(strings.TrimPrefix(full, locale+"/"), ".md")
	isSection := path.Base(full) == sectionIndexFile
	routePathOf := source
	if isSection {
		routePathOf = path.Dir(source)
		if routePathOf == "." {
			routePathOf = ""
		}
	}
	rendered, cached := l.rendered[full]
	if !cached {
		rendered = renderSource(locale, full, body, false)
	}
	return content.Page{
		Locale:      locale,
		Path:        routePathOf,
		Title:       title,
		Description: frontString(meta["description"]),
		BodyHTML:    rendered.HTML,
		TOC:         rendered.TOC,
		Draft:       frontBool(meta["draft"]),
		Weight:      frontInt(meta["weight"]),
		Date:        frontDate(meta["date"]),
		IsSection:   isSection,
		Source:      full,
	}, true
}

// frontString coerces optional frontmatter text.
func frontString(value any) string {
	text, _ := value.(string) //nolint:errcheck // a non-string value reads as empty
	return strings.TrimSpace(text)
}

// frontInt coerces optional frontmatter weights and hour estimates.
func frontInt(value any) int {
	switch number := value.(type) {
	case int:
		return number
	case string:
		if parsed, err := strconv.Atoi(strings.TrimSpace(number)); err == nil {
			return parsed
		}
	}
	return 0
}

// frontDateLayouts lists the date forms the corpus writes besides RFC 3339. RFC 3339 with an offset or fractional
// seconds is parsed first; RFC 1123 names GMT; the plain and slash forms carry no time, so they mean midnight UTC.
func frontDateLayouts() []string {
	return []string{time.RFC3339Nano, time.RFC1123, "2006-01-02", "2006/01/02"}
}

// frontDate coerces the optional publication date. A date that names no known form, or none at all, is the zero time,
// so no pubDate or lastmod is invented for it.
func frontDate(value any) time.Time {
	switch date := value.(type) {
	case time.Time:
		return date
	case string:
		for _, layout := range frontDateLayouts() {
			if parsed, err := time.Parse(layout, strings.TrimSpace(date)); err == nil {
				return parsed
			}
		}
	}
	return time.Time{}
}

// frontBool coerces the optional draft flag.
func frontBool(value any) bool {
	flag, _ := value.(bool) //nolint:errcheck // a non-boolean value reads as false
	return flag
}
