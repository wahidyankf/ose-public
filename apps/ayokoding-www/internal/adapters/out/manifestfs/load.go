// Package manifestfs is the outbound adapter that reads the course-path manifests from an fs.FS: it walks the tree,
// decodes each JSON manifest, and fills the domain course-path store, reporting each skipped file.
package manifestfs

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"path"
	"sort"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/domain/coursepaths"
)

// manifestPhase is one roadmap phase in a path manifest file.
type manifestPhase struct {
	ID      string   `json:"id"`
	Title   string   `json:"title"`
	Name    string   `json:"name"`
	Kind    string   `json:"kind"`
	Courses []string `json:"courses"`
	Outcome struct {
		Can       string `json:"can"`
		CannotYet string `json:"cannotYet"`
	} `json:"outcome"`
}

// manifestPath is one learning-path manifest file. Unknown fields carry
// transitional allowances the loader preserves by ignoring.
type manifestPath struct {
	PathID      string          `json:"pathId"`
	ID          string          `json:"id"`
	Title       string          `json:"title"`
	Description string          `json:"description"`
	Goals       []string        `json:"goals"`
	Assumes     []string        `json:"assumes"`
	Phases      []manifestPhase `json:"phases"`
}

// LoadFS builds a read-only path catalog from manifest JSON files under fsys
// without rewriting them. The caller chooses the root: the server passes
// os.DirFS of the configured manifests directory, and unit tests pass an
// in-memory tree. Variable-depth path identifiers stay intact and supply the
// category; phase order follows the manifest. Files with invalid JSON or
// without an identifier and phases are skipped with a diagnostic naming the
// relative path. Courses resolve through the composed catalog: manifests
// carry membership while course metadata arrives from the content tree, so
// the loader reports paths and the server seeds course entries separately.
func LoadFS(fsys fs.FS) (*coursepaths.FakeStore, error) {
	info, err := fs.Stat(fsys, ".")
	if err != nil {
		return nil, fmt.Errorf("coursepaths: read root: %w", err)
	}
	if !info.IsDir() {
		return nil, errRootNotDirectory
	}
	var paths []coursepaths.LearningPath
	var malformed []string
	for _, rel := range DocumentPaths(fsys) {
		learningPath, problem := loadManifest(fsys, rel)
		if problem != "" {
			malformed = append(malformed, problem)
			continue
		}
		paths = append(paths, learningPath)
	}
	// The store keeps a repeated identifier at its first position with its last manifest, as the walk order implies.
	return coursepaths.NewFakeStore(paths, nil, malformed), nil
}

// DocumentPaths lists the manifest documents the loader reads under fsys: every JSON file under the root, sorted.
func DocumentPaths(fsys fs.FS) []string {
	var documents []string
	// The callback swallows every walk error and never returns one, so WalkDir cannot fail and its result is discarded.
	_ = fs.WalkDir(fsys, ".", func(name string, entry fs.DirEntry, err error) error { //nolint:errcheck // the callback swallows every walk error and never returns one
		if err != nil || entry.IsDir() {
			return nil //nolint:nilerr // an unreadable entry is skipped; the manifests that do load are validated
		}
		if path.Ext(name) != ".json" {
			return nil
		}
		documents = append(documents, name)
		return nil
	})
	sort.Strings(documents)
	return documents
}

// loadManifest reads one manifest as a learning path, or gives the diagnostic that says why it is skipped.
func loadManifest(fsys fs.FS, rel string) (coursepaths.LearningPath, string) {
	raw, err := fs.ReadFile(fsys, rel)
	if err != nil {
		return coursepaths.LearningPath{}, "coursepaths: skipping unreadable manifest " + rel
	}
	manifest := manifestPath{}
	if err := json.Unmarshal(raw, &manifest); err != nil {
		return coursepaths.LearningPath{}, "coursepaths: skipping " + rel + ": invalid JSON"
	}
	pathID := manifestPathID(manifest, rel)
	if pathID == "" {
		return coursepaths.LearningPath{}, "coursepaths: skipping " + rel + ": missing path identifier"
	}
	if len(manifest.Phases) == 0 {
		return coursepaths.LearningPath{}, "coursepaths: skipping " + rel + ": missing phases"
	}
	return learningPathOf(manifest, pathID), ""
}

// manifestPathID is the manifest's pathId, then its id, then its file name without the extension.
func manifestPathID(manifest manifestPath, rel string) string {
	if manifest.PathID != "" {
		return manifest.PathID
	}
	if manifest.ID != "" {
		return manifest.ID
	}
	return strings.TrimSuffix(path.Base(rel), ".json")
}

// learningPathOf builds the learning path a manifest describes. The title falls back to the identifier, the category
// is the identifier's first segment, and a three-segment careers identifier names its arc.
func learningPathOf(manifest manifestPath, pathID string) coursepaths.LearningPath {
	learningPath := coursepaths.LearningPath{
		ID:          pathID,
		Title:       manifest.Title,
		Description: manifest.Description,
		Goals:       manifest.Goals,
		Assumes:     manifest.Assumes,
	}
	if learningPath.Title == "" {
		learningPath.Title = pathID
	}
	if category, _, found := strings.Cut(pathID, "/"); found {
		learningPath.Category = category
	}
	if parts := strings.Split(pathID, "/"); len(parts) == 3 && parts[0] == coursepaths.CategoryCareers {
		learningPath.Arc = parts[1]
	}
	for _, phase := range manifest.Phases {
		learningPath.Phases = append(learningPath.Phases, coursepaths.Phase{
			Name:             phaseName(phase),
			Kind:             phase.Kind,
			Courses:          phase.Courses,
			OutcomeCan:       phase.Outcome.Can,
			OutcomeCannotYet: phase.Outcome.CannotYet,
		})
	}
	return learningPath
}

// phaseName is the phase's title, then its name, then its id.
func phaseName(phase manifestPhase) string {
	name := phase.Title
	if name == "" {
		name = phase.Name
	}
	if name == "" {
		name = phase.ID
	}
	return name
}
