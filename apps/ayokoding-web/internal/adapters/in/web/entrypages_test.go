package web_test

import (
	"fmt"
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// entryDeps replaces the canned content tree and path catalog with the given doubles, keeping the rest of the fixture.
func entryDeps(pages []content.Page, paths []coursepaths.LearningPath) web.Deps {
	deps := web.SeedFixtureDeps("parity", web.CannedSources)
	deps.Content = content.NewFakeStore(pages)
	deps.Paths = coursepaths.NewFakeStore(paths, nil, nil)
	return deps
}

// bilingualSections is a two-locale tree: English has two top-level sections and one loose page, Indonesian has three
// top-level sections and one draft section, and each locale holds a nested section that is not top-level.
func bilingualSections() []content.Page {
	return []content.Page{
		{Locale: "en", Path: "learn", Title: "Learn", Description: "Learn things", IsSection: true, Weight: 1},
		{Locale: "en", Path: "rants", Title: "Rants", Description: "Opinions", IsSection: true, Weight: 2},
		{Locale: "en", Path: "learn/courses", Title: "Courses", IsSection: true},
		{Locale: "en", Path: "about-ayokoding", Title: "About", Description: "About the site"},
		{Locale: "id", Path: "belajar", Title: "Belajar", Description: "Belajar hal", IsSection: true, Weight: 1},
		{Locale: "id", Path: "celoteh", Title: "Celoteh", Description: "Opini", IsSection: true, Weight: 2},
		{Locale: "id", Path: "konten-video", Title: "Konten Video", Description: "Video", IsSection: true, Weight: 3},
		{Locale: "id", Path: "arsip", Title: "Arsip", IsSection: true, Draft: true},
		{Locale: "id", Path: "belajar/dasar", Title: "Dasar", IsSection: true},
	}
}

func careerPath(id, title string) coursepaths.LearningPath {
	return coursepaths.LearningPath{ID: id, Title: title, Category: "careers"}
}

// indexes returns the byte offset of each marker in body, failing when one is missing.
func indexes(t *testing.T, body string, markers ...string) []int {
	t.Helper()
	offsets := make([]int, 0, len(markers))
	for _, marker := range markers {
		at := strings.Index(body, marker)
		if at < 0 {
			t.Fatalf("body misses %q", marker)
		}
		offsets = append(offsets, at)
	}
	return offsets
}

// TestBrowseListsEachLocalesTopLevelSections locks the browse contract: each locale's page lists exactly its own
// top-level sections, in tree order, with links in that locale. Nested sections, loose pages, and drafts stay out.
func TestBrowseListsEachLocalesTopLevelSections(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, entryDeps(bilingualSections(), nil)).Handler()

	en := request(t, handler, http.MethodGet, "/en/browse")
	if en.Code != http.StatusOK {
		t.Fatalf("en browse status = %d, want 200", en.Code)
	}
	enBody := en.Body.String()
	if got := strings.Count(enBody, "data-browse-section="); got != 2 {
		t.Fatalf("en browse lists %d sections, want 2", got)
	}
	indexes(t, enBody, `data-browse-section="learn"`, `href="/en/learn"`, `data-browse-section="rants"`, `href="/en/rants"`,
		"Browse every AyoKoding section in one place.")
	// The shared header links to some pages, so the absent check reads the section cards only.
	for _, absent := range []string{`data-browse-section="about-ayokoding"`, `data-browse-section="learn/courses"`, "Konten Video"} {
		if strings.Contains(enBody, absent) {
			t.Fatalf("en browse must not list %q", absent)
		}
	}

	id := request(t, handler, http.MethodGet, "/id/browse")
	if id.Code != http.StatusOK {
		t.Fatalf("id browse status = %d, want 200", id.Code)
	}
	idBody := id.Body.String()
	if got := strings.Count(idBody, "data-browse-section="); got != 3 {
		t.Fatalf("id browse lists %d sections, want 3", got)
	}
	order := indexes(t, idBody, `data-browse-section="belajar"`, `data-browse-section="celoteh"`, `data-browse-section="konten-video"`)
	if order[0] >= order[1] || order[1] >= order[2] {
		t.Fatalf("id browse sections out of tree order: %v", order)
	}
	indexes(t, idBody, `href="/id/belajar"`, "Jelajahi seluruh bagian AyoKoding dalam satu tempat.")
	if strings.Contains(idBody, "Arsip") || strings.Contains(idBody, `href="/en/`) {
		t.Fatal("id browse must not list a draft or an English link")
	}
}

