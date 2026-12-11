package web_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// learnBranchDeps is a fixture that reaches the Learn pages' less common branches: a career path with an outline
// course that has no hours, a career arc with no content title, a flat skills path, a path goal that is not a course,
// an uncategorised course, and an Indonesian copy of the course content.
func learnBranchDeps() web.Deps {
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources())
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn", Title: "Learn", Description: "Learn by example.", IsSection: true, Weight: 1},
		{Locale: "id", Path: "learn", Title: "Belajar", Description: "Belajar dengan contoh.", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/paths", Title: "Learning Paths", Description: "Pick a route through the material.", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics", Title: "Go Basics", Course: "go-basics", Kind: "learning", IsSection: true, Weight: 1},
		{Locale: "id", Path: "learn/courses/go-basics", Title: "Go Basics", Course: "go-basics", Kind: "learning", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics/learning", Title: "Learning", Course: "go-basics", Kind: "learning", IsSection: true, Weight: 2},
		{Locale: "id", Path: "learn/courses/go-basics/learning", Title: "Pembelajaran", Course: "go-basics", Kind: "learning", IsSection: true, Weight: 2},
		{Locale: "en", Course: "go-basics", Kind: "learning", Slug: "setup", Path: "learn/courses/go-basics/learning/setup", Title: "Setup", Weight: 2},
		{Locale: "id", Course: "go-basics", Kind: "learning", Slug: "setup", Path: "learn/courses/go-basics/learning/setup", Title: "Setup", Weight: 2},
	})
	deps.Paths = coursepaths.NewFakeStore(
		[]coursepaths.LearningPath{
			{
				ID:       "careers/fundamentally-strong/software-engineer",
				Title:    "Software Engineer",
				Category: "careers",
				Arc:      "fundamentally-strong",
				Goals:    []string{"go-web", "missing-goal"},
				Phases: []coursepaths.Phase{
					{Name: "Foundations", Kind: "core", Courses: []string{"go-basics", "outline-course"}},
					{Name: "Depth", Kind: "core", Courses: []string{"go-web"}},
				},
			},
			{
				ID:       "careers/orphan-arc/backend",
				Title:    "Backend",
				Category: "careers",
				Arc:      "orphan-arc",
				Phases:   []coursepaths.Phase{{Name: "Core", Kind: "core", Courses: []string{"go-basics"}}},
			},
			{
				ID:       "skills/ramp-go",
				Title:    "Ramp Go",
				Category: "skills",
				Phases:   []coursepaths.Phase{{Name: "Ramp", Kind: "core", Courses: []string{"go-web", "web"}}},
			},
		},
		[]coursepaths.Course{
			{ID: "go-basics", Title: "Go Basics", Description: "Learn Go", Format: "by-example", Category: "programming-languages", Hours: 19, Effort: "19 hours"},
			{ID: "go-web", Title: "Go Web", Description: "Serve HTTP", Format: "course", Category: "application-development", Hours: 6},
			{ID: "web", Title: "Web", Description: "Build for the web", Format: "course", Hours: 2},
			{ID: "outline-course", Title: "Outline Course", Description: "Outline only", Format: "capstone", Outline: true},
		},
		nil,
	)
	return deps
}

// TestLearnHomeAndPathCardsStateTheirTotalsInBothLocales proves the Learn home and the paths hub state each card's hours,
// the count of outline courses the total leaves out, the goal, and the size in English and Indonesian, and that a
// career arc with no content title shows its humanized slug.
func TestLearnHomeAndPathCardsStateTheirTotalsInBothLocales(t *testing.T) {
	t.Parallel()
	en := getPage(t, learnBranchDeps(), "/en/learn")
	requireAll(t, "/en/learn", en, []string{
		"About 25 h",
		"plus 1 outline courses",
		"2 core phases · 0 optional",
		"Goal: Go Web, Missing Goal",
		"Orphan Arc",
	})

	id := getPage(t, learnBranchDeps(), "/id/learn")
	requireAll(t, "/id/learn", id, []string{
		"Sekitar 25 jam",
		"ditambah 1 kursus kerangka",
		"2 fase inti · 0 opsional",
		"Tujuan: Go Web, Missing Goal",
		"Orphan Arc",
	})

	skills := getPage(t, learnBranchDeps(), "/id/learn/paths")
	requireAll(t, "/id/learn/paths", skills, []string{"2 kursus"})
}

// TestPathsHubAndCategoryUseTheContentTitleAndListTheirPaths proves the paths hub takes its title and description from
// the content, and that a skills category lists its paths by title.
func TestPathsHubAndCategoryUseTheContentTitleAndListTheirPaths(t *testing.T) {
	t.Parallel()
	hub := getPage(t, learnBranchDeps(), "/en/learn/paths")
	requireAll(t, "/en/learn/paths", hub, []string{
		"Learning Paths",
		"Pick a route through the material.",
	})

	category := getPage(t, learnBranchDeps(), "/en/learn/paths/skills")
	requireAll(t, "/en/learn/paths/skills", category, []string{"Ramp Go"})
}

