package manifestfs

import (
	"fmt"
	"io/fs"
	"path"
	"sort"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// LoadManifestFS loads every *.json manifest under fsys in deterministic order,
// skipping malformed files with developer diagnostics. A missing root yields
// the intentional empty state with one diagnostic, never an error, so the
// path category page renders its empty state and the rest of navigation
// stays usable.
func LoadManifestFS(fsys fs.FS) ([]coursepaths.Manifest, []string) {
	var paths []coursepaths.Manifest
	var diagnostics []string
	entries, err := collectManifestFiles(fsys)
	if err != nil {
		return nil, []string{"manifests: no manifest root: showing the empty state"}
	}
	for _, entry := range entries {
		raw, err := fs.ReadFile(fsys, entry)
		if err != nil {
			diagnostics = append(diagnostics, fmt.Sprintf("manifests: skipping %s: unreadable file", path.Base(entry)))
			continue
		}
		manifest, err := coursepaths.ParseManifest(raw)
		if err != nil {
			diagnostics = append(diagnostics, fmt.Sprintf("manifests: skipping %s: %s", path.Base(entry), err))
			continue
		}
		paths = append(paths, manifest)
	}
	sort.Slice(paths, func(i, j int) bool { return paths[i].PathID < paths[j].PathID })
	return paths, diagnostics
}

// collectManifestFiles lists manifest files under fsys in sorted order.
func collectManifestFiles(fsys fs.FS) ([]string, error) {
	var files []string
	err := fs.WalkDir(fsys, ".", func(name string, entry fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if entry.IsDir() {
			return nil
		}
		if strings.HasSuffix(entry.Name(), ".json") {
			files = append(files, name)
		}
		return nil
	})
	if err != nil {
		return nil, fmt.Errorf("list manifests: %w", err)
	}
	sort.Strings(files)
	return files, nil
}
