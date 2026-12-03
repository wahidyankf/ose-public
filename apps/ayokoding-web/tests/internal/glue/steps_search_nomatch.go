package glue

import (
	"fmt"
	"net/http"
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
