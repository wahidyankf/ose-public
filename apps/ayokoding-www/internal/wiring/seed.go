package wiring

import (
	"fmt"
	"io/fs"
	"path"
	"runtime"
	"sort"
	"strconv"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/out/tooldata"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/out/corpus"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/out/fixture"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/out/manifestfs"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/out/shareddata"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/coursepaths"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/search"
)

// SeedFixtureDeps builds the canned fixture corpus that handler tests and the BDD unit driver serve, and that a
// selected fixture serves in the binary: the fixture adapter's pages, paths and redirects with the shared tool datasets.
// It reads no source roots; SeedDeps overlays the file-backed roots.
func SeedFixtureDeps(fixtureName string, sources web.Sources) web.Deps {
	return web.FixtureDeps(fixtureName, sources, cannedData(fixtureName))
}

// cannedData gathers what a fixture serves. The shared benchmark loads before the calculator datasets, so a failed
// load reports in the same order as before.
func cannedData(fixtureName string) web.Canned {
	benchmarkData := tooldata.LoadBenchmark(shareddata.Benchmark)
	calculatorData, matrix := tooldata.LoadCalculator(shareddata.CostOfLiving, shareddata.Fx)
	return web.Canned{
		Pages:      fixture.Pages(),
		Paths:      fixture.Paths(),
		Redirects:  fixture.Redirects(fixtureName),
		Benchmark:  benchmarkData,
		Calculator: calculatorData,
		Matrix:     matrix,
	}
}

// SeedDeps builds the web.Deps a configuration serves. A selected fixture serves
// the canned corpus; the unavailable-catalog fixture serves an empty catalog
// and reads no roots. With no fixture selected, the default corpus is served.
// In either mode an explicitly named root is read, and an unreadable root is
// refused: startup never falls back to the fixture.
func SeedDeps(cfg web.Config, sources web.Sources) (web.Deps, error) {
	if cfg.Fixture == web.FixtureUnavailableCatalog {
		return SeedFixtureDeps(cfg.Fixture, sources), nil
	}
	if cfg.Fixture != "" {
		return overlayFiles(SeedFixtureDeps(cfg.Fixture, sources), sources,
			web.ExplicitRoot(sources, web.EnvContentDir), web.ExplicitRoot(sources, web.EnvManifestsDir))
	}
	corpus, err := web.ResolveCorpus(sources)
	if err != nil {
		return web.Deps{}, err
	}
	return overlayFiles(SeedFixtureDeps(cfg.Fixture, sources), sources, corpus.ContentDir, corpus.ManifestsDir)
}

// overlayFiles replaces the canned content and path stores with the
// file-backed stores the named roots hold. An empty content root keeps the
// canned fixture. A root that cannot be read is an error, which stops startup.
func overlayFiles(fallback web.Deps, sources web.Sources, contentDir, manifestsDir string) (web.Deps, error) {
	if contentDir == "" {
		return fallback, nil
	}
	store, err := corpus.LoadFS(sources.Root(contentDir))
	if err != nil {
		return web.Deps{}, fmt.Errorf("%s root %q cannot be read: %w", web.EnvContentDir, contentDir, err)
	}
	showDrafts := web.ShowDraftsEnabled(sources.Environment)
	store.ShowDrafts(showDrafts)
	fallback.Content = store
	var courses []coursepaths.Course
	var malformed []string
	for _, locale := range web.SupportedLocaleList() {
		listed, bad := ComposeCourses(sources.Root(contentDir), locale)
		courses = append(courses, listed...)
		malformed = append(malformed, bad...)
	}
	manifests, err := loadFilePaths(fallback.Paths, sources, manifestsDir)
	if err != nil {
		return web.Deps{}, err
	}
	diagnostics := append(manifests.Diagnostics(), malformed...)
	fallback.Paths = coursepaths.NewFakeStore(manifests.Paths(), courses, diagnostics)
	fallback.Index = search.Build(store.Searchable(), web.CourseTitles(fallback.Paths), runtime.GOMAXPROCS(0))
	trees := []sourceTree{{root: sources.Root(contentDir), files: corpus.SourcePaths}}
	if manifestsDir != "" {
		trees = append(trees, sourceTree{root: sources.Root(manifestsDir), files: manifestfs.DocumentPaths})
	}
	source, err := sourceDigest(trees, showDrafts)
	if err != nil {
		return web.Deps{}, fmt.Errorf("digest the source roots: %w", err)
	}
	fallback.Source = source
	return fallback, nil
}

