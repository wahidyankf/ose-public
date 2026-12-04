package web_test

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/coursepaths"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
)

// pathsDeps is one careers path in an arc, one skills path, and the two courses they use.
func pathsDeps() web.Deps {
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources)
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn/paths/careers", Title: "Careers", Description: "Career-oriented learning paths — ordered routes through the course library toward a specific professional outcome.", IsSection: true, Weight: 10},
		{Locale: "en", Path: "learn/paths/careers/fundamentally-strong", Title: "Fundamentally Strong", IsSection: true, Weight: 1},
	})
	deps.Paths = coursepaths.NewFakeStore(
		[]coursepaths.LearningPath{
			{
				ID:       "careers/fundamentally-strong/software-engineer",
				Title:    "Software Engineer",
				Category: "careers",
				Arc:      "fundamentally-strong",
				Phases:   []coursepaths.Phase{{Name: "Foundations", Kind: "core", Courses: []string{"go-basics"}}},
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
			{ID: "go-web", Title: "Go Web", Description: "Serve HTTP", Format: "primer", Category: "programming-languages", Hours: 6},
		},
		nil,
	)
	return deps
}

// getPage serves one URL of the deps and returns the body, failing the test unless the page is 200.
func getPage(t *testing.T, deps web.Deps, target string) string {
	t.Helper()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, deps).Handler()
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, target, nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("%s status = %d, want 200", target, recorder.Code)
	}
	return recorder.Body.String()
}

// requireAll fails the test for each wanted fragment that the body lacks.
func requireAll(t *testing.T, page, body string, wants []string) {
	t.Helper()
	for _, want := range wants {
		if !strings.Contains(body, want) {
			t.Errorf("%s is missing %q", page, want)
		}
	}
}

// TestPathsHubShowsCareerArcsAndSkillPathsAsCards proves the paths hub groups the careers paths under their arc with the
// category strapline, lists the skills paths as cards under their own strapline, and links the course library.
func TestPathsHubShowsCareerArcsAndSkillPathsAsCards(t *testing.T) {
	body := getPage(t, pathsDeps(), "/en/learn/paths")
	requireAll(t, "paths hub", body, []string{
		"Choose your path.",
		`data-category="careers"`,
		"Careers",
		"A focused core for your goal, then optional depth",
		`data-learn-arc="fundamentally-strong"`,
		"Fundamentally Strong",
		`href="/en/learn/paths/careers/fundamentally-strong/software-engineer"`,
		`data-category="skills"`,
		"Skills",
		"Up and running fast, then deeper and deeper",
		`href="/en/learn/paths/skills/ramp-go"`,
		"2 courses",
		"About 25 h",
		`href="/en/browse"`,
		"Browse the full course library",
	})
}

// TestPathCategoryPagesListTheirArcsOrPaths proves the careers category lists each arc under a heading that links to
// the arc page, with its path cards, and the skills category lists its paths as cards.
func TestPathCategoryPagesListTheirArcsOrPaths(t *testing.T) {
	careers := getPage(t, pathsDeps(), "/en/learn/paths/careers")
	requireAll(t, "careers category", careers, []string{
		"<h1>Careers</h1>",
		`data-learn-arc="fundamentally-strong"`,
		`href="/en/learn/paths/careers/fundamentally-strong"`,
		"Fundamentally Strong",
		`href="/en/learn/paths/careers/fundamentally-strong/software-engineer"`,
	})
	skills := getPage(t, pathsDeps(), "/en/learn/paths/skills")
	requireAll(t, "skills category", skills, []string{
		"<h1>Skills</h1>",
		`href="/en/learn/paths/skills/ramp-go"`,
		"Ramp Go",
	})
}
