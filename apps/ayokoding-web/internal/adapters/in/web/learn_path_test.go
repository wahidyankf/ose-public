package web_test

import (
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// pathLandingDeps is one careers path with a description, a core phase pair, and an optional extension phase, and the
// courses they use, with their formats and estimates.
func pathLandingDeps() web.Deps {
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources())
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn/paths/careers/fundamentally-strong", Title: "Fundamentally Strong", IsSection: true, Weight: 1},
		{
			Locale:   "en",
			Path:     "learn/paths/careers/fundamentally-strong/software-engineer",
			Title:    "Software Engineer",
			BodyHTML: "<p>Choose this path when you want a strong base.</p>",
			Weight:   1,
		},
	})
	deps.Paths = coursepaths.NewFakeStore(
		[]coursepaths.LearningPath{{
			ID:          "careers/fundamentally-strong/software-engineer",
			Title:       "Software Engineer",
			Description: "For engineers who want strong fundamentals.",
			Category:    "careers",
			Arc:         "fundamentally-strong",
			Goals:       []string{"go-web"},
			Phases: []coursepaths.Phase{
				{Name: "Foundations", Kind: "core", Courses: []string{"go-basics"}},
				{Name: "Depth", Kind: "core", Courses: []string{"go-web"}},
				{Name: "Extras", Kind: "extension", Courses: []string{"web"}},
			},
		}},
		[]coursepaths.Course{
			{ID: "go-basics", Title: "Go Basics", Description: "Learn Go", Format: "by-example", Category: "programming-languages", Hours: 19},
			{ID: "go-web", Title: "Go Web", Description: "Serve HTTP", Format: "primer", Category: "programming-languages", Hours: 6},
			{ID: "web", Title: "Web", Description: "Build for the web", Format: "primer", Category: "programming-languages", Hours: 2},
		},
		nil,
	)
	return deps
}

// TestPathLandingShowsItsSyllabusWithItsCoursesAndExtensions proves the path landing shows its title and description,
// a syllabus nav with its core phases and their course rows (number, link, format, estimate), and the optional
// extensions closed under a details element, and keeps the path hooks the existing bindings read.
func TestPathLandingShowsItsSyllabusWithItsCoursesAndExtensions(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathLandingDeps(), "/en/learn/paths/careers/fundamentally-strong/software-engineer")
	requireAll(t, "path landing", body, []string{
		"<h1>Software Engineer</h1>",
		"For engineers who want strong fundamentals.",
		`aria-label="Software Engineer syllabus"`,
		"Foundations",
		`data-course="go-basics"`,
		`data-position="1"`,
		"Code by example",
		"About 19 h",
		`<details`,
		`data-extension`,
		"Extras",
		"Optional",
		"Core path · 2 phases · About 25 h",
		"Start: Go Basics",
		"Optional extensions",
		"Choose this path when you want a strong base.",
	})
}

// TestPathLandingPhaseHeadingAndOutcomesMatchTheOldPage proves each core phase reads "Phase n · name" and carries its
// two outcome sentences from the manifest, as the old roadmap does (P6-Fix-Learn, P6L-07). A phase with no
// "cannot yet" statement shows only the first sentence.
func TestPathLandingPhaseHeadingAndOutcomesMatchTheOldPage(t *testing.T) {
	t.Parallel()
	deps := pathLandingDeps()
	deps.Paths = coursepaths.NewFakeStore(
		[]coursepaths.LearningPath{{
			ID:          "careers/fundamentally-strong/software-engineer",
			Title:       "Software Engineer",
			Description: "For engineers who want strong fundamentals.",
			Category:    "careers",
			Arc:         "fundamentally-strong",
			Phases: []coursepaths.Phase{
				{
					Name:             "Foundations",
					Kind:             "core",
					Courses:          []string{"go-basics"},
					OutcomeCan:       "write small Go programs",
					OutcomeCannotYet: "build a web service",
				},
				{Name: "Depth", Kind: "core", Courses: []string{"go-web"}, OutcomeCan: "serve HTTP"},
			},
		}},
		[]coursepaths.Course{
			{ID: "go-basics", Title: "Go Basics", Description: "Learn Go", Format: "by-example", Category: "programming-languages", Hours: 19},
			{ID: "go-web", Title: "Go Web", Description: "Serve HTTP", Format: "primer", Category: "programming-languages", Hours: 6},
		},
		nil,
	)
	body := getPage(t, deps, "/en/learn/paths/careers/fundamentally-strong/software-engineer")
	requireAll(t, "path phase text", body, []string{
		"Phase 1 · Foundations",
		"After this phase you can write small Go programs",
		"You cannot yet build a web service",
		"Phase 2 · Depth",
		"After this phase you can serve HTTP",
	})
}

