package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
)

// TestNotFoundPageKeepsTheContentSidebar locks the 404 page of a content route in the old app's shape: the content
// frame with its sidebar, the English heading and sentence, and the usable navigation the not-found contract names.
func TestNotFoundPageKeepsTheContentSidebar(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()

	recorder := request(t, handler, http.MethodGet, "/en/learn/courses/not-a-real-parity-page")
	if recorder.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", recorder.Code)
	}
	body := recorder.Body.String()
	indexes(t, body,
		`lang="en"`,
		`data-sidebar-nav`,
		"Page Not Found",
		"The page you are looking for does not exist or has been moved.",
		`href="/en"`,
		`data-usable-nav`,
		`href="/en/learn/courses"`)
	if strings.Count(body, "<h1>") != 1 {
		t.Fatalf("the not-found page must keep one h1 for its heading")
	}
}

// TestNotFoundPageIsLocalisedInIndonesian keeps the Indonesian heading; the old app's English copy is not copied.
func TestNotFoundPageIsLocalisedInIndonesian(t *testing.T) {
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()

	recorder := request(t, handler, http.MethodGet, "/id/learn/courses/not-a-real-parity-page")
	if recorder.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", recorder.Code)
	}
	indexes(t, recorder.Body.String(), `lang="id"`, "Tidak ditemukan", `data-sidebar-nav`)
}
