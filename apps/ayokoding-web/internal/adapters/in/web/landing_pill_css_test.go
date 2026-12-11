package web_test

import (
	"testing"
)

// TestLandingPathPillKeepsTheCardSideRhythm proves the landing path cards' course-count pill keeps the card's side
// rhythm on both sides (AYB-120, UWT-04): the title and description above it are inset 1.5 rem left and right, and a
// pill whose wash touches the card's right edge on a narrow phone reads as overflowing its card.
func TestLandingPathPillKeepsTheCardSideRhythm(t *testing.T) {
	t.Parallel()
	declarations := declarationsFor(siteStylesheet(t), ".landing-path-grid .card-badge")
	if declarations == "" {
		t.Fatal("the landing path pill has no rule of its own")
	}
	for _, want := range []string{"margin: 0 1.5rem 0.375rem", "justify-self: stretch"} {
		if !hasDeclaration(declarations, want) {
			t.Fatalf("the landing path pill misses %q (rule %q)", want, declarations)
		}
	}
}
