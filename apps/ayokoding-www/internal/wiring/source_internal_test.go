package wiring

import (
	"io/fs"
	"testing"
	"testing/fstest"
)

// TestSourceDigestCoversEveryByteAndTheDraftSetting proves the digest changes for an edited, renamed, or added file, a
// changed draft setting, and an added root, and holds still for identical trees.
func TestSourceDigestCoversEveryByteAndTheDraftSetting(t *testing.T) {
	t.Parallel()
	tree := fstest.MapFS{"en/a.md": {Data: []byte("alpha")}, "en/b.md": {Data: []byte("beta")}}
	base := mustSourceDigest(t, []fs.FS{tree}, false)
	if again := mustSourceDigest(t, []fs.FS{fstest.MapFS{"en/a.md": {Data: []byte("alpha")}, "en/b.md": {Data: []byte("beta")}}}, false); again != base {
		t.Fatalf("identical trees digested as %q and %q", base, again)
	}
	edited := fstest.MapFS{"en/a.md": {Data: []byte("alpha!")}, "en/b.md": {Data: []byte("beta")}}
	renamed := fstest.MapFS{"en/c.md": {Data: []byte("alpha")}, "en/b.md": {Data: []byte("beta")}}
	changed := map[string]string{
		"an edited file":      mustSourceDigest(t, []fs.FS{edited}, false),
		"a renamed file":      mustSourceDigest(t, []fs.FS{renamed}, false),
		"the draft setting":   mustSourceDigest(t, []fs.FS{tree}, true),
		"an added root":       mustSourceDigest(t, []fs.FS{tree, fstest.MapFS{"x.md": {Data: []byte("x")}}}, false),
		"a split of one tree": mustSourceDigest(t, []fs.FS{fstest.MapFS{"en/a.md": {Data: []byte("alpha")}}, fstest.MapFS{"en/b.md": {Data: []byte("beta")}}}, false),
	}
	for name, got := range changed {
		if got == base {
			t.Fatalf("%s kept the digest %q", name, base)
		}
	}
}

// TestSourceDigestReportsUnreadableTrees proves a root that refuses to open, or a file that refuses to read, is an error.
func TestSourceDigestReportsUnreadableTrees(t *testing.T) {
	t.Parallel()
	if _, err := sourceDigest([]fs.FS{refusingFS{}}, false); err == nil {
		t.Fatal("a refused root digested without an error")
	}
	refusedFile := unreadableFileFS{fstest.MapFS{"refused.md": {Data: []byte("x")}}}
	if _, err := sourceDigest([]fs.FS{refusedFile}, false); err == nil {
		t.Fatal("a refused file digested without an error")
	}
}

// mustSourceDigest digests the roots and fails the test on an error.
func mustSourceDigest(t *testing.T, roots []fs.FS, showDrafts bool) string {
	t.Helper()
	digest, err := sourceDigest(roots, showDrafts)
	if err != nil {
		t.Fatalf("sourceDigest: %v", err)
	}
	return digest
}

// refusingFS refuses to open anything.
type refusingFS struct{}

func (refusingFS) Open(string) (fs.File, error) { return nil, fs.ErrPermission }

// unreadableFileFS lists every file but refuses to open refused.md, so the digest must report the read.
type unreadableFileFS struct{ fs.FS }

func (u unreadableFileFS) Open(name string) (fs.File, error) {
	if name == "refused.md" {
		return nil, fs.ErrPermission
	}
	return u.FS.Open(name)
}