// TestBrowseRejectsAnUnsupportedLocale locks the locale guard of the browse page.
func TestBrowseRejectsAnUnsupportedLocale(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, entryDeps(bilingualSections(), nil)).Handler()
	if recorder := request(t, handler, http.MethodGet, "/fr/browse"); recorder.Code != http.StatusNotFound {
		t.Fatalf("unsupported locale browse status = %d, want 404", recorder.Code)
	}
}

// TestBrowseUnavailableCatalogIsGeneric locks the unavailable-catalog contract: the browse page answers a generic 500
// rather than an empty list that would hide the outage.
func TestBrowseUnavailableCatalogIsGeneric(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps(web.FixtureUnavailableCatalog, web.CannedSources)).Handler()
	if recorder := request(t, handler, http.MethodGet, "/en/browse"); recorder.Code != http.StatusInternalServerError {
		t.Fatalf("unavailable catalog browse status = %d, want 500", recorder.Code)
	}
}

// TestToolsIndexListsBothToolsInTheLocale locks the tools index: both tools appear with the locale's link text and
// description, and each link names the tool's own page.
func TestToolsIndexListsBothToolsInTheLocale(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()

	en := request(t, handler, http.MethodGet, "/en/tools")
	if en.Code != http.StatusOK {
		t.Fatalf("en tools status = %d, want 200", en.Code)
	}
	enBody := en.Body.String()
	indexes(t, enBody,
		"Cost of Living Calculator", "Compare monthly living costs, savings, and the minimum role needed across cities.",
		`href="/en/tools/cost-of-living-calculator"`,
		"AI Model Benchmark", `href="/en/tools/ai-benchmark"`)
	if strings.Contains(enBody, "Kalkulator Biaya Hidup") {
		t.Fatal("en tools index must not show Indonesian link text")
	}

	id := request(t, handler, http.MethodGet, "/id/tools")
	if id.Code != http.StatusOK {
		t.Fatalf("id tools status = %d, want 200", id.Code)
	}
	idBody := id.Body.String()
	indexes(t, idBody,
		"Kalkulator Biaya Hidup", "Bandingkan biaya hidup bulanan, tabungan, dan jabatan minimum yang dibutuhkan di berbagai kota.",
		`href="/id/tools/cost-of-living-calculator"`,
		"Tolok Ukur Model AI", `href="/id/tools/ai-benchmark"`)
	if strings.Contains(idBody, "AI Model Benchmark") {
		t.Fatal("id tools index must not show English link text")
	}
}

// TestToolsIndexRejectsAnUnsupportedLocale locks the locale guard of the tools index.
func TestToolsIndexRejectsAnUnsupportedLocale(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	if recorder := request(t, handler, http.MethodGet, "/fr/tools"); recorder.Code != http.StatusNotFound {
		t.Fatalf("unsupported locale tools status = %d, want 404", recorder.Code)
	}
}

