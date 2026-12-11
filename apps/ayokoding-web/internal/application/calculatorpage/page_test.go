package calculatorpage_test

import (
	"net/url"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/calculatorpage"
)

// TestBuildPageHasTheThreeTabsWithTheCostTabActive checks the tab navigation
// with the default state: three tabs, cost active, each with its label and description.
func TestBuildPageHasTheThreeTabsWithTheCostTabActive(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	page := calculatorpage.BuildPage(dataset, matrix, url.Values{}, "en")
	if len(page.Tabs) != 3 {
		t.Fatalf("tabs = %d, want 3", len(page.Tabs))
	}
	if page.Tabs[0].Value != "cost" || !page.Tabs[0].Active || page.Tabs[1].Active {
		t.Fatalf("the cost tab must be the only active tab: %+v", page.Tabs)
	}
	for _, tab := range page.Tabs {
		if tab.Label == "" || tab.Desc == "" {
			t.Fatalf("tab misses its copy: %+v", tab)
		}
	}
}

// TestBuildPageActivatesTheRequestedTab checks that the tab query selects its tab.
func TestBuildPageActivatesTheRequestedTab(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	query := url.Values{"tab": {"savings"}}
	page := calculatorpage.BuildPage(dataset, matrix, query, "id")
	active := ""
	for _, tab := range page.Tabs {
		if tab.Active {
			active = tab.Value
		}
	}
	if active != "savings" {
		t.Fatalf("active tab = %q, want savings", active)
	}
	if page.Title != "Kalkulator Biaya Hidup" || page.TabsLabel != "Tab kalkulator" {
		t.Fatalf("the Indonesian page copy is wrong: %q, %q", page.Title, page.TabsLabel)
	}
}

// TestBuildPageCarriesTheLastUpdatedLineAndTheDisclaimers checks the snapshot
// line and the nine disclaimers, in both locales.
func TestBuildPageCarriesTheLastUpdatedLineAndTheDisclaimers(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	for _, locale := range []string{"en", "id"} {
		page := calculatorpage.BuildPage(dataset, matrix, url.Values{}, locale)
		if page.Fragment.UpdatedDate == "" || page.Fragment.UpdatedLabel == "" || page.Fragment.UpdatedEstimates == "" {
			t.Fatalf("%s: the last-updated line is incomplete", locale)
		}
		if len(page.Disclaimers) != 9 {
			t.Fatalf("%s: disclaimers = %d, want 9", locale, len(page.Disclaimers))
		}
		if !strings.HasSuffix(page.DisclaimerSummary, "— disclaimer") {
			t.Fatalf("%s: summary %q", locale, page.DisclaimerSummary)
		}
	}
}

// TestFormatSnapshotInEachLocale checks the long snapshot date in English and
// Indonesian, and that an unparseable date comes back unchanged.
func TestFormatSnapshotInEachLocale(t *testing.T) {
	t.Parallel()
	if got := calculatorpage.FormatSnapshot("2026-06-01", "en"); got != "June 1, 2026" {
		t.Fatalf("English snapshot %q", got)
	}
	if got := calculatorpage.FormatSnapshot("2026-06-01", "id"); got != "1 Juni 2026" {
		t.Fatalf("Indonesian snapshot %q", got)
	}
	if got := calculatorpage.FormatSnapshot("bad", "en"); got != "bad" {
		t.Fatalf("invalid snapshot must come back unchanged, got %q", got)
	}
}

// TestBuildPageTabLinksCarryTheSharedInputs checks that each tab link is the canonical page URL of the full shared state,
// in codec order with defaults omitted (AYB-080, P8T-04). Leaving the cost tab clears the city, as the old tab change
// does; the cost tab keeps it.
func TestBuildPageTabLinksCarryTheSharedInputs(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	query := url.Values{}
	for key, value := range map[string]string{
		"region": "europe", "country": "de", "city": "berlin", "adults": "2",
		"schoolkids": "1", "schooltype": "private", "area": "rural",
	} {
		query.Set(key, value)
	}
	page := calculatorpage.BuildPage(dataset, matrix, query, "en")
	want := map[string]string{
		"cost":     "/en/tools/cost-of-living-calculator?region=europe&country=de&city=berlin&adults=2&schoolkids=1&schooltype=private&area=rural",
		"savings":  "/en/tools/cost-of-living-calculator?tab=savings&region=europe&country=de&adults=2&schoolkids=1&schooltype=private&area=rural",
		"min-role": "/en/tools/cost-of-living-calculator?tab=min-role&region=europe&country=de&adults=2&schoolkids=1&schooltype=private&area=rural",
	}
	for _, tab := range page.Tabs {
		if tab.Href != want[tab.Value] {
			t.Fatalf("tab %s href = %q, want %q", tab.Value, tab.Href, want[tab.Value])
		}
	}
}
