package search_test

import (
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/search"
)

// TestSearchExcerptWindowsAroundTheMatch proves a result's excerpt is the text around the first match of the query, 60
// characters either side, with an ellipsis on each cut side, as the earlier TypeScript site's excerpt does. AYB-036 asks for a matching
// excerpt; the static description the index carried did not match the query (D43).
func TestSearchExcerptWindowsAroundTheMatch(t *testing.T) {
	t.Parallel()
	body := strings.Repeat("alpha ", 20) + "the matching go term sits here" + strings.Repeat(" omega", 20)
	index := search.NewIndex([]search.Entry{
		{Title: "Walk", Section: "Go", Excerpt: "static description", URL: "/en/learn/x", Locale: "en", Kind: "lesson", Body: body},
	})

	results := index.Search("go", "en", 20)
	if len(results) != 1 {
		t.Fatalf("results = %d, want 1", len(results))
	}
	excerpt := results[0].Excerpt
	if excerpt == "static description" {
		t.Fatalf("excerpt must come from the body around the match, not the static description")
	}
	if !strings.Contains(excerpt, "go term sits here") {
		t.Fatalf("excerpt %q must contain the matching text", excerpt)
	}
	if !strings.HasPrefix(excerpt, "...") || !strings.HasSuffix(excerpt, "...") {
		t.Fatalf("excerpt %q must carry the ellipsis on each cut side", excerpt)
	}
}
