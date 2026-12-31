package wiring

import (
	"io/fs"
	"testing"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/out/corpus"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/out/manifestfs"
)

// contentTree is the content root as the digest reads it: the markdown sources the loader reads under each locale.
func contentTree(root fs.FS) sourceTree {
	return sourceTree{root: root, files: corpus.SourcePaths}
}

// manifestTree is the manifests root as the digest reads it: the JSON documents the loader reads.
func manifestTree(root fs.FS) sourceTree {
	return sourceTree{root: root, files: manifestfs.DocumentPaths}
}

// TestSourceDigestCoversEveryByteAndTheDraftSetting proves the digest changes for an edited, renamed, or added file, a
// changed draft setting, and an added root, and holds still for identical trees.
func TestSourceDigestCoversEveryByteAndTheDraftSetting(t *testing.T) {
	t.Parallel()
	tree := fstest.MapFS{"en/a.md": {Data: []byte("alpha")}, "en/b.md": {Data: []byte("beta")}}
	base := mustSourceDigest(t, []sourceTree{contentTree(tree)}, false)
	same := fstest.MapFS{"en/a.md": {Data: []byte("alpha")}, "en/b.md": {Data: []byte("beta")}}
	if again := mustSourceDigest(t, []sourceTree{contentTree(same)}, false); again != base {
		t.Fatalf("identical trees digested as %q and %q", base, again)
	}
	edited := fstest.MapFS{"en/a.md": {Data: []byte("alpha!")}, "en/b.md": {Data: []byte("beta")}}
	renamed := fstest.MapFS{"en/c.md": {Data: []byte("alpha")}, "en/b.md": {Data: []byte("beta")}}
	manifests := fstest.MapFS{"careers/x.json": {Data: []byte("x")}}
	changed := map[string]string{
		"an edited file":      mustSourceDigest(t, []sourceTree{contentTree(edited)}, false),
		"a renamed file":      mustSourceDigest(t, []sourceTree{contentTree(renamed)}, false),
		"the draft setting":   mustSourceDigest(t, []sourceTree{contentTree(tree)}, true),
		"an added root":       mustSourceDigest(t, []sourceTree{contentTree(tree), manifestTree(manifests)}, false),
		"a split of one tree": mustSourceDigest(t, []sourceTree{contentTree(fstest.MapFS{"en/a.md": {Data: []byte("alpha")}}), contentTree(fstest.MapFS{"en/b.md": {Data: []byte("beta")}})}, false),
	}
	for name, got := range changed {
		if got == base {
			t.Fatalf("%s kept the digest %q", name, base)
		}
	}
}

// TestSourceDigestCoversEditsToTheManifestRoot proves an edited manifest changes the digest, so the manifests root is
// really part of the snapshot.
func TestSourceDigestCoversEditsToTheManifestRoot(t *testing.T) {
	t.Parallel()
	content := fstest.MapFS{"en/a.md": {Data: []byte("alpha")}}
	base := mustSourceDigest(t, []sourceTree{contentTree(content), manifestTree(fstest.MapFS{"careers/backend.json": {Data: []byte("{}")}})}, false)
	edited := mustSourceDigest(t, []sourceTree{contentTree(content), manifestTree(fstest.MapFS{"careers/backend.json": {Data: []byte(`{"title":"Edited"}`)}})}, false)
	if edited == base {
		t.Fatalf("an edited manifest kept the digest %q", base)
	}
}

// TestSourceDigestReadsOnlyWhatTheLoaderReads proves a file the loader never reads, a stray entry or a root-level
// markdown file or a non-JSON manifest neighbour, does not change the digest.
func TestSourceDigestReadsOnlyWhatTheLoaderReads(t *testing.T) {
	t.Parallel()
	content := fstest.MapFS{"en/a.md": {Data: []byte("alpha")}}
	manifests := fstest.MapFS{"careers/backend.json": {Data: []byte("{}")}}
	base := mustSourceDigest(t, []sourceTree{contentTree(content), manifestTree(manifests)}, false)
	strayContent := fstest.MapFS{"en/a.md": {Data: []byte("alpha")}, "en/notes.txt": {Data: []byte("stray")}, "README.md": {Data: []byte("root")}}
	strayManifests := fstest.MapFS{"careers/backend.json": {Data: []byte("{}")}, "careers/notes.md": {Data: []byte("stray")}}
	if got := mustSourceDigest(t, []sourceTree{contentTree(strayContent), manifestTree(strayManifests)}, false); got != base {
		t.Fatalf("stray files the loader never reads digested as %q, want %q", got, base)
	}
}

