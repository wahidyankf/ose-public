package glue

import (
	"fmt"
	"net/http"
	"strings"
)

// noMatchTerm is a term that no page of the corpus or the fixtures contains.
const noMatchTerm = "zqxvnomatchterm"

// StepSearchWhenNoMatchInLocale searches the locale's search page for a term no page holds.
func (w *World) StepSearchWhenNoMatchInLocale(locale string) error {
	w.searchQuery = noMatchTerm
	return w.get(fmt.Sprintf("/%s/search?q=%s", locale, noMatchTerm))
}

// StepSearchThenSaysNoResults checks the reply answers 200 with the empty-result line in the locale's language.
func (w *World) StepSearchThenSaysNoResults(message string) error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain(`data-search-empty`); err != nil {
		return err
	}
	return w.mustContain(">" + message + "</p>")
}

// StepReaderOpensSearchPageWithNoQuery opens the locale's search page with no query (AYB-122, UWT-12).
func (w *World) StepReaderOpensSearchPageWithNoQuery(locale string) error {
	return w.get("/" + locale + "/search")
}

// StepSearchPagePromptsWith checks the reply answers 200 with the query prompt, and never the failed-search state:
// an empty search is not a failed search (AYB-122, UWT-12). The prompt sentence may wrap across source lines, so the
// message is matched with collapsed whitespace.
func (w *World) StepSearchPagePromptsWith(message string) error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain(`data-search-prompt`); err != nil {
		return err
	}
	if !strings.Contains(strings.Join(strings.Fields(w.body), " "), message) {
		return fail("the search prompt misses %q", message)
	}
	return w.mustNotContain(`data-search-empty`)
}
