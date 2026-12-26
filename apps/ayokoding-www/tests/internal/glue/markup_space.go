package glue

import "strings"

// collapseSpace folds every run of whitespace to one space. Prettier wraps a long tag's attributes across lines, and the
// whitespace between attributes is not part of the markup contract, so the tag matches compare the collapsed body.
func collapseSpace(s string) string {
	return strings.Join(strings.Fields(s), " ")
}