// TestSourceDigestToleratesWhatTheLoaderTolerates proves a subtree or an entry the loader skips does not fail the
// digest, and digests as if it were absent: the loader never reads it, so the served page cannot depend on it.
func TestSourceDigestToleratesWhatTheLoaderTolerates(t *testing.T) {
	t.Parallel()
	without := mustSourceDigest(t, []sourceTree{contentTree(fstest.MapFS{"en/a.md": {Data: []byte("alpha")}})}, false)
	refused := refusingPathsFS{
		FS: fstest.MapFS{
			"en/a.md":         {Data: []byte("alpha")},
			"en/private/b.md": {Data: []byte("beta")},
			"en/stray.txt":    {Data: []byte("stray")},
		},
		refused: map[string]bool{"en/private": true, "en/stray.txt": true},
	}
	if got := mustSourceDigest(t, []sourceTree{contentTree(refused)}, false); got != without {
		t.Fatalf("an unreadable subtree and stray entry digested as %q, want the digest of the tree without them, %q", got, without)
	}
}

// TestSourceDigestToleratesUnreadableSources proves an unreadable markdown source does not fail the digest, and that the
// digest changes once the source becomes readable, because the served page then changes.
func TestSourceDigestToleratesUnreadableSources(t *testing.T) {
	t.Parallel()
	unreadable := refusingPathsFS{
		FS:      fstest.MapFS{"en/a.md": {Data: []byte("alpha")}, "en/refused.md": {Data: []byte("x")}},
		refused: map[string]bool{"en/refused.md": true},
	}
	withSource := mustSourceDigest(t, []sourceTree{contentTree(unreadable)}, false)
	readable := mustSourceDigest(t, []sourceTree{contentTree(fstest.MapFS{"en/a.md": {Data: []byte("alpha")}, "en/refused.md": {Data: []byte("x")}})}, false)
	if withSource == readable {
		t.Fatalf("an unreadable source and a readable one digested the same, %q", withSource)
	}
	if again := mustSourceDigest(t, []sourceTree{contentTree(unreadable)}, false); again != withSource {
		t.Fatalf("the same unreadable tree digested as %q and %q", withSource, again)
	}
}

// TestSourceDigestToleratesSymlinks proves a dangling symlink and a symlink to a directory do not fail the digest. A
// symlink lists as a non-directory entry, and the operating system fails to read it, so the fake tree refuses those reads
// the same way. Unit scope reads no disk, so no real link is made.
func TestSourceDigestToleratesSymlinks(t *testing.T) {
	t.Parallel()
	without := mustSourceDigest(t, []sourceTree{contentTree(fstest.MapFS{"en/a.md": {Data: []byte("alpha")}})}, false)
	links := refusingPathsFS{
		FS: fstest.MapFS{
			"en/a.md":        {Data: []byte("alpha")},
			"en/dangling.md": {Mode: fs.ModeSymlink},
			"en/dirlink":     {Mode: fs.ModeSymlink},
			"en/dirlink.md":  {Mode: fs.ModeSymlink},
		},
		refused: map[string]bool{"en/dangling.md": true, "en/dirlink.md": true},
	}
	first := mustSourceDigest(t, []sourceTree{contentTree(links)}, false)
	if again := mustSourceDigest(t, []sourceTree{contentTree(links)}, false); again != first {
		t.Fatalf("the same symlinked tree digested as %q and %q", first, again)
	}
	if first == without {
		t.Fatal("a symlink named .md is a source the loader reads, and it must be digested as unreadable")
	}
	manifests := refusingPathsFS{
		FS:      fstest.MapFS{"careers/dangling.json": {Mode: fs.ModeSymlink}},
		refused: map[string]bool{"careers/dangling.json": true},
	}
	mustSourceDigest(t, []sourceTree{manifestTree(manifests)}, false)
}

// mustSourceDigest digests the trees and fails the test on an error.
func mustSourceDigest(t *testing.T, trees []sourceTree, showDrafts bool) string {
	t.Helper()
	digest, err := sourceDigest(trees, showDrafts)
	if err != nil {
		t.Fatalf("sourceDigest: %v", err)
	}
	return digest
}

// refusingPathsFS refuses to open the named paths, as the operating system refuses a directory or file it cannot read.
type refusingPathsFS struct {
	fs.FS

	refused map[string]bool
}

func (r refusingPathsFS) Open(name string) (fs.File, error) {
	if r.refused[name] {
		return nil, fs.ErrPermission
	}
	return r.FS.Open(name)
}
