package content

import (
	"errors"
	"fmt"
	"io/fs"
	"path"
	"sort"
	"strconv"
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

// LoadFS reads the real ayokoding-www corpus rooted at fsys and returns the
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
func LoadFS(fsys fs.FS) (*FakeStore, error) {
	entries, err := fs.ReadDir(fsys, ".")
	if err != nil {
		return nil, fmt.Errorf("content: read content root: %w", err)
	}
	var locales []string
	for _, entry := range entries {
		if entry.IsDir() {
			locales = append(locales, entry.Name())
		}
	}
	sort.Strings(locales)
	store := NewFakeStore(nil)
	store.source = fsys
	store.prerender(fsys, locales)
	for _, locale := range locales {
		if err := loadLocale(store, fsys, locale); err != nil {
			return nil, err
		}
	}
	// The pre-pass bodies are now held by their pages, so the map that carried them is released.
	store.rendered = nil
	return store, nil
}

// loadLocale loads one locale tree: courses first, then legacy, then every
// remaining source as a generic node.
func loadLocale(store *FakeStore, fsys fs.FS, locale string) error {
	learnDir := path.Join(locale, "learn")
	if courseEntries, err := fs.ReadDir(fsys, path.Join(learnDir, "courses")); err == nil {
		for _, entry := range courseEntries {
			if !entry.IsDir() {
				continue
			}
			if err := loadCourse(store, fsys, learnDir, locale, entry.Name()); err != nil {
				return err
			}
		}
	} else if !errors.Is(err, fs.ErrNotExist) {
		return fmt.Errorf("content: read courses: %w", err)
	}
	loadLegacy(store, fsys, learnDir, locale)
	loadRemaining(store, fsys, locale)
	return nil
}

// loadCourse maps one courses/<course>/ tree into pages. Lessons come from
// learning/ and drilling/; course-root markdown (overview.md) maps to its
// basename with Kind "course". Other files stay for the generic pass.
func loadCourse(store *FakeStore, fsys fs.FS, learnDir, locale, course string) error {
	courseDir := path.Join(learnDir, "courses", course)
	seen := map[string]string{}
	for _, full := range listMarkdownFiles(fsys, courseDir) {
		rel := strings.TrimPrefix(full, courseDir+"/")
		display := "courses/" + course + "/" + rel
		if path.Base(rel) == "_index.md" {
			continue
		}
		var kind, slug string
		switch {
		case !strings.Contains(rel, "/"):
			kind, slug = KindCourse, strings.TrimSuffix(rel, ".md")
		case strings.HasPrefix(rel, KindLearning+"/"):
			kind, slug = KindLearning, kindSlug(KindLearning, strings.TrimPrefix(rel, KindLearning+"/"))
		case strings.HasPrefix(rel, KindDrilling+"/"):
			kind, slug = KindDrilling, kindSlug(KindDrilling, strings.TrimPrefix(rel, KindDrilling+"/"))
		default:
			continue
		}
		if other, exists := seen[slug]; exists && other != kind {
			return fmt.Errorf("content: slug collision in course %q: %q from learning/ and drilling/ (failing closed)", course, slug)
		}
		seen[slug] = kind
		store.loadPage(fsys, locale, course, kind, slug, full, display)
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
func loadLegacy(store *FakeStore, fsys fs.FS, learnDir, locale string) {
	legacyDir := path.Join(learnDir, "legacy")
	for _, full := range listMarkdownFiles(fsys, legacyDir) {
		rel := strings.TrimPrefix(full, legacyDir+"/")
		if path.Base(rel) == "_index.md" {
			continue
		}
		slug := strings.TrimSuffix(rel, ".md")
		display := "legacy/" + rel
		store.loadPage(fsys, locale, KindLegacy, KindLegacy, slug, full, display)
	}
}

// loadRemaining adds every markdown source that no course or legacy loader
// consumed: section metadata becomes a section node, and any other source a
// generic page addressed by its path.
func loadRemaining(store *FakeStore, fsys fs.FS, locale string) {
	for _, full := range listMarkdownFiles(fsys, locale) {
		if store.consumed[full] {
			continue
		}
		rel := strings.TrimPrefix(full, locale+"/")
		page, ok := store.readSource(fsys, locale, full, rel)
		if !ok {
			continue
		}
		page.Slug = page.Path
		page.IsSection = path.Base(full) == "_index.md"
		store.pages = append(store.pages, page)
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
		entries, _ := fs.ReadDir(fsys, dir)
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

// loadPage parses one course or legacy source into a catalog page and marks it
// consumed so the generic pass leaves it alone.
func (s *FakeStore) loadPage(fsys fs.FS, locale, course, kind, slug, full, display string) {
	s.consumed[full] = true
	page, ok := s.readSource(fsys, locale, full, display)
	if !ok {
		return
	}
	page.Course = course
	page.Kind = kind
	page.Slug = slug
	s.pages = append(s.pages, page)
}

// readSource parses one markdown source into a node with its canonical path. Unreadable sources, invalid
// frontmatter, and missing titles are excluded with a diagnostic.
func (s *FakeStore) readSource(fsys fs.FS, locale, full, display string) (Page, bool) {
	raw, err := fs.ReadFile(fsys, full)
	if err != nil {
		s.Report(fmt.Sprintf("content: excluded %q: unreadable source", display))
		return Page{}, false
	}
	front, body := SplitFrontmatter(string(raw))
	meta, err := ParseFrontmatter(front)
	if err != nil {
		s.Report(fmt.Sprintf("content: excluded %q: invalid frontmatter", display))
		return Page{}, false
	}
	title := frontString(meta["title"])
	if title == "" {
		s.Report(fmt.Sprintf("content: excluded %q: missing title", display))
		return Page{}, false
	}
	// The render context is the locale-relative source path, so relative links resolve from the file's own directory.
	source := strings.TrimSuffix(strings.TrimPrefix(full, locale+"/"), ".md")
	isSection := path.Base(full) == "_index.md"
	routePathOf := source
	if isSection {
		routePathOf = path.Dir(source)
		if routePathOf == "." {
			routePathOf = ""
		}
	}
	rendered, cached := s.rendered[full]
	if !cached {
		rendered = renderSource(locale, full, body, false)
	}
	return Page{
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
		source:      sourceRef{locale: locale, full: full},
	}, true
}

// frontString coerces optional frontmatter text.
func frontString(value any) string {
	text, _ := value.(string)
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
var frontDateLayouts = []string{time.RFC3339Nano, time.RFC1123, "2006-01-02", "2006/01/02"}

// frontDate coerces the optional publication date. A date that names no known form, or none at all, is the zero time,
// so no pubDate or lastmod is invented for it.
func frontDate(value any) time.Time {
	switch date := value.(type) {
	case time.Time:
		return date
	case string:
		for _, layout := range frontDateLayouts {
			if parsed, err := time.Parse(layout, strings.TrimSpace(date)); err == nil {
				return parsed
			}
		}
	}
	return time.Time{}
}

// frontBool coerces the optional draft flag.
func frontBool(value any) bool {
	flag, _ := value.(bool)
	return flag
}
