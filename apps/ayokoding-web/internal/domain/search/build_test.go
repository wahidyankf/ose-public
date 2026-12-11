package search_test

import (
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/search"
)

// treeOfBothLocales is an in-memory tree: an English lesson and its Indonesian twin under one course, a section index,
// a draft, and a generic page outside any course.
func treeOfBothLocales() []content.Page {
	return []content.Page{
		{Locale: "en", Course: "go-basics", Kind: "learning", Slug: "hello-world", Path: "learn/courses/go-basics/learning/hello-world", Title: "Hello World", Description: "First program", BodyHTML: "<p>Print <b>hello</b> &amp; greet.</p>"},
		{Locale: "id", Course: "go-basics", Kind: "learning", Slug: "hello-world", Path: "learn/courses/go-basics/learning/hello-world", Title: "Halo Dunia", Description: "Program pertama", BodyHTML: "<p>Cetak halo.</p>"},
		{Locale: "en", Path: "learn/courses/go-basics", Title: "Catalogue Index", IsSection: true},
		{Locale: "en", Course: "go-basics", Kind: "learning", Slug: "draft-note", Path: "learn/courses/go-basics/learning/draft-note", Title: "Draft Lamp", Draft: true, BodyHTML: "<p>Unpublished.</p>"},
		{Locale: "en", Path: "about-ayokoding", Title: "About", SectionTitle: "Start", BodyHTML: "<p>Plain text here.</p>"},
	}
}

// courseTitles names each course the way the course catalog does.
func courseTitles() map[string]string {
	return map[string]string{"go-basics": "Go Basics"}
}

// TestBuildIndexesEachLocaleInItsOwnLanguage proves a page of the tree is found under its own locale only.
func TestBuildIndexesEachLocaleInItsOwnLanguage(t *testing.T) {
	t.Parallel()
	index := search.Build(content.NewFakeStore(treeOfBothLocales()).Searchable(), courseTitles(), 4)
	english := index.Search("hello", "en", 20)
	if len(english) != 1 || english[0].URL != "/en/learn/courses/go-basics/learning/hello-world" {
		t.Fatalf("English query results = %+v, want the English lesson only", english)
	}
	indonesian := index.Search("halo", "id", 20)
	if len(indonesian) != 1 || indonesian[0].URL != "/id/learn/courses/go-basics/learning/hello-world" {
		t.Fatalf("Indonesian query results = %+v, want the Indonesian lesson only", indonesian)
	}
	if got := index.Search("hello", "id", 20); len(got) != 0 {
		t.Fatalf("an English word must not be found in id, got %+v", got)
	}
}

// TestBuildLeavesOutSectionsAndDrafts proves a section index and an unpublished draft are not searchable.
func TestBuildLeavesOutSectionsAndDrafts(t *testing.T) {
	t.Parallel()
	index := search.Build(content.NewFakeStore(treeOfBothLocales()).Searchable(), courseTitles(), 4)
	if got := index.Search("hello", "en", 20); len(got) != 1 {
		t.Fatalf("the visible lesson must be indexed, got %d results", len(got))
	}
	for _, term := range []string{"catalogue", "lamp"} {
		if got := index.Search(term, "en", 20); len(got) != 0 {
			t.Fatalf("query %q must not reach a section or a draft, got %+v", term, got)
		}
	}
}

// TestBuildNamesALessonByItsCourseTitle proves the section path of a course lesson is its course title.
func TestBuildNamesALessonByItsCourseTitle(t *testing.T) {
	t.Parallel()
	index := search.Build(content.NewFakeStore(treeOfBothLocales()).Searchable(), courseTitles(), 4)
	results := index.Search("hello", "en", 20)
	if len(results) != 1 || results[0].Section != "Go Basics" {
		t.Fatalf("lesson section = %+v, want the course title Go Basics", results)
	}
}

// TestBuildNamesAPageOutsideCoursesBySectionTitle proves a generic page without a course keeps its section title.
func TestBuildNamesAPageOutsideCoursesBySectionTitle(t *testing.T) {
	t.Parallel()
	index := search.Build(content.NewFakeStore(treeOfBothLocales()).Searchable(), courseTitles(), 4)
	results := index.Search("about", "en", 20)
	if len(results) != 1 || results[0].Section != "Start" || results[0].URL != "/en/about-ayokoding" {
		t.Fatalf("generic page = %+v, want URL /en/about-ayokoding in section Start", results)
	}
}

