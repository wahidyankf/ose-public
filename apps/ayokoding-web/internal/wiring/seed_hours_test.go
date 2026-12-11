package wiring_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"
)

// TestComposeCoursesKeepsTheEstimateAsHours proves the composer keeps the authored estimate as a number, for a plain
// number and for a quoted one, so a path card can total its courses' hours. A course with no estimate keeps zero.
func TestComposeCoursesKeepsTheEstimateAsHours(t *testing.T) {
	t.Parallel()
	courses, _ := wiring.ComposeCourses(seedFixtureTree(), "en")
	hours := map[string]float64{}
	for _, course := range courses {
		hours[course.ID] = course.Hours
	}
	if hours["go-basics"] != 19 {
		t.Errorf("go-basics hours = %v, want 19", hours["go-basics"])
	}
	if hours["minimal"] != 6 {
		t.Errorf("minimal hours = %v, want 6 from the quoted estimate", hours["minimal"])
	}
	if hours["outline-only"] != 0 {
		t.Errorf("outline-only hours = %v, want 0 without an estimate", hours["outline-only"])
	}
}
