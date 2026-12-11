package search_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/search"
)

// TestEntryPathReadsLikeTheOldDialog proves a result's section path matches the old search dialog's formatSectionPath
// (P6C-09, search dialog results): the URL's segments without the locale and without the page's own slug, each dash
// word capitalised, joined with " / ".
func TestEntryPathReadsLikeTheOldDialog(t *testing.T) {
	t.Parallel()
	cases := []struct {
		name  string
		entry search.Entry
		want  string
	}{
		{
			name:  "nested lesson",
			entry: search.Entry{Locale: "en", URL: "/en/learn/courses/capstone-data-pipeline/learning/capstone/governed-path"},
			want:  "Learn / Courses / Capstone Data Pipeline / Learning / Capstone",
		},
		{
			name:  "top-level tool page",
			entry: search.Entry{Locale: "en", URL: "/en/tools/ai-benchmark"},
			want:  "Tools",
		},
		{
			name:  "root page has no path",
			entry: search.Entry{Locale: "en", URL: "/en"},
			want:  "",
		},
		{
			name:  "single-segment page has no section path",
			entry: search.Entry{Locale: "en", URL: "/en/about"},
			want:  "",
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			if got := tc.entry.Path(); got != tc.want {
				t.Fatalf("Path() = %q, want %q", got, tc.want)
			}
		})
	}
}
