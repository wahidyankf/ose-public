package web

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

func lessonBody(t *testing.T, target string) string {
	t.Helper()
	server := NewServer(Config{Port: 3102}, SeedFixtureDeps("parity", CannedSources()))
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, target, nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("GET %s status = %d, want 200", target, recorder.Code)
	}
	return recorder.Body.String()
}

func TestLessonShowsTheContextBarWithItsCourseAndPlace(t *testing.T) {
	t.Parallel()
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
	t.Parallel()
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

func TestLessonChromeFallsBackToEnglishForAnUnknownLocale(t *testing.T) {
	t.Parallel()
	server := NewServer(Config{Port: 3102}, SeedFixtureDeps("parity", CannedSources()))
	chrome := server.lessonChromeFor("fr", content.Page{Course: "go-basics", Path: "learn/courses/go-basics/setup"}, "", false, pageLink{})
	if chrome.ContextLabel != "Lesson location" || chrome.BackLabel != "Back to the course" {
		t.Fatalf("chrome labels = %q, %q, want the English fallback", chrome.ContextLabel, chrome.BackLabel)
	}
	if chrome.CourseURL != "/fr/learn/courses/go-basics" {
		t.Fatalf("course URL = %q, want the locale of the request", chrome.CourseURL)
	}
}
