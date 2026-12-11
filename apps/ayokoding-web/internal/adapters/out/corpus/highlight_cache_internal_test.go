package corpus

import (
	"errors"
	"fmt"
	"html"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"testing"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// tagPattern matches one markup tag, so a test can compare the text two bodies carry.
var tagPattern = regexp.MustCompile(`<[^>]+>`)

// lessonFixture is a one-lesson source with a highlighted go block, a plain block, and a Mermaid block.
func lessonFixture(number int) string {
	return "---\ntitle: Lesson " + strconv.Itoa(number) + "\nweight: 1\n---\n\n" +
		"```go\npackage main\n\nvar n = " + strconv.Itoa(number) + "\n```\n\n" +
		"```text\nplain " + strconv.Itoa(number) + "\n```\n\n" +
		"```mermaid\ngraph TD; A-->B\n```\n"
}

// lessonPath is the canonical route of lesson number.
func lessonPath(number int) string {
	return fmt.Sprintf("learn/courses/go-basics/learning/lesson-%02d", number)
}

// lessonTree returns an in-memory corpus of count lessons, keyed by source path.
func lessonTree(count int) fstest.MapFS {
	tree := fstest.MapFS{}
	for number := range count {
		tree[fmt.Sprintf("en/%s.md", lessonPath(number))] = &fstest.MapFile{Data: []byte(lessonFixture(number))}
	}
	return tree
}

// loadedLesson loads the tree and returns the store with the page of lesson number.
func loadedLesson(t *testing.T, tree fstest.MapFS, number int) (*content.FakeStore, content.Page) {
	t.Helper()
	store, _, page := loadedLessonWithHighlighter(t, tree, number)
	return store, page
}

// loadedLessonWithHighlighter is loadedLesson that also returns the highlighter the loader attached.
func loadedLessonWithHighlighter(t *testing.T, tree fstest.MapFS, number int) (*content.FakeStore, *highlighter, content.Page) {
	t.Helper()
	store, highlighter, err := load(tree)
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	page, ok := lookupPage(store, lessonPath(number))
	if !ok {
		t.Fatalf("lesson %d is not published", number)
	}
	return store, highlighter, page
}

// lookupPage returns the published en page at path.
func lookupPage(store *content.FakeStore, path string) (content.Page, bool) {
	for _, page := range store.Published("en") {
		if page.Path == path {
			return page, true
		}
	}
	return content.Page{}, false
}

// textOf returns the text a body carries: its tags removed and its entities decoded.
func textOf(body string) string {
	return html.UnescapeString(tagPattern.ReplaceAllString(body, ""))
}

// TestLoadedBodyIsPlainAndDisplayedBodyIsHighlighted pins the split the loader makes: BodyHTML is the plain render that
// search reads, DisplayHTML is the highlighted render a reader sees, and both carry the same text.
func TestLoadedBodyIsPlainAndDisplayedBodyIsHighlighted(t *testing.T) {
	t.Parallel()
	store, page := loadedLesson(t, lessonTree(1), 0)
	if strings.Contains(page.BodyHTML, "tok-") {
		t.Fatalf("the loaded body carries token spans; it must stay plain: %q", page.BodyHTML)
	}
	shown := store.DisplayHTML(page)
	if !strings.Contains(shown, "tok-") {
		t.Fatalf("the displayed body carries no token spans: %q", shown)
	}
	if textOf(shown) != textOf(page.BodyHTML) {
		t.Fatalf("the displayed text differs from the plain text:\n%q\n%q", textOf(shown), textOf(page.BodyHTML))
	}
}

// TestDisplayHTMLServesTheCacheOnRepeatReads proves a second read of one page returns the first render from the cache.
func TestDisplayHTMLServesTheCacheOnRepeatReads(t *testing.T) {
	t.Parallel()
	store, highlighter, page := loadedLessonWithHighlighter(t, lessonTree(1), 0)
	first := store.DisplayHTML(page)
	second := store.DisplayHTML(page)
	if first != second {
		t.Fatalf("a repeat read changed the body")
	}
	if _, ok := highlighter.cache.get(page.Source); !ok {
		t.Fatalf("the first read did not enter the cache")
	}
}

// publishedLessons looks up the first count lessons of lessonTree, failing when one is not published.
func publishedLessons(t *testing.T, store *content.FakeStore, count int) []content.Page {
	t.Helper()
	pages := make([]content.Page, count)
	for number := range pages {
		page, ok := lookupPage(store, lessonPath(number))
		if !ok {
			t.Fatalf("lesson %d is not published", number)
		}
		pages[number] = page
	}
	return pages
}

// readRefreshingFirst renders every page in order, reading lesson 0 again once the cache is full so lesson 1 becomes
// the least recently used entry. It returns lesson 0's first rendering.
func readRefreshingFirst(store *content.FakeStore, pages []content.Page) string {
	first := store.DisplayHTML(pages[0])
	for number := 1; number < highlightLimit; number++ {
		store.DisplayHTML(pages[number])
	}
	store.DisplayHTML(pages[0])
	for number := highlightLimit; number < len(pages); number++ {
		store.DisplayHTML(pages[number])
	}
	return first
}

// TestHighlightCacheIsBoundedAndEvictsLeastRecentlyUsed proves the cache never holds more than highlightLimit bodies,
// that a read refreshes an entry, and that an evicted page renders again to the same body.
func TestHighlightCacheIsBoundedAndEvictsLeastRecentlyUsed(t *testing.T) {
	t.Parallel()
	count := highlightLimit + 3
	store, highlighter, err := load(lessonTree(count))
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	pages := publishedLessons(t, store, count)
	first := readRefreshingFirst(store, pages)
	if got := highlighter.cache.order.Len(); got != highlightLimit {
		t.Fatalf("the cache holds %d bodies, want the limit %d", got, highlightLimit)
	}
	if _, ok := highlighter.cache.get(pages[0].Source); !ok {
		t.Fatalf("the refreshed lesson was evicted")
	}
	if _, ok := highlighter.cache.get(pages[1].Source); ok {
		t.Fatalf("the least recently used lesson was not evicted")
	}
	if again := store.DisplayHTML(pages[1]); again == "" || !strings.Contains(again, "tok-") {
		t.Fatalf("an evicted lesson did not render again with token spans")
	}
	if store.DisplayHTML(pages[0]) != first {
		t.Fatalf("the refreshed lesson changed after the others were read")
	}
}

// TestDisplayHTMLIsSafeForConcurrentReaders reads every page from several goroutines at once, so the race detector sees
// the shared cache and the shared source; every reader gets the same body for a page.
func TestDisplayHTMLIsSafeForConcurrentReaders(t *testing.T) {
	t.Parallel()
	const count = 6
	store, err := LoadFS(lessonTree(count))
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	want := make([]string, count)
	pages := make([]content.Page, count)
	for number := range pages {
		page, ok := lookupPage(store, lessonPath(number))
		if !ok {
			t.Fatalf("lesson %d is not published", number)
		}
		pages[number] = page
		want[number] = store.DisplayHTML(page)
	}
	var readers sync.WaitGroup
	for range 4 {
		readers.Go(func() {
			for number, page := range pages {
				if store.DisplayHTML(page) != want[number] {
					t.Errorf("a concurrent reader got a different body for lesson %d", number)
				}
			}
		})
	}
	readers.Wait()
}

// TestHighlightCachePutKeepsAnExistingEntry proves a second put for one path keeps the first body.
func TestHighlightCachePutKeepsAnExistingEntry(t *testing.T) {
	t.Parallel()
	cache := newHighlightCache()
	cache.put("en/a.md", "first")
	cache.put("en/a.md", "second")
	if got, ok := cache.get("en/a.md"); !ok || got != "first" {
		t.Fatalf("the cache holds %q, want the first body", got)
	}
	if cache.order.Len() != 1 {
		t.Fatalf("the cache holds %d entries, want one", cache.order.Len())
	}
}

// unreadableAfterLoad is a corpus whose sources read normally until failing is set, as a removed source would.
type unreadableAfterLoad struct {
	fstest.MapFS

	failing *bool
}

func (corpus unreadableAfterLoad) ReadFile(name string) ([]byte, error) {
	if *corpus.failing {
		return nil, errors.New("source removed after load")
	}
	return corpus.MapFS.ReadFile(name)
}

// TestDisplayHTMLFallsBackToThePlainBodyWhenSourceIsGone proves a page whose source cannot be read again still shows
// its loaded body with the same text, instead of an empty page.
func TestDisplayHTMLFallsBackToThePlainBodyWhenSourceIsGone(t *testing.T) {
	t.Parallel()
	failing := false
	corpus := unreadableAfterLoad{MapFS: lessonTree(1), failing: &failing}
	store, err := LoadFS(corpus)
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	page, ok := lookupPage(store, lessonPath(0))
	if !ok {
		t.Fatalf("lesson 0 is not published")
	}
	failing = true
	if got := store.DisplayHTML(page); got != page.BodyHTML {
		t.Fatalf("an unreadable source must show the loaded body, got %q", got)
	}
}

// TestDisplayHTMLOfAPageWithoutSourceIsItsBody proves a seeded page, which has no source to highlight, shows BodyHTML.
func TestDisplayHTMLOfAPageWithoutSourceIsItsBody(t *testing.T) {
	t.Parallel()
	store := content.NewFakeStore(nil)
	page := content.Page{Title: "Seeded", BodyHTML: "<p>seeded body</p>"}
	if got := store.DisplayHTML(page); got != "<p>seeded body</p>" {
		t.Fatalf("a seeded page must show its BodyHTML, got %q", got)
	}
}

// TestHighlightOfAPageWithoutSourceDefersToTheBody proves the highlighter declines a seeded page, which has no source
// to render, so the catalog shows that page's BodyHTML.
func TestHighlightOfAPageWithoutSourceDefersToTheBody(t *testing.T) {
	t.Parallel()
	hl := newHighlighter(lessonTree(1))
	if html, ok := hl.Highlight(content.Page{BodyHTML: "<p>seeded body</p>"}); ok || html != "" {
		t.Fatalf("Highlight of a page without source = %q, %v; want no highlighted body", html, ok)
	}
}
