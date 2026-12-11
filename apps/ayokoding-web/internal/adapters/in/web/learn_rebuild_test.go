package web_test

import (
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// rebuildDeps is the paths fixture with one careers path that has a description, a goal, and an assumed course, and one
// skills path. Its course go-web declares two prerequisites, one inside the skills path and one outside it.
func rebuildDeps() web.Deps {
	deps := pathsDeps()
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn/paths/careers", Title: "Careers", Description: "Career-oriented learning paths.", IsSection: true, Weight: 10},
		{Locale: "en", Path: "learn/paths/careers/fundamentally-strong", Title: "Fundamentally Strong", IsSection: true, Weight: 1},
		{Locale: "en", Course: "go-basics", Kind: "learning", Slug: "hello-world", Path: "learn/courses/go-basics/learning/hello-world", Title: "Hello World", Weight: 1},
		{Locale: "en", Course: "go-web", Kind: "learning", Slug: "hello-web", Path: "learn/courses/go-web/learning/hello-web", Title: "Hello Web", Weight: 1},
	})
	deps.Paths = coursepaths.NewFakeStore(
		[]coursepaths.LearningPath{
			{
				ID:          "careers/fundamentally-strong/software-engineer",
				Title:       "Software Engineer",
				Category:    "careers",
				Arc:         "fundamentally-strong",
				Description: "For engineers who want a backend job.",
				Goals:       []string{"go-web"},
				Assumes:     []string{"just-enough-python"},
				Phases:      []coursepaths.Phase{{Name: "Foundations", Kind: "core", Courses: []string{"go-basics"}}},
			},
			{
				ID:       "skills/ramp-go",
				Title:    "Ramp Go",
				Category: "skills",
				Phases:   []coursepaths.Phase{{Name: "Ramp", Kind: "core", Courses: []string{"go-basics", "go-web"}}},
			},
		},
		[]coursepaths.Course{
			{ID: "go-basics", Title: "Go Basics", Description: "Learn Go", Format: "by-example", Category: "programming-languages", Hours: 19},
			{ID: "go-web", Title: "Go Web", Description: "Serve HTTP", Format: "primer", Category: "programming-languages", Hours: 6, Prerequisites: []string{"go-basics", "legacy"}},
			{ID: "legacy", Title: "Legacy", Description: "Archived", Format: "primer", Category: "programming-languages", Hours: 2},
		},
		nil,
	)
	return deps
}

// TestSkillsCardsShowTheRampMilestoneStrip proves each skills path card carries the three ramp milestones in order, and
// the careers card carries none (old www skills-fixed-arc-statement, AYW-117).
func TestSkillsCardsShowTheRampMilestoneStrip(t *testing.T) {
	t.Parallel()
	body := getPage(t, rebuildDeps(), "/en/learn/paths/skills")
	if got := strings.Count(body, "data-ramp-strip"); got != 1 {
		t.Fatalf("ramp strips on the skills page = %d, want one per skills card", got)
	}
	dangerous := strings.Index(body, ">Dangerous<")
	comfortable := strings.Index(body, ">Comfortable<")
	confident := strings.Index(body, ">Confident<")
	if dangerous < 0 || comfortable < dangerous || confident < comfortable {
		t.Fatalf("ramp milestones out of order: Dangerous=%d Comfortable=%d Confident=%d", dangerous, comfortable, confident)
	}
	if strings.Contains(getPage(t, rebuildDeps(), "/en/learn/paths/careers"), "data-ramp-strip") {
		t.Fatal("a careers card must not carry the ramp strip")
	}
}

// TestPathCardStatesWhoSizeTimeProgressAndViewPath proves a path card on the hub says who the path is for, its size, its
// estimated time, its progress in words, and ends with a View path link (old www AYW-116).
func TestPathCardStatesWhoSizeTimeProgressAndViewPath(t *testing.T) {
	t.Parallel()
	body := getPage(t, rebuildDeps(), "/en/learn/paths")
	requireAll(t, "/en/learn/paths", body, []string{
		"For engineers who want a backend job.",
		"1 core phase",
		"About 19 h",
		"Not started",
		"0 of 1 core courses done",
		"View path →",
	})
}

// TestSingleCorePhasePathCardReadsSingular proves a one-phase path reads "1 core phase" and never the plural (old www
// AYW-119).
func TestSingleCorePhasePathCardReadsSingular(t *testing.T) {
	t.Parallel()
	body := getPage(t, rebuildDeps(), "/en/learn/paths")
	requireAll(t, "/en/learn/paths", body, []string{"1 core phase"})
	if strings.Contains(body, "1 core phases") {
		t.Fatal("one core phase must not read the plural")
	}
}

// TestBeforeYouStartNoteNamesAssumedCourseByReadableTitle proves an assumed course with no page in the locale shows its
// title, never its raw slug (old www AYW-131).
func TestBeforeYouStartNoteNamesAssumedCourseByReadableTitle(t *testing.T) {
	t.Parallel()
	body := getPage(t, rebuildDeps(), "/en/learn/paths/careers/fundamentally-strong/software-engineer")
	requireAll(t, "path landing", body, []string{
		"Before you start",
		"This path assumes you already know:",
		`<a href="/en/learn/courses/just-enough-python"`,
		">Just Enough Python</a>",
	})
	if strings.Contains(body, ">just-enough-python</a>") {
		t.Fatal("the assumed course link shows the raw slug")
	}
}

// TestPathLandingAndHubReadInIndonesian proves the path landing names its note in Indonesian under /id, and the hub links
// the course library in Indonesian (old www AYW-156).
func TestPathLandingAndHubReadInIndonesian(t *testing.T) {
	t.Parallel()
	landing := getPage(t, rebuildDeps(), "/id/learn/paths/careers/fundamentally-strong/software-engineer")
	requireAll(t, "/id path landing", landing, []string{"Sebelum memulai", "Jalur ini mengasumsikan Anda sudah menguasai:"})
	hub := getPage(t, rebuildDeps(), "/id/learn/paths")
	requireAll(t, "/id/learn/paths", hub, []string{"Jelajahi seluruh pustaka kursus"})
}

// TestPrerequisiteLinkKeepsPathContextOnlyInsideTheActivePath proves a prerequisite link carries ?path= when that course is
// in the active path, and opens its canonical page without it when the course is outside the path (old www AYW-142).
func TestPrerequisiteLinkKeepsPathContextOnlyInsideTheActivePath(t *testing.T) {
	t.Parallel()
	body := getPage(t, rebuildDeps(), "/en/learn/courses/go-web?path=skills/ramp-go")
	requireAll(t, "in-path course", body, []string{
		`href="/en/learn/courses/go-basics?path=skills/ramp-go"`,
		`href="/en/learn/courses/legacy"`,
	})
	if strings.Contains(body, `href="/en/learn/courses/legacy?path=`) {
		t.Fatal("a prerequisite outside the active path keeps the path context")
	}
}

// TestPathReadoutStatesCoursePositionForPhones proves a course in path context states its position as course k of N in
// the readout the phone layout shows (old www AYW-138).
func TestPathReadoutStatesCoursePositionForPhones(t *testing.T) {
	t.Parallel()
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources())
	body := getPage(t, deps, "/en/learn/courses/go-web?path=backend-id")
	requireAll(t, "path readout", body, []string{`data-path-readout`, "on path · course 2 of 3"})
	if strings.Contains(getPage(t, deps, "/en/learn/courses/go-web"), "data-path-readout") {
		t.Fatal("the readout appears without a path context")
	}
}
