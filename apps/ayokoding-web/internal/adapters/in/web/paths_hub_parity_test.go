package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestPathsHubCategoryHeadingIsTheOldEyebrow proves the hub's category heading takes the old CategorySection style: a
// 14px semibold uppercase muted label with tracking, not a 1.5rem page heading. Category pages use the flat branch, so
// this rule is hub-only.
func TestPathsHubCategoryHeadingIsTheOldEyebrow(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	block := cssBlock(t, css, "section.paths-category > h2")
	for _, want := range []string{
		"font-size: 0.875rem;", "font-weight: 600;", "letter-spacing: 0.025em;", "text-transform: uppercase;",
		"color: var(--ayk-muted-fg);", "margin: 0;",
	} {
		if !strings.Contains(block, want) {
			t.Fatalf("hub category heading must take the old eyebrow style with %q; rule: %s", want, block)
		}
	}
}

// TestPathsHubStraplineIsScreenReaderOnly proves the hub's category strapline is visually hidden, as the old hub's
// strapline is (sr-only). The category page keeps its visible paragraph.
func TestPathsHubStraplineIsScreenReaderOnly(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	body := request(t, handler, http.MethodGet, "/en/learn/paths").Body.String()

	if !strings.Contains(body, `<p class="paths-strapline ayk-sr-only">`) {
		t.Fatalf("hub category straplines must be screen-reader only, as the old hub's are")
	}
}

// TestPathsHubArcLabelAndGridsAreTheOldLayout proves the arc label and the arc card list take the old ArcGroup layout:
// text-xs medium label with mt-6, and a mt-2 card list. The three columns from lg are tested separately
// (TestPathsHubArcGridIsThreeColumnsFromLg); the earlier two-column decision was measured with the category margin.
func TestPathsHubArcLabelAndGridsAreTheOldLayout(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	label := cssBlock(t, css, ".paths-category .arc-group > h3")
	for _, want := range []string{"font-size: 0.75rem;", "font-weight: 500;", "margin: 1.5rem 0 0;"} {
		if !strings.Contains(label, want) {
			t.Fatalf("arc label must take the old text-xs mt-6 layout with %q; rule: %s", want, label)
		}
	}

	grid := cssBlock(t, css, ".paths-category .card-grid")
	if !strings.Contains(grid, "margin-top: 0.5rem;") {
		t.Fatalf("arc card list must take the old mt-2; rule: %s", grid)
	}
}

// TestPathsHubCategoryStartsUnderTheIntro proves the hub's category sections take no extra top margin: the old hub's
// first category heading sits directly under the intro paragraph (box dump: intro ends at 128 px, heading at 128 px), and
// the categories follow each other without a gap. A 2.5rem top margin added 40 px at 375 and 1280 alike.
func TestPathsHubCategoryStartsUnderTheIntro(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	block := cssBlock(t, css, ".paths-category")
	if strings.Contains(block, "margin-top: 2.5rem;") || !strings.Contains(block, "margin-top: 0;") {
		t.Fatalf("hub category must take no top margin, as the old hub's sections; rule: %s", block)
	}
}

// TestPathsHubArcGridIsThreeColumnsFromLg proves the hub's arc card list takes the old CategorySection's three columns
// from lg (64rem). The old 1280 page lays out three cards per row (311 px each, 338 px tall rows); a two-column list
// made the new 1280 hub 7 percent shorter. The earlier three-column attempt was measured with the 2.5rem category margin
// still present, so it is re-measured here without it (D42 hub attempt 2).
func TestPathsHubArcGridIsThreeColumnsFromLg(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	lg := cssBlock(t, css, "@media (min-width: 64rem) {\n  section.paths-category .arc-group .card-grid")
	if !strings.Contains(lg, "repeat(3, minmax(0, 1fr))") {
		t.Fatalf("hub arc card list must take three columns from lg, as the old hub does; rule: %s", lg)
	}
}

// TestPathsHubSkillsListKeepsItsTwoColumns proves the hub's skills list, which sits directly in its section (not in an arc
// group), keeps the old two columns at md and up. The old skills list is `md:grid-cols-2`; only the careers arcs take three
// columns from lg. P6-Fix-Rest, paths hub 1280 (the three-column skills list was 56 px taller than the old one).
func TestPathsHubSkillsListKeepsItsTwoColumns(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	if strings.Contains(css, "section.paths-category .card-grid {\n    grid-template-columns: repeat(3") ||
		strings.Contains(css, "section.paths-category .card-grid {\n  grid-template-columns: repeat(3") {
		t.Fatal("the hub's section-level card list must not take three columns; only the careers arc groups do")
	}
}

// TestPathsHubEndsWithItsBrowseLinkAndNoLearningNavigation proves the hub has no learning navigation block below its
// categories, as the old hub has none; its browse link is the last element (P6-Fix-Rest, paths hub).
func TestPathsHubEndsWithItsBrowseLinkAndNoLearningNavigation(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathsDeps(), "/en/learn/paths")
	if strings.Contains(body, "data-learning-nav") {
		t.Fatal("the paths hub must not render a learning navigation block below its categories")
	}
	if !strings.Contains(body, `class="paths-browse"`) {
		t.Fatal("the paths hub must keep its browse link at the end")
	}
}

// TestPathsHubBrowseLinkAndSkillsListKeepTheOldSpacing proves the browse link is mt-6 with a 20 px line, and the skills
// list sits mt-4 under its eyebrow, as the old hub does (P6-Fix-Rest, paths hub).
func TestPathsHubBrowseLinkAndSkillsListKeepTheOldSpacing(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	browse := cssBlock(t, css, ".paths-browse")
	for _, want := range []string{"margin-top: 1.5rem;", "line-height: 1.25rem;"} {
		if !strings.Contains(browse, want) {
			t.Fatalf("the paths hub browse link must be mt-6 with a text-sm line, %q missing; rule: %s", want, browse)
		}
	}
	skills := cssBlock(t, css, "section.paths-category > .card-grid")
	if !strings.Contains(skills, "margin-top: 1rem;") {
		t.Fatalf("the hub's skills list must sit mt-4 under its eyebrow; rule: %s", skills)
	}
}
