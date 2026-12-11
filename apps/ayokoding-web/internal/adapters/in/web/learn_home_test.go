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

// learnHomeDeps is the fixture with one careers path in an arc, the arc's content title, and the course estimates
// the Learn home totals. The path has two core phases and one optional phase; only the core courses count.
func learnHomeDeps() web.Deps {
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources())
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn", Title: "Learn", Description: "Learn by example.", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/paths/careers/fundamentally-strong", Title: "Fundamentally Strong", IsSection: true, Weight: 1},
	})
	deps.Paths = coursepaths.NewFakeStore(
		[]coursepaths.LearningPath{{
			ID:          "careers/fundamentally-strong/software-engineer",
			Title:       "Software Engineer",
			Category:    "careers",
			Arc:         "fundamentally-strong",
			Description: "For engineers who want strong fundamentals.",
			Goals:       []string{"go-web"},
			Phases: []coursepaths.Phase{
				{Name: "Foundations", Kind: "core", Courses: []string{"go-basics"}},
				{Name: "Depth", Kind: "core", Courses: []string{"go-web"}},
				{Name: "Extras", Kind: "extension", Courses: []string{"web"}},
			},
		}},
		[]coursepaths.Course{
			{ID: "go-basics", Title: "Go Basics", Description: "Learn Go", Format: "course", Effort: "19 hours", Category: "fundamentals", Hours: 19},
			{ID: "go-web", Title: "Go Web", Description: "Serve HTTP", Format: "course", Effort: "6 hours", Category: "fundamentals", Hours: 6},
			{ID: "web", Title: "Web", Description: "Build for the web", Format: "course", Effort: "2 hours", Category: "fundamentals", Hours: 2},
		},
		nil,
	)
	return deps
}

// TestLearnHomeShowsArcCardsWithTheirTotalsAndTheStartCard proves the Learn home groups careers paths under their arc
// title and states each path's size, core hours, and goal, and that the start card keeps its progress hooks.
func TestLearnHomeShowsArcCardsWithTheirTotalsAndTheStartCard(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, learnHomeDeps()).Handler()
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/en/learn", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	for _, want := range []string{
		"Learn by example.",
		`data-learn-arc="fundamentally-strong"`,
		"Fundamentally Strong",
		`href="/en/learn/paths/careers/fundamentally-strong/software-engineer"`,
		"For engineers who want strong fundamentals.",
		"2 core phases",
		"1 optional",
		"About 25 h",
		"Goal: Go Web",
		`data-progress-slot="continue-learning"`,
		`data-progress-control="continue-primary"`,
		"Choose a path",
		"Browse all courses",
		`data-progress-control="reset-trigger"`,
	} {
		if !strings.Contains(body, want) {
			t.Errorf("Learn home is missing %q", want)
		}
	}
}

// TestLearnHomeCardsShowTheirProgressLine proves each careers card carries the old card's progress line (P6L-01): the
// reader's status word, the core course count, and a meter, with hooks that list only the core courses for the
// browser script to fill from the stored progress (D9). The extension course is not counted.
func TestLearnHomeCardsShowTheirProgressLine(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, learnHomeDeps()).Handler()
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/en/learn", nil))
	body := recorder.Body.String()
	for _, want := range []string{
		`class="path-card-progress"`,
		`data-path-status`,
		"Not started",
		`data-path-count`,
		"0 of 2 core courses done",
		`data-path-meter`,
		`data-path-courses`,
		`<li data-course="go-basics" data-lessons=""></li>`,
		`<li data-course="go-web" data-lessons=""></li>`,
	} {
		if !strings.Contains(body, want) {
			t.Errorf("Learn home card is missing %q", want)
		}
	}
	if strings.Contains(body, `data-course="web"`) {
		t.Error("the optional extension course must not be counted on the card")
	}
}

// TestLearnHomeResetControlCarriesItsLocalizedWording proves the reset control hands the browser its confirmation and
// status text in the reader's locale: the English wording in English, and the earlier TypeScript site's Indonesian wording in id.
func TestLearnHomeResetControlCarriesItsLocalizedWording(t *testing.T) {
	t.Parallel()
	cases := []struct {
		path    string
		confirm string
		done    string
	}{
		{
			path:    "/en/learn",
			confirm: "Reset all learning progress in this browser?",
			done:    "Progress reset.",
		},
		{
			path:    "/id/learn",
			confirm: "Atur ulang semua progres? Ini menghapus semua halaman yang sudah selesai di browser ini. Tindakan ini tidak bisa dibatalkan.",
			done:    "Progres diatur ulang.",
		},
	}
	for _, testCase := range cases {
		handler := web.NewServer(web.Config{Port: web.DefaultPort}, learnHomeDeps()).Handler()
		recorder := httptest.NewRecorder()
		handler.ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, testCase.path, nil))
		if recorder.Code != http.StatusOK {
			t.Fatalf("%s status = %d, want 200", testCase.path, recorder.Code)
		}
		body := recorder.Body.String()
		for _, want := range []string{
			`data-progress-control="reset-trigger"`,
			`data-confirm-text="` + testCase.confirm + `"`,
			`data-done-text="` + testCase.done + `"`,
		} {
			if !strings.Contains(body, want) {
				t.Errorf("%s reset control is missing %q", testCase.path, want)
			}
		}
	}
}

// TestLearnHomeKeepsTheContentSidebar proves the Learn home sits beside the content sidebar, as the old Learn home does
// from the medium breakpoint up (P6L-01). The sidebar's landmarks are part of the page's structure.
func TestLearnHomeKeepsTheContentSidebar(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, learnHomeDeps()).Handler()
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/en/learn", nil))
	body := recorder.Body.String()
	for _, want := range []string{`data-sidebar`, `class="content-layout"`, `data-sidebar-nav`} {
		if !strings.Contains(body, want) {
			t.Errorf("Learn home is missing the sidebar marker %q", want)
		}
	}
}
