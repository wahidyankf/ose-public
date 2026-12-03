package coursepaths

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"path"
	"sort"
	"strings"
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
func LoadFS(fsys fs.FS) (*FakeStore, error) {
	info, err := fs.Stat(fsys, ".")
	if err != nil {
		return nil, fmt.Errorf("coursepaths: read root: %w", err)
	}
	if !info.IsDir() {
		return nil, fmt.Errorf("coursepaths: root is not a directory")
	}
	store := NewFakeStore(nil, nil, nil)
	var malformed []string
	var documents []string
	// The callback swallows every walk error, so WalkDir always reports nil;
	// the walkErr check below stays as a defensive totality guard.
	walkErr := fs.WalkDir(fsys, ".", func(name string, entry fs.DirEntry, err error) error {
		if err != nil || entry.IsDir() {
			return nil
		}
		if path.Ext(name) != ".json" {
			return nil
		}
		documents = append(documents, name)
		return nil
	})
	if walkErr != nil {
		return nil, fmt.Errorf("coursepaths: walk root: %w", walkErr)
	}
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
		id := manifest.PathID
		if id == "" {
			id = manifest.ID
		}
		if id == "" {
			id = strings.TrimSuffix(path.Base(rel), ".json")
			if id == "" {
				malformed = append(malformed, "coursepaths: skipping "+rel+": missing path identifier")
				continue
			}
		}
		if len(manifest.Phases) == 0 {
			malformed = append(malformed, "coursepaths: skipping "+rel+": missing phases")
			continue
		}
		learningPath := LearningPath{
			ID:          id,
			Title:       manifest.Title,
			Description: manifest.Description,
			Goals:       manifest.Goals,
		}
		if learningPath.Title == "" {
			learningPath.Title = id
		}
		if slash := strings.Index(id, "/"); slash >= 0 {
			learningPath.Category = id[:slash]
		}
		if parts := strings.Split(id, "/"); len(parts) == 3 && parts[0] == "careers" {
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
			learningPath.Phases = append(learningPath.Phases, Phase{
				Name:             name,
				Kind:             phase.Kind,
				Courses:          phase.Courses,
				OutcomeCan:       phase.Outcome.Can,
				OutcomeCannotYet: phase.Outcome.CannotYet,
			})
		}
		store.paths[id] = learningPath
		if !containsPath(store.order, id) {
			store.order = append(store.order, id)
		}
	}
	store.malformed = malformed
	return store, nil
}

// containsPath reports whether order already lists id.
func containsPath(order []string, id string) bool {
	for _, listed := range order {
		if listed == id {
			return true
		}
	}
	return false
}

// ActivePathContext reports whether pathID selects an active learning context
// for courseID: the identifier is present and the path claims the course.
// Anything else falls back to canonical course navigation.
func (s *FakeStore) ActivePathContext(pathID, courseID string) bool {
	return pathID != "" && s.PathContains(pathID, courseID)
}
