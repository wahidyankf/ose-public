package web_test

import (
	"regexp"
	"strings"
	"testing"
)

// TestCourseStatusCarriesTheIconOfEachState proves the course landing's status word carries the icon the old status label
// carries: a circle for not started, a dashed circle for in progress, and a circle with a check for done. The not-started
// icon shows at first render, and the other two stay hidden until the progress script moves the status (P8T-23, DWT-013).
// Behaviour: AYB-115.
// requireIconsInStatusRow fails unless the landing carries an icon for each status, each inside the status row.
func requireIconsInStatusRow(t *testing.T, body string) {
	t.Helper()
	for _, state := range []string{"not-started", "in-progress", "done"} {
		if !strings.Contains(body, `data-course-icon="`+state+`"`) {
			t.Fatalf("the course status has no %q icon", state)
		}
	}
	row := strings.Index(body, `class="course-progress-row"`)
	count := strings.Index(body, "data-course-count")
	if row < 0 || count < 0 {
		t.Fatal("the course progress row or its count is missing")
	}
	for _, state := range []string{"not-started", "in-progress", "done"} {
		at := strings.Index(body, `data-course-icon="`+state+`"`)
		if at < row || at > count {
			t.Fatalf("the %q icon sits outside the course status row", state)
		}
	}
}

func TestCourseStatusCarriesTheIconOfEachState(t *testing.T) {
	t.Parallel()
	body := landingBody(t, sequenceLandingDeps())
	requireIconsInStatusRow(t, body)
	// The tag is read with its runs of whitespace collapsed, so a line break inside it never hides its hidden attribute.
	tag := func(state string) string {
		found := regexp.MustCompile(`<svg[^>]*data-course-icon="` + state + `"[^>]*>`).FindString(body)
		return strings.Join(strings.Fields(found), " ")
	}
	if notStarted := tag("not-started"); notStarted == "" || strings.Contains(notStarted, " hidden") {
		t.Fatalf("the not-started icon must show at first render, got %q", notStarted)
	}
	for _, state := range []string{"in-progress", "done"} {
		if icon := tag(state); !strings.Contains(icon, " hidden") {
			t.Fatalf("the %q icon must stay hidden until progress moves the status, got %q", state, icon)
		}
	}
}
