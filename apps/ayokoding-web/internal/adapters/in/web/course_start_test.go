package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// startCourse is the course every start-target test lands on: one catalog course with no path unless a test names one.
const startCourse = "start-me"

// startCourseDeps serves one course whose pages are the given nodes. Every node carries the course, and a learning
// page keeps the loader's key: a track overview has the key "learning", as the real corpus gives it.
func startCourseDeps(paths []coursepaths.LearningPath, pages ...content.Page) web.Deps {
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources)
	deps.Content = content.NewFakeStore(append([]content.Page{
		{Locale: "en", Course: startCourse, Path: "learn/courses/" + startCourse, Title: "Start Me", IsSection: true, Weight: 1},
	}, pages...))
	deps.Paths = coursepaths.NewFakeStore(paths, []coursepaths.Course{
		{ID: startCourse, Title: "Start Me", Description: "Start here", Format: "course", Category: "fundamentals"},
	}, nil)
	return deps
}

// learningSection is the learning track's section node, which the walk reads as a folder with an index.
func learningSection() content.Page {
	return content.Page{Locale: "en", Course: startCourse, Kind: "learning", Path: "learn/courses/" + startCourse + "/learning", Title: "Learning", IsSection: true, Weight: 1}
}

// lessonNode is one learning page of the course, keyed by its track-relative slug as the loader keys it.
func lessonNode(slug string, weight int) content.Page {
	return content.Page{Locale: "en", Course: startCourse, Kind: "learning", Slug: slug, Path: "learn/courses/" + startCourse + "/learning/" + slug, Title: slug, Weight: weight}
}

// englishOnlyCourseDeps serves the fixture paths with content where the course "go-basics" has English lessons and no
// Indonesian page: the fallback case of R2-01 and UWT-02. The backend-id path still holds go-basics, so the path
// syllabus and the Continue card read the same course.
func englishOnlyCourseDeps() web.Deps {
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources)
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn", Title: "Learn", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses", Title: "Courses", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics", Title: "Go Basics", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics/learning", Title: "Learning", IsSection: true, Weight: 1},
		{Locale: "en", Course: "go-basics", Slug: "setup", Title: "Setup", Weight: 0, BodyHTML: "<p>Prepare.</p>"},
		{Locale: "en", Course: "go-basics", Slug: "hello-world", Title: "Hello World", Weight: 1, BodyHTML: "<p>Hello.</p>"},
		{Locale: "id", Path: "learn", Title: "Belajar", IsSection: true, Weight: 1},
		{Locale: "id", Path: "learn/courses", Title: "Kursus", IsSection: true, Weight: 1},
	})
	return deps
}

// startHrefOf returns the course landing's start link target, or the empty string when the landing has no start link.
func startHrefOf(t *testing.T, deps web.Deps, target string) string {
	t.Helper()
	recorder := request(t, web.NewServer(web.Config{Port: web.DefaultPort}, deps).Handler(), http.MethodGet, target)
	if recorder.Code != http.StatusOK {
		t.Fatalf("GET %s = %d, want 200", target, recorder.Code)
	}
	body := recorder.Body.String()
	const marker = `class="course-start-link" href="`
	_, after, ok := strings.Cut(body, marker)
	if !ok {
		return ""
	}
	rest := after
	return rest[:strings.Index(rest, `"`)]
}

// TestCourseStartOpensTheLearningOverview proves the Start link opens the learning overview when it is a real page. The
// overview's key is "learning", so the old target doubled that segment and answered 404 on 174 courses.
func TestCourseStartOpensTheLearningOverview(t *testing.T) {
	t.Parallel()
	deps := startCourseDeps(nil,
		learningSection(),
		content.Page{Locale: "en", Course: startCourse, Kind: "learning", Slug: "learning", Path: "learn/courses/" + startCourse + "/learning/overview", Title: "Overview", Weight: 1},
		lessonNode("beginner", 2),
	)
	href := startHrefOf(t, deps, "/en/learn/courses/"+startCourse)
	if want := "/en/learn/courses/" + startCourse + "/learning/overview"; href != want {
		t.Fatalf("start href = %q, want %q", href, want)
	}
}

// TestCourseStartKeepsTheActivePath proves the start link keeps the reader's path as ?path= when the path holds the course.
func TestCourseStartKeepsTheActivePath(t *testing.T) {
	t.Parallel()
	const pathID = "careers/fundamentally-strong/software-engineer"
	deps := startCourseDeps([]coursepaths.LearningPath{{
		ID: pathID, Title: "Software Engineer", Category: "careers", Arc: "fundamentally-strong",
		Phases: []coursepaths.Phase{{Name: "Foundations", Kind: "core", Courses: []string{startCourse}}},
	}},
		learningSection(),
		lessonNode("beginner", 1),
	)
	href := startHrefOf(t, deps, "/en/learn/courses/"+startCourse+"?path="+pathID)
	if want := "/en/learn/courses/" + startCourse + "/learning/beginner?path=" + pathID; href != want {
		t.Fatalf("start href = %q, want %q", href, want)
	}
}

