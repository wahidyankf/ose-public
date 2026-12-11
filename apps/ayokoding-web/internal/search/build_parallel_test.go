package search_test

import (
	"fmt"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/search"
)

// letterWord spells a number with letters, so each page has one word the search tokenizer keeps and no other page shares.
func letterWord(n int) string {
	word := ""
	for _, digit := range fmt.Sprint(n) {
		word += string(rune('a' + digit - '0'))
	}
	return "word" + word
}

// TestBuildFindsEveryPageOfALargeTree proves that building the index over many pages keeps each page findable under
// its own URL. The build runs pages concurrently, so this guards the per-page entries staying with their own pages.
func TestBuildFindsEveryPageOfALargeTree(t *testing.T) {
	const count = 400
	pages := make([]content.Page, 0, count)
	for n := range count {
		path := fmt.Sprintf("learn/courses/go-basics/learning/lesson-%03d", n)
		pages = append(pages, content.Page{
			Locale: "en", Course: "go-basics", Kind: "learning", Slug: fmt.Sprintf("lesson-%03d", n), Path: path,
			Title: "Lesson " + letterWord(n), BodyHTML: "<p>body " + letterWord(n) + " text</p>",
		})
	}
	index := search.Build(content.NewFakeStore(pages).Searchable(), courseTitles)
	for n := range count {
		want := fmt.Sprintf("/en/learn/courses/go-basics/learning/lesson-%03d", n)
		results := index.Search(letterWord(n), "en", 5)
		if len(results) == 0 || results[0].URL != want {
			t.Fatalf("query %q results = %+v, want first result %s", letterWord(n), results, want)
		}
	}
}
