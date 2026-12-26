package web_test

import (
	"regexp"
	"strings"
	"testing"
)

// parityLandmarkPattern matches the opening tag of each landmark element; parityHeadingPattern matches each heading.
var (
	parityLandmarkPattern = regexp.MustCompile(`<(header|nav|main|aside|footer)[\s>][^>]*`)
	parityHeadingPattern  = regexp.MustCompile(`<(h[1-6])[\s>][^>]*`)
)

// exposedLandmarkNames lists the landmark elements a visitor can reach, in document order. The hidden phone drawer
// (aria-label "Mobile navigation") is not exposed, and neither is a heading inside a hidden dialog or drawer.
func exposedLandmarkNames(body string) []string {
	var names []string
	for _, tag := range parityLandmarkPattern.FindAllString(body, -1) {
		if strings.Contains(tag, `aria-label="Mobile navigation"`) {
			continue
		}
		names = append(names, parityLandmarkPattern.FindStringSubmatch(tag)[1])
	}
	return names
}

// exposedHeadingLevels lists the heading levels a visitor can reach, in document order, without the hidden drawer's
// and the hidden search dialog's titles.
func exposedHeadingLevels(body string) []string {
	var levels []string
	for _, tag := range parityHeadingPattern.FindAllString(body, -1) {
		if strings.Contains(tag, "data-nav-title") || strings.Contains(tag, "data-search-title") {
			continue
		}
		levels = append(levels, parityHeadingPattern.FindStringSubmatch(tag)[1])
	}
	return levels
}

// requireSequence fails unless got equals want, naming the page in the failure.
func requireSequence(t *testing.T, page, what string, got, want []string) {
	t.Helper()
	if strings.Join(got, ",") != strings.Join(want, ",") {
		t.Fatalf("%s %s = %v, want %v (the old page's structure)", page, what, got, want)
	}
}

// TestPathsHubLandmarksMatchTheOldPage proves the paths hub has the old hub's seven exposed landmarks: the content
// frame with its sidebar (aside and the sidebar's nav), and no separate navigation in the main column (P6L-04).
func TestPathsHubLandmarksMatchTheOldPage(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathsDeps(), "/en/learn/paths")
	requireSequence(t, "paths hub", "landmarks", exposedLandmarkNames(body),
		[]string{"header", "nav", "main", "aside", "nav", "footer", "nav"})
}

// TestPathCategoryStructureMatchesTheOldPage proves the careers category has the old category's eight landmarks (the
// content frame with its sidebar, and the main column's two navigations) and its outline: one h1, then one h2 per arc
// (the fixture has one arc; the live site has three), then the footer's four h2 columns (P6L-05).
func TestPathCategoryStructureMatchesTheOldPage(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathsDeps(), "/en/learn/paths/careers")
	requireSequence(t, "careers category", "landmarks", exposedLandmarkNames(body),
		[]string{"header", "nav", "main", "aside", "nav", "nav", "footer", "nav"})
	requireSequence(t, "careers category", "headings", exposedHeadingLevels(body),
		[]string{"h1", "h2", "h2", "h2", "h2", "h2"})
}
