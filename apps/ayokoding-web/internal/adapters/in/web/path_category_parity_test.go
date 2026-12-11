package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestPopulatedPathCategoryHasNoSeparateLearningNavigation proves a populated category ends with its path cards and no
// learning navigation block below them. The old category page wraps its arc groups in one navigation and has no Courses
// block; the empty state keeps the learning navigation (AYB-053). P6-Fix-Rest, path category.
func TestPopulatedPathCategoryHasNoSeparateLearningNavigation(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathsDeps(), "/en/learn/paths/careers")
	if strings.Contains(body, "data-learning-nav") {
		t.Fatal("a populated path category must not render a learning navigation block below its paths")
	}
	if !strings.Contains(body, `class="paths-arcs"`) {
		t.Fatal("a populated path category must wrap its arc groups in the navigation that the old page has")
	}
}

// TestPathCardTextKeepsTheOldLineHeights proves each path card's text uses the old Tailwind line heights: the title
// text-lg line (28 px), and the text-sm lines (20 px) for the description, goal, meta, and progress. The new card had a
// 24 px line for text-sm and 27 px for the title, which made each card 10 px taller than the old one.
func TestPathCardTextKeepsTheOldLineHeights(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	cases := []struct {
		selector string
		want     []string
	}{
		{".path-card-title", []string{"line-height: 1.75rem;"}},
		{".path-card-description,\n.path-card-meta", []string{"line-height: 1.25rem;"}},
		{".path-card-goal", []string{"line-height: 1.25rem;"}},
		{".path-card-progress", []string{"line-height: 1.25rem;", "margin: 0.75rem 0 0;"}},
	}
	for _, tc := range cases {
		block := cssBlock(t, css, tc.selector)
		for _, want := range tc.want {
			if !strings.Contains(block, want) {
				t.Fatalf("%s must keep the old line height with %q; rule: %s", tc.selector, want, block)
			}
		}
	}
}

// TestPathCardMeterSitsInsideTheProgressLine proves the progress meter is part of the progress line, as the old row
// (flex, min-h-5) holds its meter beside the status. A meter in its own block added 10 px under each card's progress.
func TestPathCardMeterSitsInsideTheProgressLine(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathsDeps(), "/en/learn/paths/careers")
	start := strings.Index(body, `<p class="path-card-progress">`)
	if start < 0 {
		t.Fatal("the path card must render its progress line")
	}
	end := strings.Index(body[start:], "</p>")
	if !strings.Contains(body[start:start+end], `class="path-card-meter"`) {
		t.Fatal("the path card meter must sit inside the progress line, not in its own block")
	}
}

// TestPathCategoryGroupHeadingAndStraplineKeepTheOldSpacing proves the category's arc headings are text-2xl with a 2 rem
// line and the old mt-8 above and mt-4 below, and the strapline is mt-2 under the h1. P6-Fix-Rest, path category.
func TestPathCategoryGroupHeadingAndStraplineKeepTheOldSpacing(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	heading := cssBlock(t, css, ".paths-category .arc-group > h2")
	for _, want := range []string{"margin: 2rem 0 1rem;", "font-size: 1.5rem;", "line-height: 2rem;"} {
		if !strings.Contains(heading, want) {
			t.Fatalf("the category arc heading must keep the old text-2xl spacing with %q; rule: %s", want, heading)
		}
	}
	strapline := cssBlock(t, css, ".paths-strapline")
	if !strings.Contains(strapline, "margin: 0.5rem 0 0;") {
		t.Fatalf("the category strapline must sit mt-2 under the heading; rule: %s", strapline)
	}
}

// TestPathCardProgressWrapsLikeTheOldRow proves the progress line is a wrapping flex row with the old gaps (gap-x-2 and
// gap-y-1) and the old meter width (w-12, and sm:w-16 from 40 rem), so a narrow card wraps the status, count, and meter
// onto the same three lines the old row uses (56 px at 768). The inline text wrapped to two lines (40 px).
func TestPathCardProgressWrapsLikeTheOldRow(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	progress := cssBlock(t, css, ".path-card-progress")
	for _, want := range []string{"display: flex;", "flex-wrap: wrap;", "column-gap: 0.5rem;", "row-gap: 0.25rem;", "min-height: 1.25rem;"} {
		if !strings.Contains(progress, want) {
			t.Fatalf("the path card progress line must wrap as the old row does with %q; rule: %s", want, progress)
		}
	}
	meter := cssBlock(t, css, ".path-card-meter")
	for _, want := range []string{"width: 3rem;", "flex-shrink: 0;", "height: 0.5rem;"} {
		if !strings.Contains(meter, want) {
			t.Fatalf("the path card meter must be the old w-12 bar with %q; rule: %s", want, meter)
		}
	}
	if !strings.Contains(css, "width: 4rem;") {
		t.Fatal("the path card meter must widen to w-16 from the sm breakpoint, as the old meter does")
	}
}

