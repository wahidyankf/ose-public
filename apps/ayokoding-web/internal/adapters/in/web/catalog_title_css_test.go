package web_test

import (
	"testing"
)

// TestCatalogCourseTitleSetsInTheOldTypography proves the catalog card title sets in the old CardTitle's typography: text
// at the inherited 16 px size, semibold, leading-none, and tracking-tight (letter-spacing -0.025em). Without the tight
// tracking the title is wider and wraps earlier than the old one (P8T-23, DWT-012). Behaviour: AYB-114.
func TestCatalogCourseTitleSetsInTheOldTypography(t *testing.T) {
	t.Parallel()
	declarations := declarationsFor(siteStylesheet(t), ".course-card-title")
	if declarations == "" {
		t.Fatal("the catalog course card title has no rule of its own")
	}
	for _, want := range []string{"font-size: 1rem", "font-weight: 600", "line-height: 1", "letter-spacing: -0.025em"} {
		if !hasDeclaration(declarations, want) {
			t.Fatalf("the catalog course card title misses %q (rule %q); the old CardTitle sets it", want, declarations)
		}
	}
}
