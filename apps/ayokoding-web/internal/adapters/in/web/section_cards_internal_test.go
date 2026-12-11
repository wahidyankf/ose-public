package web

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

func TestSectionBodyThatLinksEveryChildHidesTheGeneratedCards(t *testing.T) {
	t.Parallel()
	children := []content.Node{
		{Locale: "en", Path: "learn/courses/c/learning/a"},
		{Locale: "en", Path: "learn/courses/c/learning/b"},
	}
	linkedBody := `<ul><li><a href="/en/learn/courses/c/learning/a">A</a></li><li><a href="/en/learn/courses/c/learning/b">B</a></li></ul>`
	if !bodyLinksEveryChild("en", children, linkedBody) {
		t.Fatal("a body that links every child must hide the generated cards")
	}
	partialBody := `<ul><li><a href="/en/learn/courses/c/learning/a">A</a></li></ul>`
	if bodyLinksEveryChild("en", children, partialBody) {
		t.Fatal("a body that misses a child must keep the generated cards")
	}
	if !bodyLinksEveryChild("en", nil, partialBody) {
		t.Fatal("a section without children has no cards to show")
	}
}
