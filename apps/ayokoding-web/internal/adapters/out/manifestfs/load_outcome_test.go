package manifestfs_test

import (
	"testing"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/manifestfs"
)

// TestCoursePathsLoadCarriesPhaseOutcomes proves the loader keeps each phase's two outcome sentences from its manifest,
// and leaves them empty for a phase whose manifest states none (P6-Fix-Learn, P6L-07).
func TestCoursePathsLoadCarriesPhaseOutcomes(t *testing.T) {
	t.Parallel()
	store, err := manifestfs.LoadFS(fstest.MapFS{
		"careers/outcome.json": manifestFile(`{
  "pathId": "careers/outcome",
  "title": "Outcome",
  "phases": [
    {"id": "foundations", "title": "Foundations", "courses": ["go-basics"],
     "outcome": {"can": "write small programs", "cannotYet": "build a service"}},
    {"title": "Depth", "courses": ["go-web"], "outcome": {"can": "serve HTTP"}}
  ]
}`),
	})
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	path, ok := store.Path("careers/outcome")
	if !ok || len(path.Phases) != 2 {
		t.Fatalf("path = %+v, want the outcome path with 2 phases", path)
	}
	first, second := path.Phases[0], path.Phases[1]
	if first.OutcomeCan != "write small programs" || first.OutcomeCannotYet != "build a service" {
		t.Fatalf("first phase outcome = (%q, %q), want the manifest's two sentences", first.OutcomeCan, first.OutcomeCannotYet)
	}
	if second.OutcomeCan != "serve HTTP" || second.OutcomeCannotYet != "" {
		t.Fatalf("second phase outcome = (%q, %q), want only the can sentence", second.OutcomeCan, second.OutcomeCannotYet)
	}
}
