package web

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestLastUpdatedDateUsesTheOldAppLocaleFormats(t *testing.T) {
	t.Parallel()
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
	t.Parallel()
	server := NewServer(Config{Port: 3102}, SeedFixtureDeps("parity", CannedSources()))
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/en/learn/courses/go-basics/learning/hello-world", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("lesson status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	if !strings.Contains(body, `<p class="last-updated">`) || !strings.Contains(body, "Last updated") || !strings.Contains(body, "March 16, 2025</time>") {
		t.Fatal("a dated lesson must show its last-updated line below the body")
	}
}

// A publication instant with a +07:00 offset is converted to UTC before it is formatted: 2025-03-17T00:20:00+07:00 is
// 2025-03-16T17:20:00Z, so the text is the UTC date, March 16, and the instant is the UTC one.
func TestLastUpdatedUsesTheUTCInstantAndDate(t *testing.T) {
	t.Parallel()
	jakarta := time.FixedZone("UTC+7", 7*60*60)
	text, instant := lastUpdated("en", time.Date(2025, 3, 17, 0, 20, 0, 0, jakarta))
	if text != "March 16, 2025" || instant != "2025-03-16T17:20:00Z" {
		t.Fatalf("en = (%q, %q), want (%q, %q)", text, instant, "March 16, 2025", "2025-03-16T17:20:00Z")
	}
	text, instant = lastUpdated("id", time.Date(2025, 3, 17, 0, 20, 0, 0, jakarta))
	if text != "16 Maret 2025" || instant != "2025-03-16T17:20:00Z" {
		t.Fatalf("id = (%q, %q), want (%q, %q)", text, instant, "16 Maret 2025", "2025-03-16T17:20:00Z")
	}
	text, instant = lastUpdated("en", time.Time{})
	if text != "" || instant != "" {
		t.Fatalf("a page without a date has neither text nor instant, got (%q, %q)", text, instant)
	}
}

// getDocument serves one GET through the server's handler and returns the 200 body.
func getDocument(t *testing.T, server *Server, path string) string {
	t.Helper()
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, path, nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("GET %s status = %d, want 200", path, recorder.Code)
	}
	return recorder.Body.String()
}

// The lesson's publication instant is 2025-03-16T00:20:00Z, so its UTC date is March 16.
func TestLessonTimeCarriesTheUTCInstantAndTheClientZoneHook(t *testing.T) {
	t.Parallel()
	server := NewServer(Config{Port: 3102}, SeedFixtureDeps("parity", CannedSources()))
	body := getDocument(t, server, "/en/learn/courses/go-basics/learning/hello-world")
	if !strings.Contains(body, "data-last-updated") {
		t.Fatal("the last-updated date has no client-zone hook: its <time> must carry data-last-updated so the browser script can format it in the reader's zone")
	}
	const want = `<time datetime="2025-03-16T00:20:00Z" data-last-updated>March 16, 2025</time>`
	if !strings.Contains(body, want) {
		t.Fatalf("a dated lesson must wrap its last-updated date in %s", want)
	}
}

// The section's publication instant is 2025-03-17T00:20:00+07:00, which is 2025-03-16T17:20:00Z. The text is the
// UTC date, March 16, not the March 17 of the authored offset, and the instant is the UTC one.
func TestSectionTimeCarriesTheUTCInstantAndTheClientZoneHook(t *testing.T) {
	t.Parallel()
	server := NewServer(Config{Port: 3102}, SeedFixtureDeps("parity", CannedSources()))
	body := getDocument(t, server, "/en/learn/courses/go-basics/learning")
	if !strings.Contains(body, "data-last-updated") {
		t.Fatal("the section last-updated date has no client-zone hook: its <time> must carry data-last-updated so the browser script can format it in the reader's zone")
	}
	const want = `<time datetime="2025-03-16T17:20:00Z" data-last-updated>March 16, 2025</time>`
	if !strings.Contains(body, want) {
		t.Fatalf("a dated section must wrap its last-updated date in %s", want)
	}
}