// TestCourseLandingKeepsThePathAndLocalisesItsLabels proves that a course opened from a path keeps the path in its start
// link, and that the Indonesian landing names the format and the category in Indonesian.
func TestCourseLandingKeepsThePathAndLocalisesItsLabels(t *testing.T) {
	t.Parallel()
	const pathQuery = "?path=careers/fundamentally-strong/software-engineer"

	en := getPage(t, learnBranchDeps(), "/en/learn/courses/go-basics"+pathQuery)
	requireAll(t, "/en/learn/courses/go-basics", en, []string{
		`href="/en/learn/courses/go-basics/learning/setup` + pathQuery + `"`,
	})

	id := getPage(t, learnBranchDeps(), "/id/learn/courses/go-basics"+pathQuery)
	requireAll(t, "/id/learn/courses/go-basics", id, []string{
		`href="/id/learn/courses/go-basics/learning/setup` + pathQuery + `"`,
		"Belajar lewat contoh kode",
		"Bahasa pemrograman",
	})
}

// TestCourseCatalogLocalisesItsGroupsAndCollectsUncategorisedCourses proves the catalog labels the taxonomy in Indonesian
// and collects a course with no category into a last group labelled in each locale.
func TestCourseCatalogLocalisesItsGroupsAndCollectsUncategorisedCourses(t *testing.T) {
	t.Parallel()
	deps := catalogDeps()
	deps.Paths = coursepaths.NewFakeStore(
		[]coursepaths.LearningPath{{
			ID:       "careers/fundamentally-strong/software-engineer",
			Title:    "Software Engineer",
			Category: "careers",
			Arc:      "fundamentally-strong",
			Phases:   []coursepaths.Phase{{Name: "Foundations", Kind: "core", Courses: []string{"go-basics"}}},
		}},
		[]coursepaths.Course{
			{ID: "go-basics", Title: "Go Basics", Description: "Learn Go", Format: "by-example", Category: "programming-languages", Hours: 19},
			{ID: "loose", Title: "Loose", Description: "No category", Format: "primer"},
		},
		nil,
	)

	en := getPage(t, deps, "/en/learn/courses")
	requireAll(t, "/en/learn/courses", en, []string{"Other courses", "Programming languages"})

	id := getPage(t, deps, "/id/learn/courses")
	requireAll(t, "/id/learn/courses", id, []string{"Kursus lainnya", "Bahasa pemrograman"})
}

// TestCareerArcWithoutAContentPageStillListsItsRoles proves a career arc that has roles but no content page renders its
// landing from its humanized slug and still lists its roles.
func TestCareerArcWithoutAContentPageStillListsItsRoles(t *testing.T) {
	t.Parallel()
	body := getPage(t, learnBranchDeps(), "/en/learn/paths/careers/orphan-arc")
	requireAll(t, "arc without a content page", body, []string{"Orphan", "Backend"})
}

// TestUndeclaredPathCategoryAnswersNotFound proves a path category other than careers and skills answers the not-found
// page even when a path declares it: only careers and skills are path categories, and the declared path stays open at
// its own route.
func TestUndeclaredPathCategoryAnswersNotFound(t *testing.T) {
	t.Parallel()
	deps := learnBranchDeps()
	deps.Paths = coursepaths.NewFakeStore(
		[]coursepaths.LearningPath{{
			ID:       "languages/ramp",
			Title:    "Ramp Languages",
			Category: "languages",
			Phases:   []coursepaths.Phase{{Name: "Ramp", Kind: "core", Courses: []string{"go-basics"}}},
		}},
		[]coursepaths.Course{{ID: "go-basics", Title: "Go Basics", Description: "Learn Go", Format: "by-example", Hours: 19}},
		nil,
	)
	requireNotFound(t, deps, "/en/learn/paths/languages")
	requireAll(t, "declared path", getPage(t, deps, "/en/learn/paths/languages/ramp"), []string{"Ramp Languages"})
}

// TestCourseWithOnlyAnOverviewStartsItsSequenceAtTheOverview proves a course whose only learning page is its top-level
// overview starts its lesson sequence there, so the landing lists that page.
func TestCourseWithOnlyAnOverviewStartsItsSequenceAtTheOverview(t *testing.T) {
	t.Parallel()
	deps := learnBranchDeps()
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn", Title: "Learn", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses", Title: "Courses", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/demo", Title: "Demo", Course: "demo", Kind: "learning", IsSection: true, Weight: 1},
		{Locale: "en", Course: "demo", Kind: "learning", Slug: "overview", Path: "learn/courses/demo/overview", Title: "Demo Overview", Weight: 1},
	})
	deps.Paths = coursepaths.NewFakeStore(nil,
		[]coursepaths.Course{{ID: "demo", Title: "Demo", Description: "A demo course", Format: "course", Hours: 1}}, nil)
	body := getPage(t, deps, "/en/learn/courses/demo")
	requireAll(t, "course with only an overview", body, []string{"/en/learn/courses/demo/overview"})
}
