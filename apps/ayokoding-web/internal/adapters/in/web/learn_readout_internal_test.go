package web

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// TestPathReadoutReadsInTheLocaleAsTheOldPhoneBannerDoes proves the readout keeps the old phone banner's lowercase prefix in
// both locales, so the line reads "on path · course k of N" and "pada jalur · kursus k dari N" (old www path-banner, the
// pathsOnPathPrefix, pathsCourseWordLower, and pathsOfWord translations).
func TestPathReadoutReadsInTheLocaleAsTheOldPhoneBannerDoes(t *testing.T) {
	t.Parallel()
	path := coursepaths.LearningPath{Phases: []coursepaths.Phase{{Courses: []string{"a", "b"}}, {Courses: []string{"c"}}}}
	if got := pathReadout(true, path, "b"); got != "pada jalur · kursus 2 dari 3" {
		t.Fatalf("Indonesian readout = %q, want %q", got, "pada jalur · kursus 2 dari 3")
	}
	if got := pathReadout(false, path, "c"); got != "on path · course 3 of 3" {
		t.Fatalf("English readout = %q, want %q", got, "on path · course 3 of 3")
	}
}
