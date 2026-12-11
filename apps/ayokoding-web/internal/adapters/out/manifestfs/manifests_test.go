package manifestfs_test

import (
	"strings"
	"testing"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/manifestfs"
)

func TestLoadManifestFSSkipsMalformedWithDiagnostic(t *testing.T) {
	t.Parallel()
	root := fstest.MapFS{
		"careers/good.json":    manifestFile(validManifest),
		"broken-manifest.json": manifestFile("{nope"),
	}
	paths, diagnostics := manifestfs.LoadManifestFS(root)
	if len(paths) != 1 || paths[0].PathID != "careers/fundamentally-strong/software-engineer" {
		t.Fatalf("paths = %+v, want the one valid manifest", paths)
	}
	if len(diagnostics) != 1 || !strings.Contains(diagnostics[0], "broken-manifest.json") {
		t.Fatalf("diagnostics = %q, want the malformed file", diagnostics)
	}
}

func TestLoadManifestFSMissingRootIsEmptyState(t *testing.T) {
	t.Parallel()
	paths, diagnostics := manifestfs.LoadManifestFS(unreadableFS{})
	if len(paths) != 0 {
		t.Fatalf("paths = %+v, want empty state", paths)
	}
	if len(diagnostics) != 1 {
		t.Fatalf("diagnostics = %q, want one missing-root diagnostic", diagnostics)
	}
}

func TestLoadManifestFSNestedLayoutAndUnreadable(t *testing.T) {
	t.Parallel()
	second := `{"pathId": "skills/a-path", "arc": "a", "title": "A", "description": "D",
	  "phases": [{"id": "p", "title": "P", "kind": "extension", "courses": ["c"]}]}`
	root := faultyTree{
		MapFS: fstest.MapFS{
			"careers/fundamentally-strong/software-engineer.json": manifestFile(validManifest),
			"skills/a-path.json": manifestFile(second),
			"notes.txt":          manifestFile("not a manifest"),
			"ghost.json":         manifestFile(""),
		},
		unreadableFiles: map[string]bool{"ghost.json": true},
	}
	paths, diagnostics := manifestfs.LoadManifestFS(root)
	if len(paths) != 2 || paths[0].PathID != "careers/fundamentally-strong/software-engineer" || paths[1].PathID != "skills/a-path" {
		t.Fatalf("paths = %+v, want both nested manifests in order", paths)
	}
	if len(diagnostics) != 1 || !strings.Contains(diagnostics[0], "ghost.json") {
		t.Fatalf("diagnostics = %q, want the unreadable file", diagnostics)
	}
}

const validManifest = `{
  "pathId": "careers/fundamentally-strong/software-engineer",
  "arc": "fundamentally-strong",
  "title": "Fundamentally Strong Software Engineer",
  "description": "Strong fundamentals.",
  "goals": ["capstone-solid-core"],
  "assumes": [],
  "phases": [
    {
      "id": "programming-foundations",
      "title": "Programming foundations",
      "kind": "core",
      "outcome": {"can": "write programs"},
      "courses": ["just-enough-python", {"id": "just-enough-bash", "framing": {"intro": "Start here."}}]
    },
    {
      "id": "first-working-software",
      "title": "Building working software",
      "kind": "core",
      "outcome": {"can": "build working software", "cannotYet": "explain the theory"},
      "courses": ["sql-essentials", "backend-essentials"]
    },
    {
      "id": "editor-and-shell",
      "title": "Editor and shell workflow",
      "kind": "extension",
      "courses": ["just-enough-nvim"]
    }
  ]
}`
