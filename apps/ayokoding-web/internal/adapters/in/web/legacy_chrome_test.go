package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// legacyChromeDeps is two legacy siblings: a legacy page is not a course lesson, so it has no course sequence.
func legacyChromeDeps() web.Deps {
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources)
	deps.Content = content.NewFakeStore([]content.Page{
		{Locale: "en", Course: content.KindLegacy, Kind: content.KindLegacy, Slug: "alpha", Title: "Alpha", Weight: 1, BodyHTML: "<p>Alpha body.</p>"},
		{Locale: "en", Course: content.KindLegacy, Kind: content.KindLegacy, Slug: "beta", Title: "Beta", Weight: 2, BodyHTML: "<p>Beta body.</p>"},
	})
	return deps
}

// TestLegacyPageShowsNoCourseProgressCard proves a legacy page renders no course progress card and no course context
// bar: it has no course sequence, so "Page 0 of 0" and "0 of 0 pages done" never appear on it.
func TestLegacyPageShowsNoCourseProgressCard(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, legacyChromeDeps()).Handler()
	recorder := request(t, handler, http.MethodGet, "/en/learn/legacy/beta")
	if recorder.Code != http.StatusOK {
		t.Fatalf("legacy status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	for _, absent := range []string{`data-course-progress`, `class="lesson-context"`, `data-progress-slot="context-bar"`, "pages done", "Page 0 of 0", `data-progress-control="complete-trigger"`} {
		if strings.Contains(body, absent) {
			t.Fatalf("legacy page must not render %q", absent)
		}
	}
	if !strings.Contains(body, "<h1>Beta</h1>") {
		t.Fatal("legacy page must keep its title")
	}
}

// TestLegacyPageNeighboursAreItsOwnLevel proves a legacy page's previous and next controls are its level neighbours, as
// the earlier TypeScript site's page navigation does, and never the course fallback.
func TestLegacyPageNeighboursAreItsOwnLevel(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, legacyChromeDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en/learn/legacy/beta").Body.String()
	if !strings.Contains(body, `class="page-nav-prev" href="/en/learn/legacy/alpha"`) {
		t.Fatal("legacy page must link its previous level neighbour")
	}
	if strings.Contains(body, "data-back-course") {
		t.Fatal("legacy page must not fall back to a course link for its previous control")
	}
}
