package web_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestBenchTableWrapsItsNameHarnessAndScoreCellsLikeTheOldTable proves the AI benchmark table
// lets the model, note, and harness cells wrap as the old table does. The table's shared cell rule
// is nowrap, which stretched the harness column to one 612 px line at 375 and made the table 2132 px
// wide. The old table sets the model cell to min-w-36 (144 px) and the harness cell to min-w-40 text-xs
// (160 px), and stacks each score over its operator. The measured table was 10639 px tall in the old page
// against 8270 px in the new one.
func TestBenchTableWrapsItsNameHarnessAndScoreCellsLikeTheOldTable(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	model := cssBlock(t, css, ".bench-table-section th.bench-model")
	if !strings.Contains(model, "white-space: normal;") || !strings.Contains(model, "min-width: 9rem;") {
		t.Fatalf("model cell must wrap from a 9 rem minimum like the old min-w-36; rule: %s", model)
	}
	harness := cssBlock(t, css, ".bench-table-section td.bench-harnesses")
	if !strings.Contains(harness, "white-space: normal;") || !strings.Contains(harness, "min-width: 10rem;") ||
		!strings.Contains(harness, "font-size: 0.75rem;") {
		t.Fatalf("harness cell must wrap from a 10 rem minimum at text-xs like the old min-w-40 text-xs; rule: %s", harness)
	}
	score := cssBlock(t, css, ".bench-table-section .bench-score-link")
	if !strings.Contains(score, "flex-direction: column;") || !strings.Contains(score, "align-items: flex-end;") {
		t.Fatalf("score cell must stack the figure over its operator like the old cell; rule: %s", score)
	}
	note := cssBlock(t, css, ".bench-note")
	if !strings.Contains(note, "max-width: 12rem;") {
		t.Fatalf("model note must wrap at the old 12 rem mobile measure; rule: %s", note)
	}

	page := request(t, handler, http.MethodGet, "/en/tools/ai-benchmark").Body.String()
	for _, class := range []string{`class="bench-model"`, `class="bench-harnesses"`, `class="bench-score-link"`} {
		if !strings.Contains(page, class) {
			t.Fatalf("benchmark table must carry %s on its cells", class)
		}
	}
}

// TestBenchTableCellsAreBorderBoxLikeTheOldTable proves the table's cells size their minimum widths as the old table does.
// The old cells are Tailwind border-box, so min-w-36 (9 rem) and min-w-40 (10 rem) are the whole cell width. The new cells
// were content-box, which widened the model cell to 168 px and the harness cell to 184 px at 375 (old 144 and 160), and
// that changed the rows' wrapping and the table height (P6-Fix-Rest, AI benchmark, run 57).
func TestBenchTableCellsAreBorderBoxLikeTheOldTable(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	cells := cssBlock(t, css, ".bench-table-section th,\n.bench-table-section td")
	if !strings.Contains(cells, "box-sizing: border-box;") {
		t.Fatalf("benchmark table cells must be border-box like the old Tailwind cells; rule: %s", cells)
	}
}

// TestBenchTableMutedTextIsTextXsLikeTheOldTable proves the muted lines inside the table (the note under each model name
// and the operator under each score) use the old table's text-xs size and 1 rem line. The muted class has no size of its
// own, so inside the table it inherited 14 px at a 21 px line: the model's muted line took 42 px where the old took 16 px,
// and each score's operator line took 21 px where the old took 16 px (P6-Fix-Rest, AI benchmark, run 59).
func TestBenchTableMutedTextIsTextXsLikeTheOldTable(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	muted := cssBlock(t, css, ".bench-table-section .bench-muted")
	if !strings.Contains(muted, "font-size: 0.75rem;") || !strings.Contains(muted, "line-height: 1rem;") {
		t.Fatalf("muted text in the benchmark table must be text-xs at a 1 rem line; rule: %s", muted)
	}
}