// TestPathLandingCarriesTheProgressHooks proves the path landing marks its start card, each core phase line, and each
// syllabus row with the hooks the progress script fills from the reader's stored progress (AYB-064). The browser
// does the filling; the server renders the not-started state every reader sees before the script runs.
func TestPathLandingCarriesTheProgressHooks(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathLandingDeps(), "/en/learn/paths/careers/fundamentally-strong/software-engineer")
	requireAll(t, "path progress hooks", body, []string{
		`data-path-progress`,
		`data-count-pattern="{done} of {total} core courses done"`,
		`data-phase-progress`,
		`data-count-pattern="{done} of {total} done"`,
		`data-course="go-basics"`,
		`data-lessons="`,
		`data-course-status`,
		`data-status-not-started="Not started"`,
		`data-status-in-progress="In progress"`,
		`data-status-done="Done"`,
	})
}

// TestIndonesianPathSyllabusLinksCourseWithoutIndonesianPageToItsEnglishLanding proves an Indonesian path syllabus row
// never offers a not-found course landing (AYB-117, R2-01): the course has English lessons and no Indonesian page, so
// the backend-id syllabus links it to the English landing and still carries its English page keys for progress.
func TestIndonesianPathSyllabusLinksCourseWithoutIndonesianPageToItsEnglishLanding(t *testing.T) {
	t.Parallel()
	body := getPage(t, englishOnlyCourseDeps(), "/id/learn/paths/backend-id")
	requireAll(t, "Indonesian path syllabus", body, []string{
		`data-course="go-basics"`,
		`<a href="/en/learn/courses/go-basics">Go Basics</a>`,
		`data-lessons="setup hello-world"`,
	})
	if strings.Contains(body, `<a href="/id/learn/courses/go-basics">`) {
		t.Error("Indonesian path syllabus offers the not-found landing /id/learn/courses/go-basics")
	}
}

// TestPathLandingShowsTheLearnSidebarBesideItsColumn proves the path landing uses the content layout the old page uses
// (P6-Fix-Learn, P6L-07): the Learn sidebar beside a column, so the phase rows and headings wrap as they do on the old
// page at 768 and 1280. The sidebar is the same markup the arc landing renders.
func TestPathLandingShowsTheLearnSidebarBesideItsColumn(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathLandingDeps(), "/en/learn/paths/careers/fundamentally-strong/software-engineer")
	requireAll(t, "path landing layout", body, []string{
		`class="content-main"`,
		`class="content-layout"`,
		`data-sidebar-nav`,
		`aria-label="Sidebar navigation"`,
		`class="content-column"`,
	})
}

// TestPathLandingExtensionSummaryShowsItsProgressLine proves each optional extension's summary carries its progress line
// with the script hook, as the old roadmap's extension summary does (P6-Fix-Rest, P6L-07 heights).
func TestPathLandingExtensionSummaryShowsItsProgressLine(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathLandingDeps(), "/en/learn/paths/careers/fundamentally-strong/software-engineer")
	start := strings.Index(body, "data-extension")
	if start < 0 {
		t.Fatal("path landing renders no extension")
	}
	end := strings.Index(body[start:], "</summary>")
	if end < 0 {
		t.Fatal("extension has no summary")
	}
	summary := body[start : start+end]
	for _, want := range []string{"data-phase-progress", "0 of 1 done", "data-phase-status", "Not started", "data-phase-fill"} {
		if !strings.Contains(summary, want) {
			t.Errorf("extension summary is missing %q: %s", want, summary)
		}
	}
}
