package integration_test

import (
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

// appRoot resolves the ayokoding-web app root from this package's location, so the documentation check reads the
// checked-in files in any checkout layout.
func appRoot(t *testing.T) string {
	t.Helper()
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("runtime caller unavailable")
	}
	return filepath.Join(filepath.Dir(file), "..", "..")
}

// TestDocumentedSettingsNameTheSiteOrigin locks the documentation half of the origin setting: the example environment
// file and the app README both name AYOKODING_WEB_SITE_URL and its default, so an operator can find them. The check
// reads the repository files, which only the integration scope may do.
func TestDocumentedSettingsNameTheSiteOrigin(t *testing.T) {
	t.Parallel()
	root := appRoot(t)
	for _, name := range []string{".env.example", "README.md"} {
		raw, err := os.ReadFile(filepath.Join(root, name))
		if err != nil {
			t.Fatalf("read %s: %v", name, err)
		}
		text := string(raw)
		if !strings.Contains(text, "AYOKODING_WEB_SITE_URL") {
			t.Fatalf("%s does not name the setting AYOKODING_WEB_SITE_URL", name)
		}
		if !strings.Contains(text, "https://www.ayokoding.com") {
			t.Fatalf("%s does not name the default origin https://www.ayokoding.com for AYOKODING_WEB_SITE_URL", name)
		}
	}
}