// TestLandingListsSectionsAndCareerPaths locks the landing: a card for each top-level section and each careers path,
// the curated blurb of an overridden section, and the tools teaser. A skills path is not a landing path.
func TestLandingListsSectionsAndCareerPaths(t *testing.T) {
	t.Parallel()
	paths := []coursepaths.LearningPath{
		careerPath("careers/backend", "Backend"),
		careerPath("careers/ai-engineer", "AI Engineer"),
		{ID: "skills/sql-skills", Title: "SQL Skills", Category: "skills"},
	}
	handler := web.NewServer(web.Config{Port: 3102}, entryDeps(bilingualSections(), paths)).Handler()

	recorder := request(t, handler, http.MethodGet, "/en")
	if recorder.Code != http.StatusOK {
		t.Fatalf("en landing status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	indexes(t, body,
		`data-landing-section="learn"`, "Languages, architecture, system design — by example.",
		`data-landing-section="rants"`, "Opinionated takes — a first-class section.",
		`data-landing-path="careers/backend"`, `href="/en/learn/paths/careers/backend"`, "Backend",
		`data-landing-path="careers/ai-engineer"`, "AI Engineer",
		"Learn to build software, the clear way.", "Choose your path",
		`href="/en/tools/cost-of-living-calculator"`)
	if got := strings.Count(body, "data-landing-section="); got != 2 {
		t.Fatalf("en landing lists %d sections, want 2", got)
	}
	for _, absent := range []string{"SQL Skills", "Explore this section."} {
		if strings.Contains(body, absent) {
			t.Fatalf("en landing must not show %q", absent)
		}
	}
	// The about page is listed only by site chrome, the footer's About column and the drawer's tree (P6S-03), never as
	// a landing entry.
	if got := strings.Count(body, `href="/en/about-ayokoding"`); got != 2 {
		t.Fatalf("en landing links the about page %d times, want 2 (the footer and the drawer)", got)
	}
}

// TestLandingOrdersCuratedSectionsFirstWithFallbackBlurb locks the landing order: a section with a curated order sorts
// first, and a section without one keeps tree order behind it and takes the locale's fallback blurb.
func TestLandingOrdersCuratedSectionsFirstWithFallbackBlurb(t *testing.T) {
	t.Parallel()
	pages := []content.Page{
		{Locale: "id", Path: "konten-video", Title: "Konten Video", IsSection: true, Weight: 0},
		{Locale: "id", Path: "belajar", Title: "Belajar", IsSection: true, Weight: 5},
		{Locale: "id", Path: "celoteh", Title: "Celoteh", IsSection: true, Weight: 6},
	}
	handler := web.NewServer(web.Config{Port: 3102}, entryDeps(pages, nil)).Handler()
	recorder := request(t, handler, http.MethodGet, "/id")
	if recorder.Code != http.StatusOK {
		t.Fatalf("id landing status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	order := indexes(t, body, `data-landing-section="belajar"`, `data-landing-section="celoteh"`, `data-landing-section="konten-video"`)
	if order[0] >= order[1] || order[1] >= order[2] {
		t.Fatalf("id landing sections out of order: %v", order)
	}
	indexes(t, body, "Bahasa, arsitektur, dan desain sistem — lewat contoh.", "Jelajahi bagian ini.")
	if strings.Contains(body, "data-landing-path=") {
		t.Fatal("id landing without careers paths must not show path cards")
	}
}

// TestLandingShowsAtMostFourCareerCards locks the cap the old landing applies to its path cards.
func TestLandingShowsAtMostFourCareerCards(t *testing.T) {
	t.Parallel()
	var paths []coursepaths.LearningPath
	for index := range 5 {
		id := fmt.Sprintf("careers/path-%d", index)
		paths = append(paths, careerPath(id, fmt.Sprintf("Path %d", index)))
	}
	handler := web.NewServer(web.Config{Port: 3102}, entryDeps(bilingualSections(), paths)).Handler()
	body := request(t, handler, http.MethodGet, "/en").Body.String()
	if got := strings.Count(body, "data-landing-path="); got != 4 {
		t.Fatalf("landing shows %d career cards, want 4", got)
	}
}

// TestLandingRejectsAnUnsupportedLocaleAndAnUnavailableCatalog locks the landing guards.
func TestLandingRejectsAnUnsupportedLocaleAndAnUnavailableCatalog(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, entryDeps(bilingualSections(), nil)).Handler()
	if recorder := request(t, handler, http.MethodGet, "/fr"); recorder.Code != http.StatusNotFound {
		t.Fatalf("unsupported locale landing status = %d, want 404", recorder.Code)
	}
	unavailable := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps(web.FixtureUnavailableCatalog, web.CannedSources)).Handler()
	if recorder := request(t, unavailable, http.MethodGet, "/en"); recorder.Code != http.StatusInternalServerError {
		t.Fatalf("unavailable catalog landing status = %d, want 500", recorder.Code)
	}
}

// TestLandingPathCardsShowTheArcTitleCourseCountAndStart locks the hero's path cards in the old hero's shape: the
// arc title as the description, the course count as a badge, and the start action after the title.
func TestLandingPathCardsShowTheArcTitleCourseCountAndStart(t *testing.T) {
	t.Parallel()
	path := coursepaths.LearningPath{
		ID:       "software-engineer",
		Title:    "Software Engineer",
		Category: "careers",
		Arc:      "fundamentally-strong",
		Phases: []coursepaths.Phase{
			{Name: "Core", Kind: "core", Courses: []string{"a", "b"}},
			{Name: "Extension", Kind: "extension", Courses: []string{"c"}},
		},
	}
	handler := web.NewServer(web.Config{Port: 3102}, entryDeps(bilingualSections(), []coursepaths.LearningPath{path})).Handler()

	en := request(t, handler, http.MethodGet, "/en")
	indexes(t, en.Body.String(),
		`data-landing-path="software-engineer"`, "Software Engineer", "Fundamentally Strong", "~3 courses", "Start")

	id := request(t, handler, http.MethodGet, "/id")
	indexes(t, id.Body.String(), `data-landing-path="software-engineer"`, "Fundamentally Strong", "~3 courses", "Mulai")
}