// loadFilePaths builds the path store from the manifests root when one is
// named, keeping the canned paths otherwise. An unreadable manifests root is an
// error, which stops startup.
func loadFilePaths(fallback *coursepaths.FakeStore, sources web.Sources, manifestsDir string) (*coursepaths.FakeStore, error) {
	if manifestsDir == "" {
		return fallback, nil
	}
	loaded, err := manifestfs.LoadFS(sources.Root(manifestsDir))
	if err != nil {
		return nil, fmt.Errorf("%s root %q cannot be read: %w", web.EnvManifestsDir, manifestsDir, err)
	}
	return loaded, nil
}

// ComposeCourses scans the real corpus under fsys for the locale's
// courses/*/_index.md manifests and returns catalog entries plus malformed
// sources. A locale without courses contributes nothing. Invalid frontmatter,
// missing titles, and unexpected prerequisite shapes are malformed; draft
// courses stay hidden. Effort renders estimated hours; courses without an
// estimate leave effort empty. "outline" status marks outline-only courses.
func ComposeCourses(fsys fs.FS, locale string) ([]coursepaths.Course, []string) {
	entries, err := fs.ReadDir(fsys, path.Join(locale, "learn", "courses"))
	if err != nil {
		return nil, nil
	}
	var ids []string
	for _, entry := range entries {
		if entry.IsDir() {
			ids = append(ids, entry.Name())
		}
	}
	sort.Strings(ids)
	var courses []coursepaths.Course
	var malformed []string
	for _, id := range ids {
		course, ok := composeCourse(fsys, locale, id)
		if !ok {
			malformed = append(malformed, id+"/_index.md")
			continue
		}
		courses = append(courses, course)
	}
	return courses, malformed
}

// composeCourse reads one course manifest; ok is false for malformed or
// draft sources.
func composeCourse(fsys fs.FS, locale, courseID string) (coursepaths.Course, bool) {
	raw, err := fs.ReadFile(fsys, path.Join(locale, "learn", "courses", courseID, "_index.md"))
	if err != nil {
		return coursepaths.Course{}, false
	}
	front, _ := content.SplitFrontmatter(string(raw))
	meta, err := corpus.ParseFrontmatter(front)
	if err != nil {
		return coursepaths.Course{}, false
	}
	title, _ := meta["title"].(string) //nolint:errcheck // a missing or non-string title reads as empty
	if strings.TrimSpace(title) == "" {
		return coursepaths.Course{}, false
	}
	if draft, _ := meta["draft"].(bool); draft { //nolint:errcheck // a missing or non-boolean draft flag reads as published
		return coursepaths.Course{}, false
	}
	prerequisites, ok := frontStrings(meta["prerequisites"])
	if !ok {
		return coursepaths.Course{}, false
	}
	hours, _ := frontHours(meta["estimatedHours"])
	return coursepaths.Course{
		ID:            courseID,
		Title:         strings.TrimSpace(title),
		Description:   strings.TrimSpace(firstString(meta["description"])),
		Category:      strings.TrimSpace(firstString(meta["category"])),
		Format:        strings.TrimSpace(firstString(meta["format"])),
		Effort:        frontEffort(meta["estimatedHours"]),
		Hours:         hours,
		Prerequisites: prerequisites,
		Outline:       strings.TrimSpace(firstString(meta["status"])) == "outline",
	}, true
}

// frontStrings coerces an optional YAML sequence of course identifiers.
func frontStrings(value any) ([]string, bool) {
	if value == nil {
		return nil, true
	}
	raw, ok := value.([]any)
	if !ok {
		return nil, false
	}
	var out []string
	for _, item := range raw {
		text, ok := item.(string)
		if !ok {
			return nil, false
		}
		out = append(out, text)
	}
	return out, true
}

// firstString coerces optional manifest text.
func firstString(value any) string {
	text, _ := value.(string) //nolint:errcheck // a non-string value reads as empty
	return text
}

// frontHours reads the estimated-hours manifest field as a number. A number or
// a numeric string reports its value and true; anything else reports false,
// which means no estimate.
func frontHours(value any) (float64, bool) {
	switch number := value.(type) {
	case int:
		return float64(number), true
	case float64:
		return number, true
	case string:
		parsed, err := strconv.ParseFloat(strings.TrimSpace(number), 64)
		if err != nil {
			return 0, false
		}
		return parsed, true
	default:
		return 0, false
	}
}

// frontEffort renders the estimated-hours manifest field. Whole hours keep
// their integer label; fractional hours keep one compact decimal so a "4.5"
// estimate never becomes a misleading finite "4 hours" or an empty label.
// Non-numeric values yield no estimate.
func frontEffort(value any) string {
	hours, ok := frontHours(value)
	if !ok {
		return ""
	}
	return strconv.FormatFloat(hours, 'f', -1, 64) + " hours"
}
