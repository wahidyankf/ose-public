package web_test

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// pathsDeps is one careers path in an arc, one skills path, and the two courses they use.
func pathsDeps() web.Deps {
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources())
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn/paths/careers", Title: "Careers", Description: "Career-oriented learning paths — ordered routes through the course library toward a specific professional outcome.", IsSection: true, Weight: 10},
		{Locale: "en", Path: "learn/paths/careers/fundamentally-strong", Title: "Fundamentally Strong", IsSection: true, Weight: 1},
		// The course landing answers only when the course has a published page, so the path's course has one here.
		{Locale: "en", Course: "go-basics", Kind: "learning", Slug: "hello-world", Path: "learn/courses/go-basics/learning/hello-world", Title: "Hello World", Weight: 1},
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
	handler.ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, target, nil))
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
	t.Parallel()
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
	t.Parallel()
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

// draftPathDeps is the paths fixture plus the draft index pages of the e2e fixture paths in both locales, as the real
// corpus holds them. A draft is not published, so no route serves it.
func draftPathDeps() web.Deps {
	deps := pathsDeps()
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn/paths/skills/e2e-fixture-alpha", Title: "E2E Fixture Alpha", IsSection: true, Weight: 1, Draft: true},
		{Locale: "en", Path: "learn/paths/skills/e2e-fixture-beta", Title: "E2E Fixture Beta", IsSection: true, Weight: 2, Draft: true},
		{Locale: "id", Path: "learn/paths/skills/e2e-fixture-alpha", Title: "E2E Fixture Alpha", IsSection: true, Weight: 1, Draft: true},
		{Locale: "id", Path: "learn/paths/skills/e2e-fixture-beta", Title: "E2E Fixture Beta", IsSection: true, Weight: 2, Draft: true},
	})
	return deps
}

// requireNotFound fails the test unless the target answers 404 with the localized not-found page of its locale and no
// empty-state sentence for a path category.
func requireNotFound(t *testing.T, deps web.Deps, target string) {
	t.Helper()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, deps).Handler()
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, target, nil))
	if recorder.Code != http.StatusNotFound {
		t.Errorf("%s status = %d, want 404", target, recorder.Code)
	}
	heading := "<h2>Page Not Found</h2>"
	if strings.HasPrefix(target, "/id/") {
		heading = "<h2>Tidak ditemukan</h2>"
	}
	body := recorder.Body.String()
	if !strings.Contains(body, heading) || !strings.Contains(body, "data-usable-nav") {
		t.Errorf("%s is not the localized not-found page (want %q and data-usable-nav)", target, heading)
	}
	if strings.Contains(body, "No paths are available") {
		t.Errorf("%s shows the empty state for a path that does not exist", target)
	}
}

// TestUnknownPathShapesAnswerNotFound proves a path identifier that is neither a published path, nor a careers arc with
// roles, nor a known category (careers or skills) answers the localized not-found page in both locales. The empty state
// is reserved for a known category.
func TestUnknownPathShapesAnswerNotFound(t *testing.T) {
	t.Parallel()
	for _, target := range []string{
		"/en/learn/paths/not-a-category",
		"/en/learn/paths/careers/not-a-real",
		"/en/learn/paths/careers/fundamentally-strong/not-a-role",
		"/en/learn/paths/careers/fundamentally-strong/software-engineer/not-a-step",
		"/en/learn/paths/skills/not-a-real-parity-page",
		"/id/learn/paths/not-a-category",
		"/id/learn/paths/careers/not-a-real",
		"/id/learn/paths/careers/fundamentally-strong/not-a-role",
		"/id/learn/paths/skills/not-a-real-parity-page",
	} {
		requireNotFound(t, pathsDeps(), target)
	}
}

// TestDraftPathIndexAnswersNotFound proves the draft index pages of the e2e fixture paths answer the localized not-found
// page in both locales, because drafts are not published.
func TestDraftPathIndexAnswersNotFound(t *testing.T) {
	t.Parallel()
	for _, target := range []string{
		"/en/learn/paths/skills/e2e-fixture-alpha",
		"/en/learn/paths/skills/e2e-fixture-beta",
		"/id/learn/paths/skills/e2e-fixture-alpha",
		"/id/learn/paths/skills/e2e-fixture-beta",
	} {
		requireNotFound(t, draftPathDeps(), target)
	}
}

// TestKnownCategoryWithoutPublishedPathsKeepsItsEmptyState proves a known category with no published paths still answers
// 200 with the intentional empty state, in both locales.
func TestKnownCategoryWithoutPublishedPathsKeepsItsEmptyState(t *testing.T) {
	t.Parallel()
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources())
	deps.Paths = coursepaths.NewFakeStore(nil, nil, nil)
	for _, target := range []string{"/en/learn/paths/careers", "/en/learn/paths/skills", "/id/learn/paths/careers", "/id/learn/paths/skills"} {
		requireAll(t, target, getPage(t, deps, target), []string{"data-empty-state"})
	}
}
