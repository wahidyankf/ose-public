package manifestfs_test

import (
	"reflect"
	"testing"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/manifestfs"
)

// TestLoadFSKeepsTheFieldsTheLearnPagesShow proves the loader keeps a path's description, its careers arc, its goal
// courses, and each phase's kind, so the Learn home and the path pages can show them.
func TestLoadFSKeepsTheFieldsTheLearnPagesShow(t *testing.T) {
	t.Parallel()
	tree := fstest.MapFS{
		"careers/fundamentally-strong/software-engineer.json": &fstest.MapFile{Data: []byte(`{
  "pathId": "careers/fundamentally-strong/software-engineer",
  "title": "Software Engineer",
  "description": "For engineers who want strong fundamentals.",
  "goals": ["capstone-solid-core"],
  "phases": [
    {"id": "foundations", "title": "Foundations", "kind": "core", "courses": ["just-enough-python"]},
    {"id": "depth", "title": "Depth", "kind": "extension", "courses": ["software-testing"]}
  ]
}`)},
	}
	store, err := manifestfs.LoadFS(tree)
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	path, ok := store.Path("careers/fundamentally-strong/software-engineer")
	if !ok {
		t.Fatal("path not loaded")
	}
	if path.Description != "For engineers who want strong fundamentals." {
		t.Errorf("Description = %q", path.Description)
	}
	if path.Arc != "fundamentally-strong" {
		t.Errorf("Arc = %q, want fundamentally-strong", path.Arc)
	}
	if want := []string{"capstone-solid-core"}; !reflect.DeepEqual(path.Goals, want) {
		t.Errorf("Goals = %v, want %v", path.Goals, want)
	}
	if len(path.Phases) != 2 || path.Phases[0].Kind != "core" || path.Phases[1].Kind != "extension" {
		t.Errorf("Phases kinds = %+v, want core then extension", path.Phases)
	}
}

// TestLoadFSLeavesArcEmptyOutsideCareers keeps the arc empty for a skills path, which has no arc segment.
func TestLoadFSLeavesArcEmptyOutsideCareers(t *testing.T) {
	t.Parallel()
	tree := fstest.MapFS{
		"skills/conventional-erp.json": &fstest.MapFile{Data: []byte(`{
  "pathId": "skills/conventional-erp",
  "title": "Conventional ERP",
  "phases": [{"id": "start", "title": "Start", "kind": "core", "courses": ["web"]}]
}`)},
	}
	store, err := manifestfs.LoadFS(tree)
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	path, ok := store.Path("skills/conventional-erp")
	if !ok {
		t.Fatal("path not loaded")
	}
	if path.Arc != "" {
		t.Errorf("Arc = %q, want empty", path.Arc)
	}
}
