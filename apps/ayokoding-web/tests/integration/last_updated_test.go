package integration_test

import (
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// realCorpusGet starts the launcher's default configuration over httptest on the real repository and returns the 200
// body of one GET.
func realCorpusGet(t *testing.T, path string) string {
	t.Helper()
	working, err := os.Getwd()
	if err != nil {
		t.Fatalf("Getwd: %v", err)
	}
	noLauncher := func(string) (string, bool) { return "", false }
	cfg, err := web.ResolveConfig(nil, noLauncher)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	deps, err := wiring.SeedDeps(cfg, web.Sources{Environment: noLauncher, Root: os.DirFS, Working: working})
	if err != nil {
		t.Fatalf("SeedDeps: %v", err)
	}
	server := httptest.NewServer(web.NewServer(cfg, deps).Handler())
	t.Cleanup(server.Close)

	response, err := httpGet(t, http.DefaultClient, server.URL+path)
	if err != nil {
		t.Fatalf("GET %s: %v", path, err)
	}
	defer closeBody(t, response)
	if response.StatusCode != http.StatusOK {
		t.Fatalf("GET %s = %d, want 200", path, response.StatusCode)
	}
	body, err := io.ReadAll(response.Body)
	if err != nil {
		t.Fatalf("read %s: %v", path, err)
	}
	return string(body)
}

// TestDefaultStartEmitsTheLastUpdatedUTCInstant checks the real corpus over HTTP. Both witnesses are published
// 2026-07-14T00:00:00+07:00, which is the UTC instant 2026-07-13T17:00:00Z, so the text is the UTC date, July 13,
// and the client-zone hook names the instant the browser script formats.
func TestDefaultStartEmitsTheLastUpdatedUTCInstant(t *testing.T) {
	t.Parallel()
	const instant = `<time datetime="2026-07-13T17:00:00Z" data-last-updated>July 13, 2026</time>`
	for _, path := range []string{
		"/en/learn/courses/just-enough-python/learning/beginner",
		"/en/learn/courses/just-enough-python/learning",
	} {
		body := realCorpusGet(t, path)
		if !strings.Contains(body, "data-last-updated") {
			t.Fatalf("GET %s: the last-updated date has no client-zone hook; its <time> must carry data-last-updated", path)
		}
		if !strings.Contains(body, instant) {
			t.Fatalf("GET %s: want the last-updated date as %s", path, instant)
		}
	}
}
