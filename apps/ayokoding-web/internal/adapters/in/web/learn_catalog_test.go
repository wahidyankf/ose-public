package web_test

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// catalogDeps is the fixture with three courses: one in a known category, one outline course in another known category,
// and one whose authored category is not in the taxonomy, which gets its own group.
func catalogDeps() web.Deps {
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources())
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
			{ID: "secure-web", Title: "Secure Web", Description: "Secure HTTP", Format: "primer", Category: "security", Outline: true},
			{ID: "misc", Title: "Misc", Description: "Uncategorised", Format: "primer", Category: "unknown-group"},
		},
		nil,
	)
	return deps
}

// TestCourseCatalogGroupsCoursesByTheCategoryTaxonomy proves the catalog orders the categories as the taxonomy does,
// with the unknown-category group last, and that each card states its format, its estimate, and its path count.
func TestCourseCatalogGroupsCoursesByTheCategoryTaxonomy(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, catalogDeps()).Handler()
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/en/learn/courses", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	for _, want := range []string{
		"3 courses in 3 categories.",
		`aria-label="Course categories"`,
		`data-sidebar-nav`,
		`aria-label="Breadcrumb"`,
		`data-category="programming-languages"`,
		"Programming languages",
		"Short primers that make you productive in one language.",
		`data-course="go-basics"`,
		"Code by example",
		"About 19 h",
		"In 1 path",
		`data-category="security"`,
		`data-course="secure-web"`,
		"Outline",
		`data-category="unknown-group"`,
		"Unknown Group",
		`data-course="misc"`,
	} {
		if !strings.Contains(body, want) {
			t.Errorf("catalog is missing %q", want)
		}
	}
	first := strings.Index(body, `data-category="programming-languages"`)
	second := strings.Index(body, `data-category="security"`)
	last := strings.Index(body, `data-category="unknown-group"`)
	if first == -1 || second == -1 || last == -1 || first >= second || second >= last {
		t.Errorf("category order = %d, %d, %d; want taxonomy order with the unknown group last", first, second, last)
	}
}

// TestIndonesianCatalogLinksCourseWithoutIndonesianPageToItsEnglishLanding proves the Indonesian catalog never offers
// a not-found course landing (AYB-117, R2-01): the course has English lessons and no Indonesian page, so its
// Indonesian card links to the English landing, while the English catalog is unchanged.
func TestIndonesianCatalogLinksCourseWithoutIndonesianPageToItsEnglishLanding(t *testing.T) {
	t.Parallel()
	deps := englishOnlyCourseDeps()
	idBody := getPage(t, deps, "/id/learn/courses")
	if !strings.Contains(idBody, `<a href="/en/learn/courses/go-basics">Go Basics</a>`) {
		t.Error("Indonesian catalog is missing the English landing link for the course with no Indonesian page")
	}
	if strings.Contains(idBody, `<a href="/id/learn/courses/go-basics">`) {
		t.Error("Indonesian catalog offers the not-found landing /id/learn/courses/go-basics")
	}
	enBody := getPage(t, deps, "/en/learn/courses")
	if !strings.Contains(enBody, `<a href="/en/learn/courses/go-basics">Go Basics</a>`) {
		t.Error("English catalog lost the go-basics landing link")
	}
}
