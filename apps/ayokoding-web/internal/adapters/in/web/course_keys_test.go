package web_test

import (
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// listedKeysAfter reads the space-separated data-lessons value that follows a marker in a rendered page. It fails the test
// when the marker or the value is missing, so a surface that stopped listing its pages cannot pass.
func listedKeysAfter(t *testing.T, page, body, marker string) []string {
	t.Helper()
	start := strings.Index(body, marker)
	if start < 0 {
		t.Fatalf("%s: marker %q is missing", page, marker)
	}
	rest := body[start:]
	const attr = `data-lessons="`
	at := strings.Index(rest, attr)
	if at < 0 {
		t.Fatalf("%s: no data-lessons after %q", page, marker)
	}
	rest = rest[at+len(attr):]
	return strings.Fields(rest[:strings.Index(rest, `"`)])
}

// TestPathRowAndLessonListTheCourseLandingsPageKeys proves that the course landing, the path row, and the lesson context
// bar of one course list one page-key set: the course's sequence from its start page. A published page outside that
// sequence, here the top-level overview that the walk does not reach, is never listed, so no surface counts it.
func TestPathRowAndLessonListTheCourseLandingsPageKeys(t *testing.T) {
	t.Parallel()
	const pathID = "careers/fundamentally-strong/software-engineer"
	deps := startCourseDeps([]coursepaths.LearningPath{{
		ID: pathID, Title: "Software Engineer", Category: "careers", Arc: "fundamentally-strong",
		Phases: []coursepaths.Phase{{Name: "Foundations", Kind: "core", Courses: []string{startCourse}}},
	}},
		learningSection(),
		lessonNode("beginner", 1),
		content.Page{Locale: "en", Course: startCourse, Kind: "course", Slug: "overview", Path: "learn/courses/" + startCourse + "/overview", Title: "Overview", Weight: 0},
	)
	course := getPage(t, deps, "/en/learn/courses/"+startCourse)
	path := getPage(t, deps, "/en/learn/paths/"+pathID)
	lesson := getPage(t, deps, "/en/learn/courses/"+startCourse+"/learning/beginner")

	want := []string{"beginner"}
	if got := listedKeysAfter(t, "course landing", course, `data-course-progress`); strings.Join(got, " ") != "beginner" {
		t.Fatalf("course landing lists %v, want %v", got, want)
	}
	if got := listedKeysAfter(t, "path row", path, `data-course="`+startCourse+`"`); strings.Join(got, " ") != "beginner" {
		t.Fatalf("path row lists %v, want %v (the course's own sequence, not every published page)", got, want)
	}
	if got := listedKeysAfter(t, "lesson context bar", lesson, `data-course-progress`); strings.Join(got, " ") != "beginner" {
		t.Fatalf("lesson context bar lists %v, want %v", got, want)
	}
}

// TestCourseLandingListsTheRouteOfEachPageKey proves the contents hook carries each listed page's route path in the same
// order as its key, so the browser marks the contents link of a page whose key is not its slug (the track overview is key
// "learning" at route learning/overview).
func TestCourseLandingListsTheRouteOfEachPageKey(t *testing.T) {
	t.Parallel()
	deps := startCourseDeps(nil,
		learningSection(),
		content.Page{Locale: "en", Course: startCourse, Kind: "learning", Slug: "learning", Path: "learn/courses/" + startCourse + "/learning/overview", Title: "Overview", Weight: 1},
		lessonNode("beginner", 2),
	)
	body := getPage(t, deps, "/en/learn/courses/"+startCourse)
	requireAll(t, "course contents hook", body, []string{
		`data-lessons="learning beginner"`,
		`data-lesson-paths="learn/courses/start-me/learning/overview learn/courses/start-me/learning/beginner"`,
	})
}
