package wiring_test

import (
	"testing"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// seedFixtureTree is the course-manifest tree the composer scans, held in
// memory so the unit run reads no disk.
func seedFixtureTree() fstest.MapFS {
	return fstest.MapFS{
		"en/learn/courses/go-basics/_index.md":    seedFile("---\ntitle: Go Basics\ndescription: Learn Go\ncategory: fundamentals\nformat: by-example\nestimatedHours: 19\nprerequisites: [\"just-enough-go\"]\nweight: 211\n---\n\n- [Overview](/en/learn/courses/go-basics/overview)\n"),
		"en/learn/courses/outline-only/_index.md": seedFile("---\ntitle: Coming Soon\ndescription: Planned\ncategory: fundamentals\nformat: primer\nstatus: outline\nprerequisites: []\nweight: 1100\n---\n\n- [Overview](/en/learn/courses/outline-only/overview)\n"),
		"en/learn/courses/minimal/_index.md":      seedFile("---\ntitle: Minimal\ndescription: Bare manifest\ncategory: fundamentals\nformat: primer\nestimatedHours: \"6\"\n---\n\n- [Overview](/en/learn/courses/minimal/overview)\n"),
		"en/learn/courses/broken/_index.md":       seedFile("---\n:\tbad\n---\n\nBroken.\n"),
		"en/learn/courses/untitled/_index.md":     seedFile("---\ndescription: No title\n---\n\nUntitled.\n"),
		"en/learn/courses/wip/_index.md":          seedFile("---\ntitle: Work in progress\ndraft: true\n---\n\nHidden.\n"),
		"en/learn/courses/lone/_index.md":         seedFile("---\ntitle: Lone\nprerequisites: just-enough-go\n---\n\nLone.\n"),
		"en/learn/courses/mixed/_index.md":        seedFile("---\ntitle: Mixed\nprerequisites: [123]\n---\n\nMixed.\n"),
		"en/learn/courses/vague/_index.md":        seedFile("---\ntitle: Vague\nestimatedHours: lots\n---\n\nVague.\n"),
		"en/learn/courses/README.md":              seedFile("Inventory note, not a course.\n"),
		"en/learn/courses/empty/.gitkeep":         seedFile(""),
	}
}

func TestComposeCoursesScansIndexMetadata(t *testing.T) {
	t.Parallel()
	courses, malformed := wiring.ComposeCourses(seedFixtureTree(), "en")
	if len(malformed) != 6 {
		t.Fatalf("malformed = %v, want six skipped manifests", malformed)
	}
	if len(courses) != 4 {
		t.Fatalf("courses = %v, want four catalog entries", courses)
	}
	for index := range courses {
		switch courses[index].ID {
		case "go-basics":
			checkScannedGoBasics(t, courses[index])
		case "outline-only":
			checkScannedOutlineOnly(t, courses[index])
		case "minimal":
			checkScannedMinimal(t, courses[index])
		case "vague":
			if courses[index].Effort != "" {
				t.Fatalf("vague = %+v, want empty effort for unparseable hours", courses[index])
			}
		default:
			t.Fatalf("unexpected course %+v", courses[index])
		}
	}
}

// checkScannedGoBasics fails unless go-basics carries its catalog metadata and its one prerequisite.
func checkScannedGoBasics(t *testing.T, course coursepaths.Course) {
	t.Helper()
	if course.Title != "Go Basics" || course.Description != "Learn Go" ||
		course.Category != "fundamentals" || course.Format != "by-example" ||
		course.Effort != "19 hours" || course.Outline {
		t.Fatalf("go-basics = %+v, want catalog metadata", course)
	}
	if len(course.Prerequisites) != 1 || course.Prerequisites[0] != "just-enough-go" {
		t.Fatalf("go-basics prerequisites = %+v", course.Prerequisites)
	}
}

// checkScannedOutlineOnly fails unless outline-only is an outline primer with no effort and no prerequisites.
func checkScannedOutlineOnly(t *testing.T, course coursepaths.Course) {
	t.Helper()
	if !course.Outline || course.Effort != "" || course.Format != "primer" {
		t.Fatalf("outline-only = %+v, want outline status without effort", course)
	}
	if len(course.Prerequisites) != 0 {
		t.Fatalf("outline-only prerequisites = %+v, want none", course.Prerequisites)
	}
}

// checkScannedMinimal fails unless minimal carries its coerced metadata and no prerequisites.
func checkScannedMinimal(t *testing.T, course coursepaths.Course) {
	t.Helper()
	if course.Title != "Minimal" || course.Effort != "6 hours" || course.Outline {
		t.Fatalf("minimal = %+v, want coerced metadata", course)
	}
	if len(course.Prerequisites) != 0 {
		t.Fatalf("minimal prerequisites = %+v, want none", course.Prerequisites)
	}
}

func TestComposeCoursesMissingLocaleIsEmpty(t *testing.T) {
	t.Parallel()
	courses, malformed := wiring.ComposeCourses(seedFixtureTree(), "id")
	if len(courses) != 0 || len(malformed) != 0 {
		t.Fatalf("missing locale = %v, %v; want empty", courses, malformed)
	}
}

// TestSeedDepsUnavailableCatalogFixtureReportsTheOutage proves the unavailable-catalog fixture serves its outage
// through the deps, so the handlers answer a generic 500 rather than an empty catalog.
func TestSeedDepsUnavailableCatalogFixtureReportsTheOutage(t *testing.T) {
	t.Parallel()
	deps, err := wiring.SeedDeps(web.Config{Fixture: web.FixtureUnavailableCatalog}, web.CannedSources())
	if err != nil {
		t.Fatalf("SeedDeps(unavailable-catalog): %v", err)
	}
	if deps.CatalogErr == nil {
		t.Fatal("the unavailable-catalog fixture must report its catalog outage")
	}
}
