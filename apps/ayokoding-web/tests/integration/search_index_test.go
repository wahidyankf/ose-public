package integration_test

import (
	"os"
	"runtime"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/search"
)

// realOnlyPage is the English page whose title word absinthe occurs in no fixture and no Indonesian page.
const realOnlyPage = "/en/learn/legacy/software-engineering/programming-languages/elixir/in-the-field/graphql-absinthe"

// TestSearchIndexFindsARealCorpusTitleWordInItsLocale proves the index built from the checked-in corpus finds a title
// word that exists only in the real corpus, and keeps an English word out of the Indonesian locale.
func TestSearchIndexFindsARealCorpusTitleWordInItsLocale(t *testing.T) {
	t.Parallel()
	store, err := corpus.LoadFS(os.DirFS(contentRealRoot(t)))
	if err != nil {
		t.Fatalf("load real corpus: %v", err)
	}
	index := search.Build(store.Searchable(), nil, runtime.GOMAXPROCS(0))

	found := false
	for _, entry := range index.Search("absinthe", "en", 20) {
		found = found || entry.URL == realOnlyPage
	}
	if !found {
		t.Fatalf("the real-corpus page %s is not found by its title word", realOnlyPage)
	}
	if got := index.Search("absinthe", "id", 20); len(got) != 0 {
		t.Fatalf("an English title word must not be found in id, got %d results", len(got))
	}
}

// TestSearchIndexKeepsIndonesianResultsInTheIndonesianLocale proves an Indonesian title word returns Indonesian pages
// only.
func TestSearchIndexKeepsIndonesianResultsInTheIndonesianLocale(t *testing.T) {
	t.Parallel()
	store, err := corpus.LoadFS(os.DirFS(contentRealRoot(t)))
	if err != nil {
		t.Fatalf("load real corpus: %v", err)
	}
	results := search.Build(store.Searchable(), nil, runtime.GOMAXPROCS(0)).Search("gelombang", "id", 20)
	if len(results) == 0 {
		t.Fatal("the Indonesian title word must find its real-corpus page")
	}
	for _, entry := range results {
		if !strings.HasPrefix(entry.URL, "/id/") {
			t.Fatalf("Indonesian result %s is outside the id locale", entry.URL)
		}
	}
}
