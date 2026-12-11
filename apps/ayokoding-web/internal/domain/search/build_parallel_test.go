package search_test

import (
	"fmt"
	"strconv"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/search"
)

// letterWord spells a number with letters, so each page has one word the search tokenizer keeps and no other page shares.
func letterWord(n int) string {
	word := ""
	var wordSb14 strings.Builder
	for _, digit := range strconv.Itoa(n) {
		wordSb14.WriteString(string(rune('a' + digit - '0')))
	}
	word += wordSb14.String()
	return "word" + word
}

// TestBuildFindsEveryPageOfALargeTree proves that building the index over many pages keeps each page findable under
// its own URL. The build runs pages concurrently, so this guards the per-page entries staying with their own pages.
func TestBuildFindsEveryPageOfALargeTree(t *testing.T) {
	t.Parallel()
	const count = 400
	pages := make([]content.Page, 0, count)
	for n := range count {
		path := fmt.Sprintf("learn/courses/go-basics/learning/lesson-%03d", n)
		pages = append(pages, content.Page{
			Locale: "en", Course: "go-basics", Kind: "learning", Slug: fmt.Sprintf("lesson-%03d", n), Path: path,
			Title: "Lesson " + letterWord(n), BodyHTML: "<p>body " + letterWord(n) + " text</p>",
		})
	}
	index := search.Build(content.NewFakeStore(pages).Searchable(), courseTitles, 8)
	for n := range count {
		want := fmt.Sprintf("/en/learn/courses/go-basics/learning/lesson-%03d", n)
		results := index.Search(letterWord(n), "en", 5)
		if len(results) == 0 || results[0].URL != want {
			t.Fatalf("query %q results = %+v, want first result %s", letterWord(n), results, want)
		}
	}
}

// TestBuildWithoutAWorkerCountStillIndexesEveryPage proves a worker count below one builds with one worker, so a caller
// that sizes the build at zero still gets every page indexed.
func TestBuildWithoutAWorkerCountStillIndexesEveryPage(t *testing.T) {
	t.Parallel()
	pages := []content.Page{{
		Locale: "en", Course: "go-basics", Kind: "learning", Slug: "lesson-one", Path: "learn/courses/go-basics/learning/lesson-one",
		Title: "Lesson " + letterWord(1), BodyHTML: "<p>body " + letterWord(1) + " text</p>",
	}}
	index := search.Build(content.NewFakeStore(pages).Searchable(), courseTitles, 0)
	if results := index.Search(letterWord(1), "en", 5); len(results) == 0 {
		t.Fatalf("query %q found nothing with a zero worker count", letterWord(1))
	}
}
