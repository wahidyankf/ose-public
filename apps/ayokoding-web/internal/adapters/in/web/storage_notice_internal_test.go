package web

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestLessonReservesTheStorageNoticeSlotAboveTheHeading(t *testing.T) {
	t.Parallel()
	server := NewServer(Config{Port: 3102}, SeedFixtureDeps("parity", CannedSources()))
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/en/learn/courses/go-basics/learning/hello-world", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("lesson status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	slot := strings.Index(body, `data-progress-slot="storage-notice"`)
	heading := strings.Index(body, "<h1>")
	if slot == -1 || heading == -1 || slot > heading {
		t.Fatal("a lesson must reserve its storage-notice slot above the heading")
	}
	if !strings.Contains(body[slot:heading], "data-progress-blocked") {
		t.Fatal("the storage-notice slot must hold the blocked-storage notice")
	}
}
