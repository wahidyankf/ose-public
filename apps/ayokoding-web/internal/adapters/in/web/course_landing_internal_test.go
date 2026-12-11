package web

import (
	"testing"
)

// TestCourseLandingHrefFallsBackToThePublishedLocale proves the offered course link (AYB-117, R2-01): the requested
// locale's landing when the course has a page there, the fallback locale's landing when it does not, and the
// requested locale's URL when the course is published in neither. Pure: the same maps always give the same link.
func TestCourseLandingHrefFallsBackToThePublishedLocale(t *testing.T) {
	t.Parallel()
	here := map[string]bool{"go-basics": true}
	fallback := map[string]bool{"go-basics": true, "web": true, "go-web": true}
	for _, testCase := range []struct{ locale, course, want string }{
		{"id", "go-basics", "/id/learn/courses/go-basics"},
		{"id", "web", "/en/learn/courses/web"},
		{"id", "outline-only", "/id/learn/courses/outline-only"},
		{"en", "web", "/en/learn/courses/web"},
		{"en", "outline-only", "/en/learn/courses/outline-only"},
	} {
		if got := courseLandingHref(testCase.locale, here, fallback, testCase.course); got != testCase.want {
			t.Errorf("courseLandingHref(%q, %q) = %q, want %q", testCase.locale, testCase.course, got, testCase.want)
		}
	}
}
