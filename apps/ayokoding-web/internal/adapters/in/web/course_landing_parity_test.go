package web_test

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// sequenceLandingDeps is a course with a root overview, a learning section (learning/overview and setup), and a dated
// section node, the shape of the earlier TypeScript site's accounting-foundations course.
func sequenceLandingDeps() web.Deps {
	deps := courseLandingDeps()
	date := time.Date(2026, time.August, 15, 0, 0, 0, 0, time.UTC)
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn/courses/go-basics", Title: "Go Basics", Course: "go-basics", Kind: "learning", IsSection: true, Weight: 1, Date: date},
		{Locale: "en", Course: "go-basics", Kind: "learning", Slug: "overview", Path: "learn/courses/go-basics/overview", Title: "Overview", Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics/learning", Title: "Learning", Course: "go-basics", Kind: "learning", IsSection: true, Weight: 2},
		{Locale: "en", Course: "go-basics", Kind: "learning", Slug: "overview", Path: "learn/courses/go-basics/learning/overview", Title: "Learning overview", Weight: 1},
		{Locale: "en", Course: "go-basics", Kind: "learning", Slug: "setup", Path: "learn/courses/go-basics/learning/setup", Title: "Setup", Weight: 2},
	})
	return deps
}

func landingBody(t *testing.T, deps web.Deps) string {
	t.Helper()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, deps).Handler()
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/en/learn/courses/go-basics", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", recorder.Code)
	}
	return recorder.Body.String()
}

// TestCourseLandingCountsTheLessonSequenceFromItsStart proves the landing counts and starts the lesson sequence the
// earlier TypeScript site uses: the learning pages from learning/overview, not the root overview. The old landing shows "0 of 2 pages
// done" and starts "Start course" at learning/overview (resolveCourseStartSlug).
func TestCourseLandingCountsTheLessonSequenceFromItsStart(t *testing.T) {
	t.Parallel()
	body := landingBody(t, sequenceLandingDeps())
	if !strings.Contains(body, `data-total="2"`) {
		t.Fatalf("course landing must count the two learning pages from learning/overview, not the root overview")
	}
	if !strings.Contains(body, `href="/en/learn/courses/go-basics/learning/overview"`) {
		t.Fatalf("Start course must open learning/overview, as the old landing does")
	}
}

// TestCourseLandingShowsTheOldProgressBlock proves the landing shows the old progress block above the start button: a
// status line, the count, a bar, and the storage line, before the lesson contents (the old CourseProgressSummary).
func TestCourseLandingShowsTheOldProgressBlock(t *testing.T) {
	t.Parallel()
	body := landingBody(t, sequenceLandingDeps())
	for _, want := range []string{`data-course-status`, `data-course-fill`, `data-course-saved`, "Not started", "0 of 2 pages done"} {
		if !strings.Contains(body, want) {
			t.Fatalf("course landing must show the old progress block with %q", want)
		}
	}
	if strings.Index(body, "data-course-status") > strings.Index(body, `class="course-start-link"`) {
		t.Fatalf("the progress block must sit above the start button, as the old header slot does")
	}
}

// TestCourseLandingShowsLastUpdated proves the landing shows the course's last-updated line after its contents, as the
// old course page does (August 15, 2026 for accounting-foundations).
func TestCourseLandingShowsLastUpdated(t *testing.T) {
	t.Parallel()
	body := landingBody(t, sequenceLandingDeps())
	if !strings.Contains(body, "data-last-updated") || !strings.Contains(body, "August 15, 2026") {
		t.Fatalf("course landing must show its last-updated date")
	}
}