// TestBenchSpacingAndSizesMatchTheOldPage pins the spacing and text sizes that set the benchmark page height (P6-Fix-Rest,
// AI benchmark, run 61). The old page is space-y-6 between its blocks (24 px), space-y-2 in the table block, space-y-4 between
// tiers, and its tier rows use text-xs prices, a text-sm count and mt-1 / mt-0.5 steps. The new page had no gaps between its
// blocks, used 12 px between tiers and 12 px inside the table block, and the tier paragraph rule overrode the price size. The
// disclosure summaries were content-box, so each was 16 px taller. Each entry below is one declaration the old page sets.
func TestBenchSpacingAndSizesMatchTheOldPage(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	checks := []struct{ selector, declaration string }{
		{"[data-tool-results] > * + *", "margin-top: 1.5rem;"},
		{".bench-finder", "margin-bottom: 1.5rem;"},
		{".bench-tiers", "gap: 1rem;"},
		{".bench-table-section", "gap: 0.5rem;"},
		{".bench-tier", "gap: 0;"},
		{".bench-tier h3 + p", "margin-top: 0.25rem;"},
		{".bench-tier p + p", "margin-top: 0.125rem;"},
		{".bench-tier .bench-tier-rows", "margin-top: 0.5rem;"},
		{".bench-tier-rows li:last-child", "border-bottom: 0;"},
		{".bench-tier p.bench-price", "font-size: 0.75rem;"},
		{".bench-tier p.bench-price", "line-height: 1rem;"},
		{".bench-bar-row .bench-score", "font-size: 0.875rem;"},
		{".bench-bar-row .bench-score", "line-height: 1.25rem;"},
		{".bench-bar-row .bench-score", "font-weight: 600;"},
		{".bench-table-section th.bench-model", "font-weight: 400;"},
		{".bench-disclosure > summary", "box-sizing: border-box;"},
	}
	for _, c := range checks {
		if block := cssBlock(t, css, c.selector); !strings.Contains(block, c.declaration) {
			t.Errorf("%s must set %q to match the old page", c.selector, c.declaration)
		}
	}
}

// TestBenchFinderAndFilterPanelMatchTheOldPanels pins the finder card and the filter panel to the old panels (P6-Fix-Rest,
// AI benchmark, run 61). The old finder is a bordered p-4 card whose title and text stack with 4 px (space-y-1) above a
// 12 px grid gap; the old reset is an h-11 button with no border; the old grid gap is 12 px in both directions.
func TestBenchFinderAndFilterPanelMatchTheOldPanels(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	checks := []struct{ selector, declaration string }{
		{".bench-finder", "border: 1px solid var(--ayk-border);"},
		{".bench-finder", "padding: 1rem;"},
		{".bench-finder-intro", "gap: 0.25rem;"},
		{".bench-controls", "gap: 0.75rem;"},
		{".bench-filters .bench-reset", "box-sizing: border-box;"},
		{".bench-subtitle", "font-size: 1rem;"},
		{".bench-subtitle", "line-height: 1.5rem;"},
		{".bench-jump", "display: inline-flex;"},
		{".bench-jump", "min-height: 1.5rem;"},
		{".bench-filters", "margin-bottom: 1.5rem;"},
		{".bench-filters .bench-controls label", "margin: 0;"},
		{".bench-filters .bench-controls label", "gap: 0.25rem;"},
		{".bench-finder .bench-controls label", "margin: 0;"},
		{".bench-finder .bench-controls label", "gap: 0.25rem;"},
		{".bench-controls select", "min-height: 2.75rem;"},
		{".bench-finder .bench-controls", "grid-template-columns: minmax(0, 1fr);"},
		{".bench-finder .bench-controls", "max-width: 42rem;"},
		{".bench-finder .bench-controls select", "width: 100%;"},
		{".bench-finder .bench-controls label", "line-height: 1.25rem;"},
		{".bench-finder .bench-controls:last-child", "margin-bottom: 0.75rem;"},
	}
	for _, c := range checks {
		if block := cssBlock(t, css, c.selector); !strings.Contains(block, c.declaration) {
			t.Errorf("%s must set %q to match the old panel", c.selector, c.declaration)
		}
	}
	// The reset spans both columns only where the panel has two columns (40 rem and up). A base span would create a second
	// implicit column below 40 rem, so the labels would sit side by side.
	if !strings.Contains(css, "@media (min-width: 40rem) {\n  .bench-filters .bench-controls {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n\n  .bench-filters .bench-reset {\n    grid-column: span 2;\n  }\n}") {
		t.Error("the filter reset must span both columns only from 40 rem")
	}
	if block := cssBlock(t, css, ".bench-filters .bench-reset"); strings.Contains(block, "grid-column: span 2;") {
		t.Error("the filter reset must not span columns below 40 rem")
	}
}

