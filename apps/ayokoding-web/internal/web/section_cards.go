package web

import (
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// sectionCards returns the generated child cards of a section. The earlier TypeScript site lists a section's children only through
// its authored body, so the cards appear only when that body does not already link every visible child.
func sectionCards(locale string, children []content.Node, bodyHTML string) []entryCard {
	if bodyLinksEveryChild(locale, children, bodyHTML) {
		return nil
	}
	return childCards(locale, children)
}

// bodyLinksEveryChild reports whether a section's rendered body links each of its visible children.
func bodyLinksEveryChild(locale string, children []content.Node, bodyHTML string) bool {
	for _, child := range children {
		if !strings.Contains(bodyHTML, `href="/`+locale+`/`+child.Path+`"`) {
			return false
		}
	}
	return true
}
