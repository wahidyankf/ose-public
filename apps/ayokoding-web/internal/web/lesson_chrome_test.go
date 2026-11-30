package web

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func lessonBody(t *testing.T, target string) string {
	t.Helper()
	server := NewServer(Config{Port: 3102}, SeedFixtureDeps("parity", CannedSources))
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, target, nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("GET %s status = %d, want 200", target, recorder.Code)
	}
	return recorder.Body.String()
}

func TestLessonShowsTheContextBarWithItsCourseAndPlace(t *testing.T) {
	body := lessonBody(t, "/en/learn/courses/go-basics/learning/hello-world")
	for _, want := range []string{
		`data-progress-slot="context-bar"`,
		`href="/en/learn/courses/go-basics"`,
		"Go Basics",
		"Page 2 of",
		"data-course-count",
		"data-course-fill",
	} {
		if !strings.Contains(body, want) {
			t.Fatalf("the lesson context bar misses %q", want)
		}
	}
}

func TestLessonNavRowFallsBackToTheCourseAndOffersTheNextLesson(t *testing.T) {
	body := lessonBody(t, "/en/learn/courses/go-basics/learning/setup")
	for _, want := range []string{
		`data-lesson-nav`,
		`data-back-course`,
		`href="/en/learn/courses/go-basics"`,
		`data-progress-control="lesson-primary"`,
		"Next: Hello World",
		"Mark complete",
	} {
		if !strings.Contains(body, want) {
			t.Fatalf("the first lesson's nav row misses %q", want)
		}
	}
}
