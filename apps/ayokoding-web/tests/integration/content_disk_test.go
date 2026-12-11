package integration_test

import (
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// writeContentTree materializes files under dir, the disk shape the operating
// system adapter reads.
func writeContentTree(t *testing.T, dir string, files map[string]string) {
	t.Helper()
	for name, body := range files {
		full := filepath.Join(dir, filepath.FromSlash(name))
		if err := os.MkdirAll(filepath.Dir(full), 0o750); err != nil {
			t.Fatalf("mkdir fixture: %v", err)
		}
		if err := os.WriteFile(full, []byte(body), 0o600); err != nil {
			t.Fatalf("write fixture: %v", err)
		}
	}
}

// contentDiskFixture is a small learn/ tree with one invalid source and one
// dangling symlink, the on-disk cases the loader must diagnose.
func contentDiskFixture(t *testing.T) string {
	t.Helper()
	dir := t.TempDir()
	lesson := "---\ntitle: Beginner\ndescription: Fixture page\n---\n\nBody.\n"
	writeContentTree(t, dir, map[string]string{
		"en/learn/courses/go-basics/learning/beginner.md": lesson,
		"en/learn/courses/go-basics/learning/bad.md":      "---\n:\tbad\n---\n\nBroken.\n",
		"en/learn/courses/go-basics/overview.md":          lesson,
	})
	ghost := filepath.Join(dir, "en", "learn", "courses", "go-basics", "learning", "ghost.md")
	if err := os.Symlink("no-such-target.md", ghost); err != nil {
		t.Fatalf("symlink fixture: %v", err)
	}
	return dir
}

func TestContentLoadsDiskFixtureThroughOperatingSystemAdapter(t *testing.T) {
	t.Parallel()
	store, err := corpus.LoadFS(os.DirFS(contentDiskFixture(t)))
	if err != nil {
		t.Fatalf("LoadFS over disk: %v", err)
	}
	if _, ok := store.Lookup("en", "learn/courses/go-basics/learning/beginner"); !ok {
		t.Fatal("disk lesson must resolve")
	}
	if _, ok := store.Lookup("en", "learn/courses/go-basics/overview"); !ok {
		t.Fatal("disk course overview must resolve to the course slug")
	}
	diagnostics := strings.Join(store.Diagnostics(), "\n")
	for _, marker := range []string{"bad.md", "ghost.md"} {
		if !strings.Contains(diagnostics, marker) {
			t.Fatalf("diagnostics must identify %q, got %q", marker, diagnostics)
		}
	}
}

func TestContentMissingDiskRootFails(t *testing.T) {
	t.Parallel()
	if _, err := corpus.LoadFS(os.DirFS(filepath.Join(t.TempDir(), "no-such-root"))); err == nil {
		t.Fatal("missing content root on disk must fail")
	}
}

// contentRealRoot resolves the checked-in content tree.
func contentRealRoot(t *testing.T) string {
	t.Helper()
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("runtime.Caller cannot locate this test file")
	}
	root := filepath.Join(filepath.Dir(file), "..", "..", "content")
	if _, err := os.Stat(filepath.Join(root, "en", "learn", "courses")); err != nil {
		t.Fatalf("real corpus unavailable: %v", err)
	}
	return root
}

// requireTitled fails unless the English page at path is published with the title. what names the page and want the
// expectation in the failure.
func requireTitled(t *testing.T, store *content.FakeStore, path, title, what, want string) {
	t.Helper()
	page, found := store.Lookup("en", path)
	if !found || page.Title != title {
		t.Fatalf("%s = %+v, %v; want %s", what, page, found, want)
	}
}

func TestContentLoadsRealCorpusFromDisk(t *testing.T) {
	t.Parallel()
	store, err := corpus.LoadFS(os.DirFS(contentRealRoot(t)))
	if err != nil {
		t.Fatalf("real corpus must load without collisions: %v", err)
	}
	if got := len(store.Published("en")); got < 1500 {
		t.Fatalf("real en pages = %d, want at least 1500", got)
	}
	page, found := store.Lookup("en", "learn/courses/backend-essentials-with-go/learning/beginner")
	if !found || page.Title != "Beginner Examples" || page.Kind != "learning" {
		t.Fatalf("real lesson = %+v, %v; want Beginner Examples/learning", page, found)
	}
	requireTitled(t, store, "learn/courses/backend-essentials-with-go/learning/overview", "Overview", "real kind overview", "track landing")
	requireTitled(t, store, "learn/legacy/software-engineering/automation-testing/tools/vitest/by-example/intermediate", "Intermediate",
		"real legacy page", "Intermediate")
	if len(store.Published("id")) != 0 {
		t.Fatal("id locale has no learn/ tree and must contribute no pages")
	}
	if len(store.Diagnostics()) == 0 {
		t.Fatal("real load must record skip diagnostics")
	}
}
