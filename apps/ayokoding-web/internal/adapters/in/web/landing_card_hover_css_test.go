package web_test

import (
	"testing"
)

// TestLandingPathCardsTakeTheAccentFillAndMediumShadowOnHover proves a landing path card takes the accent fill and the
// medium shadow on hover, as the old path card does (its hover:bg-accent and hover:shadow-md). The old card measured a
// card-white fill that turns the accent wash on hover, with the shadow-md box shadow (P8T-23, DWT-010). Behaviour: AYB-112.
func TestLandingPathCardsTakeTheAccentFillAndMediumShadowOnHover(t *testing.T) {
	t.Parallel()
	hover := declarationsFor(siteStylesheet(t), ".landing-path-grid .card:hover")
	if !hasDeclaration(hover, "background: var(--ayk-accent)") {
		t.Fatalf("a landing path card does not take the accent fill on hover (rule %q)", hover)
	}
	if !hasDeclaration(hover, "box-shadow: 0 4px 8px -2px oklch(20% 0.02 75 / 0.08)") {
		t.Fatalf("a landing path card does not take the medium shadow on hover, as the old card does (rule %q)", hover)
	}
}

// TestEntryCardsTakeTheAccentFillOnHoverWithoutAShadow proves an Explore card takes the accent fill on hover and no shadow
// change, as the old section card does (it carries only hover:bg-accent). Behaviour: AYB-112.
func TestEntryCardsTakeTheAccentFillOnHoverWithoutAShadow(t *testing.T) {
	t.Parallel()
	hover := declarationsFor(siteStylesheet(t), ".entry-cards .card:hover")
	if !hasDeclaration(hover, "background: var(--ayk-accent)") {
		t.Fatalf("an Explore card does not take the accent fill on hover (rule %q)", hover)
	}
	if hasDeclaration(hover, "box-shadow") {
		t.Fatalf("an Explore card adds a shadow on hover, which the old section card does not (rule %q)", hover)
	}
}