// TestBuildExcerptIsTheTextAroundTheMatchOrTheLeadingText proves a result's excerpt is the body text around the query's
// match, and the opening words of the page when the body lacks the query's text (D43, AYB-036). The static description
// is no longer the excerpt of a search result.
func TestBuildExcerptIsTheTextAroundTheMatchOrTheLeadingText(t *testing.T) {
	t.Parallel()
	index := search.Build(content.NewFakeStore(treeOfBothLocales()).Searchable(), courseTitles(), 4)
	if results := index.Search("hello", "en", 20); len(results) != 1 || results[0].Excerpt != "Print hello & greet." {
		t.Fatalf("match excerpt = %+v, want Print hello & greet.", results)
	}
	if results := index.Search("about", "en", 20); len(results) != 1 || results[0].Excerpt != "Plain text here." {
		t.Fatalf("leading-text excerpt = %+v, want Plain text here.", results)
	}
}

// TestBuildBodyIsPlainTextClippedToItsOpeningWords proves markup is not indexed and words past the opening 2000
// characters are not searchable, as the previous site's pre-built index clips its bodies.
func TestBuildBodyIsPlainTextClippedToItsOpeningWords(t *testing.T) {
	t.Parallel()
	long := content.Page{
		Locale: "en", Course: "go-basics", Kind: "learning", Slug: "clipped",
		Path: "learn/courses/go-basics/learning/clipped", Title: "Clipped",
		BodyHTML: "<p>Opening <b>marker</b> words " + strings.Repeat("filler ", 400) + "zeppelin</p>",
	}
	index := search.Build(content.NewFakeStore([]content.Page{long}).Searchable(), courseTitles(), 4)
	if got := index.Search("marker", "en", 20); len(got) != 1 {
		t.Fatalf("opening body word results = %d, want 1", len(got))
	}
	if got := index.Search("zeppelin", "en", 20); len(got) != 0 {
		t.Fatalf("word past the clip must not be indexed, got %+v", got)
	}
}

// TestBuildKeepsToolEntriesInEveryLocale proves the two tool pages are searchable in both locales, with no tree at all.
func TestBuildKeepsToolEntriesInEveryLocale(t *testing.T) {
	t.Parallel()
	index := search.Build(nil, nil, 4)
	english := index.Search("benchmark", "en", 20)
	if len(english) != 1 || english[0].Kind != "tool" || english[0].URL != "/en/tools/ai-benchmark" {
		t.Fatalf("English tool results = %+v, want the benchmark tool", english)
	}
	indonesian := index.Search("benchmark", "id", 20)
	if len(indonesian) != 1 || indonesian[0].URL != "/id/tools/ai-benchmark" {
		t.Fatalf("Indonesian tool results = %+v, want the benchmark tool", indonesian)
	}
}

// TestToolEntriesAreFoundByTheirDisplayedNames proves each tool answers to the name its locale's tools index shows, and to
// the keywords the earlier index used, so existing queries keep working (AYB-082, P8T-03, EWT-03, UWT-020).
func TestToolEntriesAreFoundByTheirDisplayedNames(t *testing.T) {
	t.Parallel()
	index := search.Build(nil, nil, 4)
	cases := []struct{ locale, query, url string }{
		{"en", "cost of living", "/en/tools/cost-of-living-calculator"},
		{"en", "Cost of Living Calculator", "/en/tools/cost-of-living-calculator"},
		{"en", "Cost Calculator", "/en/tools/cost-of-living-calculator"},
		{"en", "calculator", "/en/tools/cost-of-living-calculator"},
		{"en", "AI Model Benchmark", "/en/tools/ai-benchmark"},
		{"en", "AI Benchmark", "/en/tools/ai-benchmark"},
		{"en", "benchmark", "/en/tools/ai-benchmark"},
		{"id", "kalkulator", "/id/tools/cost-of-living-calculator"},
		{"id", "Kalkulator Biaya Hidup", "/id/tools/cost-of-living-calculator"},
		{"id", "calculator", "/id/tools/cost-of-living-calculator"},
		{"id", "tolok ukur", "/id/tools/ai-benchmark"},
		{"id", "Tolok Ukur Model AI", "/id/tools/ai-benchmark"},
		{"id", "AI Benchmark", "/id/tools/ai-benchmark"},
		{"id", "benchmark", "/id/tools/ai-benchmark"},
	}
	for _, testCase := range cases {
		results := index.Search(testCase.query, testCase.locale, 20)
		found := false
		for _, entry := range results {
			if entry.URL == testCase.url && entry.Kind == "tool" && entry.Locale == testCase.locale {
				found = true
			}
		}
		if !found {
			t.Fatalf("query %q in %s = %+v, want the tool at %s", testCase.query, testCase.locale, results, testCase.url)
		}
	}
}