// TestCourseStartTakesTheFirstLearningPageDepthFirst proves that without a learning overview the start is the first leaf
// of the learning subtree: a child section with a lower weight comes before a sibling page, and its own leaf is the
// target, as the old resolveCourseStartSlug walks it.
func TestCourseStartTakesTheFirstLearningPageDepthFirst(t *testing.T) {
	t.Parallel()
	deps := startCourseDeps(nil,
		learningSection(),
		content.Page{Locale: "en", Course: startCourse, Kind: "learning", Path: "learn/courses/" + startCourse + "/learning/capstone", Title: "Capstone", IsSection: true, Weight: 0},
		content.Page{Locale: "en", Course: startCourse, Kind: "learning", Slug: "capstone/overview", Path: "learn/courses/" + startCourse + "/learning/capstone/overview", Title: "Capstone overview", Weight: 1},
		lessonNode("beginner", 1),
	)
	href := startHrefOf(t, deps, "/en/learn/courses/"+startCourse)
	if want := "/en/learn/courses/" + startCourse + "/learning/capstone/overview"; href != want {
		t.Fatalf("start href = %q, want %q", href, want)
	}
}

// TestCourseStartOrdersSiblingsByWeightThenSlug proves that sibling leaves order by weight, then by slug, when the
// learning overview is absent.
func TestCourseStartOrdersSiblingsByWeightThenSlug(t *testing.T) {
	t.Parallel()
	deps := startCourseDeps(nil,
		learningSection(),
		lessonNode("zeta", 1),
		lessonNode("alpha", 2),
		lessonNode("beta", 1),
	)
	href := startHrefOf(t, deps, "/en/learn/courses/"+startCourse)
	if want := "/en/learn/courses/" + startCourse + "/learning/beta"; href != want {
		t.Fatalf("start href = %q, want %q (weight 1, then slug)", href, want)
	}
}

// TestCourseStartSkipsASyntheticFolder proves a folder with no index page is not a start target: its pages are not
// listed under the learning track, so the first real leaf is the start.
func TestCourseStartSkipsASyntheticFolder(t *testing.T) {
	t.Parallel()
	deps := startCourseDeps(nil,
		learningSection(),
		content.Page{Locale: "en", Course: startCourse, Kind: "learning", Slug: "artifacts/tool", Path: "learn/courses/" + startCourse + "/learning/artifacts/tool", Title: "Tool", Weight: 0},
		lessonNode("beta", 1),
	)
	href := startHrefOf(t, deps, "/en/learn/courses/"+startCourse)
	if want := "/en/learn/courses/" + startCourse + "/learning/beta"; href != want {
		t.Fatalf("start href = %q, want %q", href, want)
	}
}

// TestCourseStartFallsBackToTheTopOverview proves that a course with no learning page starts at its top-level overview,
// whose route is the course root, not the learning track.
func TestCourseStartFallsBackToTheTopOverview(t *testing.T) {
	t.Parallel()
	deps := startCourseDeps(nil,
		content.Page{Locale: "en", Course: startCourse, Kind: "course", Slug: "overview", Path: "learn/courses/" + startCourse + "/overview", Title: "Overview", Weight: 1},
	)
	href := startHrefOf(t, deps, "/en/learn/courses/"+startCourse)
	if want := "/en/learn/courses/" + startCourse + "/overview"; href != want {
		t.Fatalf("start href = %q, want %q", href, want)
	}
}

// TestCourseWithNoStartPageHasNoStartLink proves a course whose pages are all out of the learning walk shows no start
// link, rather than a link to a page that does not exist.
func TestCourseWithNoStartPageHasNoStartLink(t *testing.T) {
	t.Parallel()
	deps := startCourseDeps(nil,
		content.Page{Locale: "en", Course: startCourse, Kind: "learning", Slug: "artifacts/tool", Path: "learn/courses/" + startCourse + "/learning/artifacts/tool", Title: "Tool", Weight: 0},
	)
	if href := startHrefOf(t, deps, "/en/learn/courses/"+startCourse); href != "" {
		t.Fatalf("start href = %q, want no start link", href)
	}
}

// TestLessonContextCountsFromTheStartPage proves the lesson context bar counts from the same start page as the Start
// link, so the first learning page of a course without an overview reads as page one.
func TestLessonContextCountsFromTheStartPage(t *testing.T) {
	t.Parallel()
	deps := startCourseDeps(nil,
		learningSection(),
		lessonNode("beta", 1),
		lessonNode("gamma", 2),
	)
	recorder := request(t, web.NewServer(web.Config{Port: web.DefaultPort}, deps).Handler(), http.MethodGet, "/en/learn/courses/"+startCourse+"/learning/beta")
	if recorder.Code != http.StatusOK {
		t.Fatalf("lesson status = %d, want 200", recorder.Code)
	}
	if !strings.Contains(recorder.Body.String(), "Page 1 of 2") {
		t.Fatal("the first learning page must read as page 1 of 2 from the start page")
	}
}
