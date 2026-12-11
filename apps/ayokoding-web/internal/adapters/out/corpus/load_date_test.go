package corpus_test

import (
	"testing"
	"testing/fstest"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"
)

// TestLoadFSReadsFrontmatterDate locks the publication date the feed and sitemap read: each date form the corpus uses
// parses to its instant, and a date that does not parse leaves the zero time.
func TestLoadFSReadsFrontmatterDate(t *testing.T) {
	t.Parallel()
	want := time.Date(2025, 3, 16, 0, 20, 0, 0, time.UTC)
	for _, testCase := range []struct {
		name string
		date string
		want time.Time
	}{
		{"rfc3339 with an offset", "2025-03-16T07:20:00+07:00", want},
		{"rfc3339 with fractional seconds", "2025-03-16T00:20:00.500Z", want.Add(500 * time.Millisecond)},
		{"rfc1123 gmt", "Sun, 16 Mar 2025 00:20:00 GMT", want},
		{"plain date", "2025-03-16", time.Date(2025, 3, 16, 0, 0, 0, 0, time.UTC)},
		{"slash date", "2025/03/16", time.Date(2025, 3, 16, 0, 0, 0, 0, time.UTC)},
		{"unparseable date", "sometime in March", time.Time{}},
	} {
		t.Run(testCase.name, func(t *testing.T) {
			t.Parallel()
			fsys := fstest.MapFS{
				"en/learn/courses/go-basics/learning/hello-world.md": contentFile("---\ntitle: Hello\ndate: " + testCase.date + "\n---\n\nBody.\n"),
			}
			store, err := corpus.LoadFS(fsys)
			if err != nil {
				t.Fatalf("LoadFS: %v", err)
			}
			node, ok := store.Lookup("en", "learn/courses/go-basics/learning/hello-world")
			if !ok {
				t.Fatal("lesson is not in the tree")
			}
			if !node.Date.Equal(testCase.want) {
				t.Fatalf("date %q parsed to %v, want %v", testCase.date, node.Date, testCase.want)
			}
		})
	}
}

// TestLoadFSLeavesDateZeroWhenAbsent locks that a source without a date keeps the zero time, so no pubDate or lastmod
// is invented for it.
func TestLoadFSLeavesDateZeroWhenAbsent(t *testing.T) {
	t.Parallel()
	fsys := fstest.MapFS{
		"en/learn/courses/go-basics/learning/hello-world.md": contentFile("---\ntitle: Hello\n---\n\nBody.\n"),
	}
	store, err := corpus.LoadFS(fsys)
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	node, ok := store.Lookup("en", "learn/courses/go-basics/learning/hello-world")
	if !ok {
		t.Fatal("lesson is not in the tree")
	}
	if !node.Date.IsZero() {
		t.Fatalf("absent date parsed to %v, want the zero time", node.Date)
	}
}
