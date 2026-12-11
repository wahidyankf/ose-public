package web_test

import (
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// TestLearnHomeContinueCardCarriesItsCatalog proves the Learn home hands the Continue card what the browser resumes from:
// the start card's labels, each path's title, link, courses, and core, and each course's title, landing, and page keys
// and links in sequence order (AYB-096, AYB-097, AYB-098).
func TestLearnHomeContinueCardCarriesItsCatalog(t *testing.T) {
	t.Parallel()
	const pathID = "careers/fundamentally-strong/software-engineer"
	deps := startCourseDeps([]coursepaths.LearningPath{{
		ID: pathID, Title: "Software Engineer", Category: "careers", Arc: "fundamentally-strong",
		Phases: []coursepaths.Phase{{Name: "Foundations", Kind: "core", Courses: []string{startCourse}}},
	}},
		learningSection(),
		lessonNode("beginner", 1),
		lessonNode("advanced", 2),
	)
	body := getPage(t, deps, "/en/learn")
	requireAll(t, "Learn home continue card", body, []string{
		`data-continue-card`,
		`data-continue-choose-label="Choose a path"`,
		`data-continue-start-href="/en/learn#career-paths"`,
		`data-continue-start-label="Start: {title}"`,
		`data-continue-next-label="Continue: {title}"`,
		`data-continue-finished-label="You finished the core of {title}."`,
		`data-continue-view-label="View path"`,
		`data-continue-path="` + pathID + `"`,
		`data-continue-title="Software Engineer"`,
		`data-continue-href="/en/learn/paths/` + pathID + `"`,
		`data-continue-members="start-me"`,
		`data-continue-core="start-me"`,
		`data-continue-course="start-me"`,
		`data-continue-title="Start Me"`,
		`data-continue-keys="beginner advanced"`,
		`data-continue-hrefs="/en/learn/courses/start-me/learning/beginner /en/learn/courses/start-me/learning/advanced"`,
	})
}

// TestIndonesianLearnHomeResumesCourseWithoutIndonesianPage proves the Indonesian Learn home's Continue card resumes a
// course with no Indonesian page from its English lessons (AYB-119, UWT-02): the course has English lessons and no
// Indonesian page, so its hooks carry the English landing, keys, and page links instead of an empty set the card can
// never match.
func TestIndonesianLearnHomeResumesCourseWithoutIndonesianPage(t *testing.T) {
	t.Parallel()
	body := getPage(t, englishOnlyCourseDeps(), "/id/learn")
	requireAll(t, "Indonesian Learn home Continue card", body, []string{
		`data-continue-course="go-basics"`,
		`data-continue-href="/en/learn/courses/go-basics"`,
		`data-continue-keys="setup hello-world"`,
		`data-continue-hrefs="/en/learn/courses/go-basics/learning/setup /en/learn/courses/go-basics/learning/hello-world"`,
	})
	if strings.Contains(body, `data-continue-href="/id/learn/courses/go-basics"`) {
		t.Error("Indonesian Continue card offers the not-found landing /id/learn/courses/go-basics")
	}
}

// TestCourseLandingCarriesTheStartControlsContinueData proves the course landing's start link names the labels the
// browser uses to continue or review the course, and lists each page with its title and link (AYB-100), and that the
// landing carries the visit hook with the path it was opened with (AYB-099).
func TestCourseLandingCarriesTheStartControlsContinueData(t *testing.T) {
	t.Parallel()
	const pathID = "careers/fundamentally-strong/software-engineer"
	deps := startCourseDeps([]coursepaths.LearningPath{{
		ID: pathID, Title: "Software Engineer", Category: "careers", Arc: "fundamentally-strong",
		Phases: []coursepaths.Phase{{Name: "Foundations", Kind: "core", Courses: []string{startCourse}}},
	}},
		learningSection(),
		lessonNode("beginner", 1),
		lessonNode("advanced", 2),
	)
	body := getPage(t, deps, "/en/learn/courses/"+startCourse+"?path="+pathID)
	requireAll(t, "course landing start control", body, []string{
		`class="course-start-link"`,
		`href="/en/learn/courses/start-me/learning/beginner?path=` + pathID + `"`,
		`data-progress-control="course-primary"`,
		`data-course-start`,
		`data-course="start-me"`,
		`data-path="` + pathID + `"`,
		`data-continue-label="Continue course"`,
		`data-review-label="Review course"`,
		`<ol hidden data-course-pages>`,
		`<li data-key="beginner" data-href="/en/learn/courses/start-me/learning/beginner">beginner</li>`,
		`<li data-key="advanced" data-href="/en/learn/courses/start-me/learning/advanced">advanced</li>`,
		`data-progress-visit`,
		`data-course="start-me"`,
		`data-path="` + pathID + `"`,
	})

	plain := getPage(t, deps, "/en/learn/courses/"+startCourse)
	requireAll(t, "course landing without a path", plain, []string{
		`data-course-start`,
		`data-course="start-me"`,
		`data-path=""`,
		`data-progress-visit`,
		`data-course="start-me"`,
		`data-path=""`,
	})
}

// TestLessonCarriesItsCourseVisitHook proves a course lesson carries the visit hook the browser records its course from,
// with no path when the lesson was opened without one (AYB-099).
func TestLessonCarriesItsCourseVisitHook(t *testing.T) {
	t.Parallel()
	deps := startCourseDeps(nil,
		learningSection(),
		lessonNode("beginner", 1),
	)
	body := getPage(t, deps, "/en/learn/courses/"+startCourse+"/learning/beginner")
	requireAll(t, "lesson visit hook", body, []string{
		`data-progress-visit`,
		`data-course="start-me"`,
		`data-path=""`,
	})
}
