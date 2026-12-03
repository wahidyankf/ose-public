package web_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/coursepaths"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
)

// pathLandingDeps is one careers path with a description, a core phase pair, and an optional extension phase, and the
// courses they use, with their formats and estimates.
func pathLandingDeps() web.Deps {
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources)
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
