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

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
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
	for _, rel := range documents {
		raw, err := fs.ReadFile(fsys, rel)
		if err != nil {
			malformed = append(malformed, "coursepaths: skipping unreadable manifest "+rel)
			continue
		}
		manifest := manifestPath{}
		if err := json.Unmarshal(raw, &manifest); err != nil {
			malformed = append(malformed, "coursepaths: skipping "+rel+": invalid JSON")
			continue
		}
		pathID := manifest.PathID
		if pathID == "" {
			pathID = manifest.ID
		}
		if pathID == "" {
			pathID = strings.TrimSuffix(path.Base(rel), ".json")
			if pathID == "" {
				malformed = append(malformed, "coursepaths: skipping "+rel+": missing path identifier")
				continue
			}
		}
		if len(manifest.Phases) == 0 {
			malformed = append(malformed, "coursepaths: skipping "+rel+": missing phases")
			continue
		}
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
		if slash := strings.Index(pathID, "/"); slash >= 0 {
			learningPath.Category = pathID[:slash]
		}
		if parts := strings.Split(pathID, "/"); len(parts) == 3 && parts[0] == coursepaths.CategoryCareers {
			learningPath.Arc = parts[1]
		}
		for _, phase := range manifest.Phases {
			name := phase.Title
			if name == "" {
				name = phase.Name
			}
			if name == "" {
				name = phase.ID
			}
			learningPath.Phases = append(learningPath.Phases, coursepaths.Phase{
				Name:             name,
				Kind:             phase.Kind,
				Courses:          phase.Courses,
				OutcomeCan:       phase.Outcome.Can,
				OutcomeCannotYet: phase.Outcome.CannotYet,
			})
		}
		paths = append(paths, learningPath)
	}
	// The store keeps a repeated identifier at its first position with its last manifest, as the walk order implies.
	return coursepaths.NewFakeStore(paths, nil, malformed), nil
}
