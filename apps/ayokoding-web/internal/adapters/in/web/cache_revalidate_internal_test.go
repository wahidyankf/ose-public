package web

import (
	"net/http"
	"testing"
)

// TestDiscoveryDocumentsAnswerNotModifiedOnRevalidation proves the sitemap, the feed, and robots revalidate like pages:
// a matching validator gets 304 with no body and the same policy.
func TestDiscoveryDocumentsAnswerNotModifiedOnRevalidation(t *testing.T) {
	t.Parallel()
	handler := NewServer(Config{Port: DefaultPort}, SeedFixtureDeps(FixtureParity, CannedSources())).Handler()
	for _, target := range []string{"/sitemap.xml", "/feed.xml", "/robots.txt"} {
		first := cacheExchange(t, handler, target, nil)
		if first.Code != http.StatusOK {
			t.Fatalf("GET %s status = %d, want 200", target, first.Code)
		}
		validator := first.Header().Get("ETag")
		again := cacheExchange(t, handler, target, http.Header{"If-None-Match": {validator}})
		if again.Code != http.StatusNotModified || again.Body.Len() != 0 {
			t.Fatalf("revalidated GET %s = %d with %d body bytes, want 304 with none", target, again.Code, again.Body.Len())
		}
		if got := again.Header().Get("Cache-Control"); got != "public, max-age=0, must-revalidate" {
			t.Fatalf("revalidated GET %s Cache-Control = %q", target, got)
		}
	}
}

// TestUnfingerprintedVendorAndFaviconAnswerNotModifiedOnRevalidation proves the vendored library and the favicon, which
// carry no fingerprint, revalidate with a validator and answer 304 to a match.
func TestUnfingerprintedVendorAndFaviconAnswerNotModifiedOnRevalidation(t *testing.T) {
	t.Parallel()
	handler := NewServer(Config{Port: DefaultPort}, SeedFixtureDeps(FixtureParity, CannedSources())).Handler()
	for _, target := range []string{"/assets/vendor/mermaid/mermaid.min.js", "/favicon.ico"} {
		first := cacheExchange(t, handler, target, nil)
		if first.Code != http.StatusOK {
			t.Fatalf("GET %s status = %d, want 200", target, first.Code)
		}
		again := cacheExchange(t, handler, target, http.Header{"If-None-Match": {first.Header().Get("ETag")}})
		if again.Code != http.StatusNotModified || again.Body.Len() != 0 {
			t.Fatalf("revalidated GET %s = %d with %d body bytes, want 304 with none", target, again.Code, again.Body.Len())
		}
	}
}
