package web

import (
	"html/template"
	"net/http"
	"net/http/httptest"
	"testing"
)

// statusFor runs one GET request through the server's full route table and returns the status it answers with.
func statusFor(t *testing.T, server *Server, target string) int {
	t.Helper()
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, target, nil))
	return recorder.Code
}

// TestAllowlistedScriptMissingFromTheBundleAnswersServerError proves a script that the allowlist names but the bundle
// does not hold is answered with a generic 500, not served empty and not allowed to crash the listener.
//
//nolint:paralleltest // swaps a package-level asset seam for the fault, so it runs alone
func TestAllowlistedScriptMissingFromTheBundleAnswersServerError(t *testing.T) {
	staticFiles["ghost.js"] = "assets/ghost.js"
	t.Cleanup(func() { delete(staticFiles, "ghost.js") })
	server := NewServer(Config{}, SeedFixtureDeps("", CannedSources))
	if status := statusFor(t, server, "/assets/js/ghost.js"); status != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500 for an allowlisted script missing from the bundle", status)
	}
}

// TestFaviconMissingFromTheBundleAnswersServerError proves an unreadable icon is answered with a generic 500.
//
//nolint:paralleltest // swaps a package-level asset seam for the fault, so it runs alone
func TestFaviconMissingFromTheBundleAnswersServerError(t *testing.T) {
	saved := faviconAsset
	faviconAsset = "assets/missing.svg"
	t.Cleanup(func() { faviconAsset = saved })
	server := NewServer(Config{}, SeedFixtureDeps("", CannedSources))
	if status := statusFor(t, server, "/favicon.ico"); status != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500 for an icon missing from the bundle", status)
	}
}

// TestFragmentTemplateFailureAnswersServerError proves an htmx fragment whose template cannot run is answered with a
// generic 500 instead of an empty or partial fragment.
func TestFragmentTemplateFailureAnswersServerError(t *testing.T) {
	t.Parallel()
	server := NewServer(Config{}, SeedFixtureDeps("", CannedSources))
	server.pages = template.Must(template.New("empty").Parse(""))
	for _, target := range []string{"/htmx/benchmark", "/htmx/calculator"} {
		if status := statusFor(t, server, target); status != http.StatusInternalServerError {
			t.Fatalf("%s status = %d, want 500 when its template cannot run", target, status)
		}
	}
}
