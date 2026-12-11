package web_test

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// courseLandingDeps is one course with two lessons, a path that includes it, and the course's category and estimate.
func courseLandingDeps() web.Deps {
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources())
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn/courses/go-basics", Title: "Go Basics", Course: "go-basics", Kind: "learning", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics/learning", Title: "Learning", Course: "go-basics", Kind: "learning", IsSection: true, Weight: 2},
		{Locale: "en", Course: "go-basics", Kind: "learning", Slug: "setup", Path: "learn/courses/go-basics/learning/setup", Title: "Setup", Weight: 2},
		{Locale: "en", Course: "go-basics", Kind: "learning", Slug: "hello-world", Path: "learn/courses/go-basics/learning/hello-world", Title: "Hello World", Weight: 3},
	})
	deps.Paths = coursepaths.NewFakeStore(
		[]coursepaths.LearningPath{{
			ID:       "careers/fundamentally-strong/software-engineer",
			Title:    "Software Engineer",
			Category: "careers",
			Arc:      "fundamentally-strong",
			Phases:   []coursepaths.Phase{{Name: "Foundations", Kind: "core", Courses: []string{"go-basics"}}},
		}},
		[]coursepaths.Course{{
			ID: "go-basics", Title: "Go Basics", Description: "Learn Go", Format: "by-example",
			Category: "programming-languages", Hours: 19,
		}},
		nil,
	)
	return deps
}

// TestCourseLandingShowsItsHeaderAndContents proves the course landing shows the old header (its description, meta row,
// start link, and the paths that include it) above a "Course contents" list, inside the section frame with its sidebar,
// and keeps the progress hooks the progress island reads.
func TestCourseLandingShowsItsHeaderAndContents(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, courseLandingDeps()).Handler()
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/en/learn/courses/go-basics", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	for _, want := range []string{
		`class="content-layout"`,
		`aria-label="Course summary"`,
		"Learn Go",
		"Code by example",
		"About 19 h",
		"Programming languages",
		`href="/en/learn/courses/go-basics/learning/setup"`,
		"Start course",
		`href="/en/learn/paths/careers/fundamentally-strong/software-engineer"`,
		"Software Engineer",
		"Course contents",
		`data-course-progress`,
		`data-lessons=`,
		`data-completed-label="Completed"`,
		`data-count-pattern=`,
	} {
		if !strings.Contains(body, want) {
			t.Errorf("course landing is missing %q", want)
		}
	}
}