// TestBenchDisclosuresAndPageGapsMatchTheOldPage pins the disclosure headings and the page's block gaps to the old page
// (P6-Fix-Rest, AI benchmark, run 70). The old "not enough data" and "no consensus" headings are text-base; the methodology
// heading is text-xl; the old page is space-y-6 between its blocks; and the codec note is not part of the visible page.
func TestBenchDisclosuresAndPageGapsMatchTheOldPage(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()

	checks := []struct{ selector, declaration string }{
		{".bench-disclosure > summary h2", "font-size: 1.25rem;"},
		{".bench-disclosure > summary h2", "line-height: 1.75rem;"},
		{".bench-disclosure > summary h2", "font-weight: 600;"},
		{".bench-disclosure > summary h2", "margin: 0;"},
		{"[data-tool-results] .bench-disclosure > summary h2", "font-size: 1rem;"},
		{"[data-tool-results] .bench-disclosure > summary h2", "line-height: 1.5rem;"},
		{".bench-page > .bench-disclosure,\n.bench-page > .bench-sources", "margin-top: 1.5rem;"},
	}
	for _, c := range checks {
		if block := cssBlock(t, css, c.selector); !strings.Contains(block, c.declaration) {
			t.Errorf("%s must set %q to match the old page", c.selector, c.declaration)
		}
	}

	page := request(t, handler, http.MethodGet, "/en/tools/ai-benchmark").Body.String()
	if !strings.Contains(page, "<p data-codec-note hidden>") {
		t.Error("the codec note must stay out of the visible page, as the old page has no such line")
	}
}

// TestBenchPriceSourcesKeepTheOldTapTargetRows pins the price source list to the old list (P6-Fix-Rest, AI benchmark). Each old
// price link is a 24 px tap target with py-1 (28 px with its line), and the list spaces its items by 4 px (space-y-1). The new
// list had 21 px rows with no spacing, which made the sources block 205 px short at 375.
func TestBenchPriceSourcesKeepTheOldTapTargetRows(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	css := request(t, handler, http.MethodGet, "/assets/css/site.css").Body.String()
	page := request(t, handler, http.MethodGet, "/en/tools/ai-benchmark").Body.String()

	if !strings.Contains(page, `<ul class="bench-price-sources">`) {
		t.Fatal("the price sources list must carry the bench-price-sources class")
	}
	list := cssBlock(t, css, ".bench-price-sources")
	if !strings.Contains(list, "gap: 0.25rem;") {
		t.Errorf("the price sources list must space its items by 0.25rem; rule: %s", list)
	}
	link := cssBlock(t, css, ".bench-price-sources a")
	for _, declaration := range []string{"display: inline-flex;", "min-height: 1.5rem;", "padding: 0.25rem 0;", "box-sizing: border-box;"} {
		if !strings.Contains(link, declaration) {
			t.Errorf("a price source link must set %q as the old tap target does; rule: %s", declaration, link)
		}
	}
}
