package web_test

import (
	"testing"
)

// TestEntryCardsTopAlignTheirContent proves the landing's Explore cards (and the browse cards that share their rule) stack
// the title and description from the top of the card, as the old section card's CardHeader does. A grid that stretches its
// auto rows gives the free space to the title row, so a one-line description sits about 9 px lower than a two-line one
// (P8T-23, DWT-011). Behaviour: AYB-113.
func TestEntryCardsTopAlignTheirContent(t *testing.T) {
	t.Parallel()
	declarations := declarationsFor(siteStylesheet(t), ".entry-cards .card")
	if !hasDeclaration(declarations, "align-content: start") {
		t.Fatalf("the Explore cards stretch their rows, which moves a one-line description down (rule %q)", declarations)
	}
}
