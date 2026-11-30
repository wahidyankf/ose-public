package web

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestLastUpdatedDateUsesTheOldAppLocaleFormats(t *testing.T) {
	date := time.Date(2025, 3, 16, 0, 20, 0, 0, time.UTC)
	if got := lastUpdatedDate("en", date); got != "March 16, 2025" {
		t.Fatalf("en date = %q, want %q", got, "March 16, 2025")
	}
	if got := lastUpdatedDate("id", date); got != "16 Maret 2025" {
		t.Fatalf("id date = %q, want %q", got, "16 Maret 2025")
	}
	if got := lastUpdatedDate("en", time.Time{}); got != "" {
		t.Fatalf("a page without a date has no line, got %q", got)
	}
}

func TestLessonShowsItsLastUpdatedLine(t *testing.T) {
	server := NewServer(Config{Port: 3102}, SeedFixtureDeps("parity", CannedSources))
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/en/learn/courses/go-basics/learning/hello-world", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("lesson status = %d, want 200", recorder.Code)
	}
	if !strings.Contains(recorder.Body.String(), "Last updated March 16, 2025") {
		t.Fatal("a dated lesson must show its last-updated line below the body")
	}
}