// TestPathCategoryShowsItsOwnDescriptionUnderTheHeading proves the category page's visible paragraph is the category's own
// content description, as the old category page shows (its seo description), not the hub's shorter strapline. The
// description is three lines at 375 (72 px), where the strapline was two (48 px). P6-Fix-Rest, path category.
func TestPathCategoryShowsItsOwnDescriptionUnderTheHeading(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathsDeps(), "/en/learn/paths/careers")
	if !strings.Contains(body, `<p class="paths-strapline">Career-oriented learning paths`) {
		t.Fatal("the careers category page must show its own content description under its heading")
	}
	if strings.Contains(body, "A focused core for your goal") {
		t.Fatal("the careers category page must not show the hub strapline")
	}
}

// TestPathCardStatusKeepsTheOldIconWidth proves the progress status keeps the old status label's 14 px icon with its 4 px
// gap (gap-1), so the status is the same width as the old one (91 px at 375). Without it the meter stays on the first line
// at 375 and the card is 12 px shorter. The icon is decorative and drawn with CSS, so the markup is unchanged.
func TestPathCardStatusKeepsTheOldIconWidth(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	status := cssBlock(t, css, ".path-card-progress [data-path-status]")
	for _, want := range []string{"display: inline-flex;", "align-items: center;", "gap: 0.25rem;"} {
		if !strings.Contains(status, want) {
			t.Fatalf("the path card status must lay out its icon beside its text with %q; rule: %s", want, status)
		}
	}
	icon := cssBlock(t, css, ".path-card-progress [data-path-status]::before")
	for _, want := range []string{"width: 0.875rem;", "height: 0.875rem;", "flex-shrink: 0;", "border-radius: 9999px;"} {
		if !strings.Contains(icon, want) {
			t.Fatalf("the path card status icon must be the old 14 px circle with %q; rule: %s", want, icon)
		}
	}
}

// TestDesktopSidebarTreeIsNotClipped proves the desktop sidebar's section tree is not clipped by its own scroll container, so
// a tree taller than the article extends the document as the old sidebar does (D44, coordinator decision, reversible).
// It also proves the footer is not covered by the tree (D50): the rail has no fixed height that the tree would overflow,
// so the tree is in flow and the footer sits below it. The positions are measured in the browser (bilingual-shell.feature).
func TestDesktopSidebarTreeIsNotClipped(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	nav := cssBlock(t, css, "  [data-sidebar-nav] nav")
	if !strings.Contains(nav, "overflow-y: visible;") {
		t.Fatalf("the desktop sidebar tree must not clip its height, as the old sidebar tree does; rule: %s", nav)
	}
	rail := cssBlock(t, css, "  [data-sidebar-nav]")
	if strings.Contains(rail, " height: calc(100vh") {
		t.Fatalf("the desktop rail must grow with its tree, not keep a fixed viewport height the tree overflows: %s", rail)
	}
}

// TestCatalogCourseTitlesAreThirdLevelHeadings proves each course in the catalog is a third-level heading under its category
// heading, as the old catalog's card title is (182 course headings, 201 headings in all, on the old page). P6-Fix-Rest, catalog.
func TestCatalogCourseTitlesAreThirdLevelHeadings(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathsDeps(), "/en/learn/courses")
	if !strings.Contains(body, `<h3 class="course-card-title"><a href="/en/learn/courses/go-basics">`) {
		t.Fatal("each catalog course title must be an h3 heading that holds the course link, as the old card title is")
	}
	if strings.Contains(body, `<a class="course-card-title"`) {
		t.Fatal("a course title must not be a bare link: the old card title is a heading")
	}
}
