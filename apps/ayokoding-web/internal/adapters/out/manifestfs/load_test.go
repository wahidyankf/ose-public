package manifestfs_test

import (
	"io/fs"
	"testing"
	"testing/fstest"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/manifestfs"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// faultyTree is an in-memory manifest tree in which chosen files fail to read
// and chosen directories fail to list, as a permission denial does on disk.
type faultyTree struct {
	fstest.MapFS

	unreadableFiles map[string]bool
	unreadableDirs  map[string]bool
}

func (f faultyTree) ReadFile(name string) ([]byte, error) {
	if f.unreadableFiles[name] {
		return nil, fs.ErrPermission
	}
	return f.MapFS.ReadFile(name)
}

func (f faultyTree) ReadDir(name string) ([]fs.DirEntry, error) {
	if f.unreadableDirs[name] {
		return nil, fs.ErrPermission
	}
	return f.MapFS.ReadDir(name)
}

// unreadableFS is a manifest root the operating system refused: every open fails.
type unreadableFS struct{}

func (unreadableFS) Open(string) (fs.File, error) { return nil, fs.ErrPermission }

// fileRootFS is a manifest root that is a regular file, not a directory.
type fileRootFS struct{}

func (fileRootFS) Open(name string) (fs.File, error) {
	if name != "." {
		return nil, fs.ErrNotExist
	}
	return fileRootFile{}, nil
}

type fileRootFile struct{}

func (fileRootFile) Stat() (fs.FileInfo, error) { return fileRootInfo{}, nil }
func (fileRootFile) Read([]byte) (int, error)   { return 0, fs.ErrInvalid }
func (fileRootFile) Close() error               { return nil }

type fileRootInfo struct{}

func (fileRootInfo) Name() string       { return "root" }
func (fileRootInfo) Size() int64        { return 1 }
func (fileRootInfo) Mode() fs.FileMode  { return 0 }
func (fileRootInfo) ModTime() time.Time { return time.Time{} }
func (fileRootInfo) IsDir() bool        { return false }
func (fileRootInfo) Sys() any           { return nil }

func manifestFile(body string) *fstest.MapFile {
	return &fstest.MapFile{Data: []byte(body)}
}

func fixtureManifestTree() fstest.MapFS {
	return fstest.MapFS{
		"careers/backend.json": manifestFile(`{
  "pathId": "careers/backend",
  "title": "Backend",
  "description": "Serve HTTP.",
  "phases": [
    {"id": "fundamentals", "title": "Fundamentals", "courses": ["go-basics"]},
    {"title": "Practice", "courses": ["go-web"]}
  ]
}`),
		"skills/accounting.json": manifestFile(`{
  "pathId": "skills/accounting",
  "title": "Accounting",
  "description": "Count money.",
  "phases": [{"id": "core", "title": "Core", "courses": ["bookkeeping"]}]
}`),
	}
}

func TestCoursePathsLoadFSMissingRootFails(t *testing.T) {
	t.Parallel()
	if _, err := manifestfs.LoadFS(unreadableFS{}); err == nil {
		t.Fatal("LoadFS with a missing root must fail")
	}
}

func TestCoursePathsLoadFSRejectsFileRoot(t *testing.T) {
	t.Parallel()
	if _, err := manifestfs.LoadFS(fileRootFS{}); err == nil {
		t.Fatal("LoadFS with a file root must fail")
	}
}

func TestCoursePathsLoadFSDotJSONBasenameSkips(t *testing.T) {
	t.Parallel()
	store, err := manifestfs.LoadFS(fstest.MapFS{".json": manifestFile(`{"title": "Nameless"}`)})
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	if len(store.Paths()) != 0 {
		t.Fatalf("paths = %v, want no paths from an identifierless manifest", store.Paths())
	}
	if len(store.Diagnostics()) != 1 {
		t.Fatalf("diagnostics = %q, want one missing identifier", store.Diagnostics())
	}
}

func TestCoursePathsLoadFSReportsUnreadableManifest(t *testing.T) {
	t.Parallel()
	store, err := manifestfs.LoadFS(faultyTree{
		MapFS:           fixtureManifestTree(),
		unreadableFiles: map[string]bool{"careers/backend.json": true},
	})
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	if _, ok := store.Path("careers/backend"); ok {
		t.Fatal("unreadable manifest must not resolve")
	}
	if len(store.Diagnostics()) != 1 {
		t.Fatalf("diagnostics = %q, want one skipped manifest", store.Diagnostics())
	}
	if _, ok := store.Path("skills/accounting"); !ok {
		t.Fatal("readable manifest must survive an unreadable sibling")
	}
}

func TestCoursePathsLoadFSSkipsUnreadableSection(t *testing.T) {
	t.Parallel()
	store, err := manifestfs.LoadFS(faultyTree{
		MapFS:          fixtureManifestTree(),
		unreadableDirs: map[string]bool{"careers": true},
	})
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	if _, ok := store.Path("careers/backend"); ok {
		t.Fatal("unreadable section must not publish")
	}
}

func TestCoursePathsLoadFSKeepsManifestPhaseOrder(t *testing.T) {
	t.Parallel()
	store, err := manifestfs.LoadFS(fixtureManifestTree())
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	paths := store.Paths()
	if len(paths) != 2 {
		t.Fatalf("paths = %d, want 2", len(paths))
	}
	path, ok := store.Path("careers/backend")
	if !ok {
		t.Fatal("variable-depth path id must resolve")
	}
	if path.Title != "Backend" || len(path.Phases) != 2 {
		t.Fatalf("path = %+v, want Backend with 2 phases", path)
	}
	if path.Category != "careers" {
		t.Fatalf("category = %q, want careers from the path id", path.Category)
	}
	if path.Phases[0].Name != "Fundamentals" || path.Phases[1].Name != "Practice" {
		t.Fatalf("phases = %+v, want manifest order with title fallback", path.Phases)
	}
	if !store.PathContains("careers/backend", "go-basics") {
		t.Fatal("loaded path must contain its course")
	}
}

func TestCoursePathsLoadFSSkipsMalformedManifestWithDiagnostic(t *testing.T) {
	t.Parallel()
	tree := fixtureManifestTree()
	tree["careers/broken-manifest.json"] = manifestFile(`{"pathId": "careers/broken", "phases": [`)
	tree["careers/untitled.json"] = manifestFile(`{"description": "No identity."}`)
	store, err := manifestfs.LoadFS(tree)
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	for _, path := range store.Paths() {
		if path.ID == "careers/broken" || path.ID == "untitled" {
			t.Fatalf("malformed manifest must be excluded, got %+v", path)
		}
	}
	if len(store.Diagnostics()) != 2 {
		t.Fatalf("diagnostics = %q, want one per skipped manifest", store.Diagnostics())
	}
	if _, ok := store.Path("careers/backend"); !ok {
		t.Fatal("valid path must survive a malformed sibling")
	}
}

func TestCoursePathsLoadFSIdentifierAndNameFallbacks(t *testing.T) {
	t.Parallel()
	store, err := manifestfs.LoadFS(fstest.MapFS{
		"flat.json": manifestFile(`{
  "id": "backend",
  "phases": [{"id": "core", "courses": ["go-basics"]}]
}`),
		"dup-a.json": manifestFile(`{
  "pathId": "dupe",
  "title": "First",
  "phases": [{"id": "one", "title": "One", "courses": []}]
}`),
		"dup-b.json": manifestFile(`{
  "pathId": "dupe",
  "title": "Second",
  "phases": [{"id": "two", "title": "Two", "courses": []}]
}`),
		"notes.txt": manifestFile(`not a manifest`),
	})
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	flat, found := store.Path("backend")
	if !found {
		t.Fatal("id fallback must resolve")
	}
	if flat.Title != "backend" || flat.Category != "" {
		t.Fatalf("flat path = %+v, want title fallback and no category", flat)
	}
	if flat.Phases[0].Name != "core" {
		t.Fatalf("phase name = %q, want id fallback", flat.Phases[0].Name)
	}
	dupe, found := store.Path("dupe")
	if !found {
		t.Fatal("duplicate path id must resolve once")
	}
	if dupe.Title != "Second" {
		t.Fatalf("duplicate path title = %q, want last write", dupe.Title)
	}
	requireExactlyPaths(t, store, "backend", "dupe")
}

// requireExactlyPaths fails unless the store holds every one of ids and no other path.
func requireExactlyPaths(t *testing.T, store *coursepaths.FakeStore, ids ...string) {
	t.Helper()
	count := 0
	for _, id := range ids {
		if _, ok := store.Path(id); ok {
			count++
		}
	}
	if count != len(ids) || len(store.Paths()) != len(ids) {
		t.Fatalf("paths = %d, want exactly %v", len(store.Paths()), ids)
	}
}

func TestActivePathContextSelectsMemberCourseOnly(t *testing.T) {
	t.Parallel()
	store, err := manifestfs.LoadFS(fixtureManifestTree())
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	if !store.ActivePathContext("careers/backend", "go-basics") {
		t.Fatal("member course must resolve an active path context")
	}
	if store.ActivePathContext("careers/backend", "bookkeeping") {
		t.Fatal("outside course must not activate the path context")
	}
	if store.ActivePathContext("no-such-path", "go-basics") {
		t.Fatal("unknown path must not activate a context")
	}
	if store.ActivePathContext("", "go-basics") {
		t.Fatal("empty path must fall back to canonical navigation")
	}
}
