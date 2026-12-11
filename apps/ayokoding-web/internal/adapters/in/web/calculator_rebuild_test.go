package web_test

import (
	"regexp"
	"strings"
	"testing"
)

// backLinkPattern captures the href of the city detail back link.
var backLinkPattern = regexp.MustCompile(`<a href="([^"]*)" data-back-link="true">`)

// backLinkOf returns the back link href of a city detail page.
func backLinkOf(t *testing.T, body string) string {
	t.Helper()
	match := backLinkPattern.FindStringSubmatch(body)
	if match == nil {
		t.Fatal("the city detail page has no back link")
	}
	return match[1]
}

// TestCityOnlyBackLinkReturnsToCostTabWithoutDerivedScope proves a city-only entry returns to the cost tab without the
// country and region the city implies (old www cost-of-living-calculator, city detail back link).
func TestCityOnlyBackLinkReturnsToCostTabWithoutDerivedScope(t *testing.T) {
	t.Parallel()
	href := backLinkOf(t, getPage(t, rebuildDeps(), "/en/tools/cost-of-living-calculator?city=london"))
	// The cost tab is the calculator's default, so the bare calculator address is the cost tab with no scope.
	if href != "/en/tools/cost-of-living-calculator" {
		t.Fatalf("city-only back link = %q, want the bare cost tab /en/tools/cost-of-living-calculator", href)
	}
	for _, derived := range []string{"city=", "country=", "region="} {
		if strings.Contains(href, derived) {
			t.Fatalf("city-only back link = %q carries %q, which the entry did not name", href, derived)
		}
	}
}

// TestExplicitScopeBackLinkKeepsTheChosenScope proves an entry that names its region and country keeps both on the back
// link, without the city.
func TestExplicitScopeBackLinkKeepsTheChosenScope(t *testing.T) {
	t.Parallel()
	href := backLinkOf(t, getPage(t, rebuildDeps(), "/en/tools/cost-of-living-calculator?region=asean&country=sg&city=singapore"))
	requireAll(t, "explicit-scope back link", href, []string{"region=asean", "country=sg"})
	if strings.Contains(href, "city") {
		t.Fatalf("explicit-scope back link = %q still names the city", href)
	}
}

// TestCalculatorRootCarriesItsCanonicalQuery proves the calculator page carries the query its decoded state encodes, so
// the browser can rewrite an invalid deep-link address to it on load (old www URL-001, URL-002, URL-012).
func TestCalculatorRootCarriesItsCanonicalQuery(t *testing.T) {
	t.Parallel()
	for _, query := range []string{"adults=4", "country=Indonesia", "city=atlantis"} {
		body := getPage(t, rebuildDeps(), "/en/tools/cost-of-living-calculator?"+query)
		if !strings.Contains(body, `data-canonical-query=""`) {
			t.Fatalf("%s: the calculator root does not carry the default (empty) canonical query", query)
		}
	}
	valid := getPage(t, rebuildDeps(), "/en/tools/cost-of-living-calculator?adults=2")
	if !strings.Contains(valid, `data-canonical-query="adults=2"`) {
		t.Fatal("a valid adults value must stay in the canonical query")
	}
}

// TestEmptySavingsStateMarksGrossInputForFocus proves the empty savings state marks the gross salary input to take focus,
// and a salary that is entered does not (old www cost-of-living-calculator, savings empty state).
func TestEmptySavingsStateMarksGrossInputForFocus(t *testing.T) {
	t.Parallel()
	empty := getPage(t, rebuildDeps(), "/en/tools/cost-of-living-calculator?tab=savings")
	requireAll(t, "empty savings", empty, []string{"data-savings-empty-state", `data-focus-when-empty="true"`})
	filled := getPage(t, rebuildDeps(), "/en/tools/cost-of-living-calculator?tab=savings&gross=5000")
	requireAll(t, "filled savings", filled, []string{`data-focus-when-empty="false"`})
	if strings.Contains(filled, `data-focus-when-empty="true"`) {
		t.Fatal("a salary that is entered must not mark the gross input for focus")
	}
}
