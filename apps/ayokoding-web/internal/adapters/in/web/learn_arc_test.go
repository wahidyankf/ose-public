package web_test

import (
	"testing"
)

// TestArcLandingListsItsRolesAsCardsAndAPreviewForASingleRole proves the arc landing titles the page from the arc's
// content, names its role list as the old landing does, lists each role as a card, previews the first phase of an
// arc that has one role, and keeps the learning sidebar beside the page as the old landing does.
func TestArcLandingListsItsRolesAsCardsAndAPreviewForASingleRole(t *testing.T) {
	t.Parallel()
	body := getPage(t, pathsDeps(), "/en/learn/paths/careers/fundamentally-strong")
	requireAll(t, "arc landing", body, []string{
		"<h1>Fundamentally Strong</h1>",
		`aria-label="fundamentally-strong paths"`,
		`href="/en/learn/paths/careers/fundamentally-strong/software-engineer"`,
		"Software Engineer",
		"Foundations",
		"Go Basics",
		`data-sidebar-nav`,
		`aria-label="Sidebar navigation"`,
	})
}
