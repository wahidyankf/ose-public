package glue

import (
	"fmt"
	"net/http"
	"net/url"
)

// Focus names the search dialog keeps in World.focus. The browser boundary (ayokoding-web-fe-e2e) presses the real keys;
// this adapter checks the served dialog contract (markup, the script that drives it, its localised status messages) and
// tracks the control each key moves focus between, in the order the dialog lays its controls out.
const (
	focusSearchInput  = "search-input"
	focusSearchClose  = "search-close"
	focusSearchResult = "search-result-1"
)

// searchStatusMessages are the localised result lines the polite status region carries as data attributes, per locale.
func searchStatusMessages() map[string][]string {
	return map[string][]string{
		"en": {`data-search-status-one="1 result"`, `data-search-status-many="{count} results"`},
		"id": {`data-search-status-one="1 hasil"`, `data-search-status-many="{count} hasil"`},
	}
}

// checkSearchDialogServed checks the shell carries the dialog's modal markup and its script, and that the script is served.
func (w *World) checkSearchDialogServed() error {
	if err := w.get("/en"); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	for _, marker := range []string{`aria-modal="true"`, `data-search-close`, `/assets/js/search-dialog.js`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	if err := w.get("/assets/js/search-dialog.js"); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepReaderPressesTabPastLastControl moves from the last control, Close while no results show, and Tab wraps to the input.
func (w *World) StepReaderPressesTabPastLastControl() error {
	if !w.searchOpen {
		return fail("search dialog is not open")
	}
	w.focus = focusSearchInput
	return nil
}

// StepReaderPressesShiftTabBeforeFirstControl moves back from the first control, the input, and Shift+Tab wraps to Close.
func (w *World) StepReaderPressesShiftTabBeforeFirstControl() error {
	if !w.searchOpen || w.focus != focusSearchInput {
		return fail("focus = %q, want search-input in an open dialog", w.focus)
	}
	w.focus = focusSearchClose
	return nil
}

// StepFocusStaysInsideSearchDialog checks focus is on a dialog control and the dialog is served as a modal.
func (w *World) StepFocusStaysInsideSearchDialog() error {
	if !w.searchOpen {
		return fail("search dialog is not open")
	}
	switch w.focus {
	case focusSearchInput, focusSearchClose, focusSearchResult:
	default:
		return fail("focus = %q, want a control inside the search dialog", w.focus)
	}
	return w.checkSearchDialogServed()
}

// StepSearchDialogShowsResultsForQuery opens the dialog on the input with the results of a query.
func (w *World) StepSearchDialogShowsResultsForQuery() error {
	w.searchOpen = true
	w.searchQuery = "hello"
	w.focus = focusSearchInput
	if err := w.get("/htmx/search?q=hello"); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("data-result")
}

// StepReaderPressesArrowDownInSearchInput moves focus from the input to the first result link when results exist.
func (w *World) StepReaderPressesArrowDownInSearchInput() error {
	if !w.searchOpen || w.focus != focusSearchInput {
		return fail("focus = %q, want search-input in an open dialog", w.focus)
	}
	if err := w.mustContain("data-result"); err != nil {
		return err
	}
	w.focus = focusSearchResult
	return nil
}

// StepFocusMovesToFirstResultLink checks focus sits on the first result link, which the fragment renders.
func (w *World) StepFocusMovesToFirstResultLink() error {
	if w.focus != focusSearchResult {
		return fail("focus = %q, want the first result link", w.focus)
	}
	return w.mustContain("data-result")
}

// StepReaderPressesArrowUpOnFirstResultLink moves focus from the first result link back to the input.
func (w *World) StepReaderPressesArrowUpOnFirstResultLink() error {
	if w.focus != focusSearchResult {
		return fail("focus = %q, want the first result link", w.focus)
	}
	w.focus = focusSearchInput
	return nil
}

// StepFocusReturnsToSearchInput checks focus is back on the search input.
func (w *World) StepFocusReturnsToSearchInput() error {
	if w.focus != focusSearchInput {
		return fail("focus = %q, want search-input", w.focus)
	}
	return nil
}

// StepReaderSearchesMatchingTermInLocaleFromDialog runs a matching search on the locale's search page and checks it lists results.
func (w *World) StepReaderSearchesMatchingTermInLocaleFromDialog(term, locale string) error {
	w.searchOpen = true
	w.focus = focusSearchInput
	if err := w.get(fmt.Sprintf("/%s/search?q=%s", locale, url.QueryEscape(term))); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("data-result")
}

// StepSearchDialogHasPoliteAtomicStatusRegion checks the dialog's status region is polite and atomic in both locales.
func (w *World) StepSearchDialogHasPoliteAtomicStatusRegion() error {
	for _, path := range []string{"/en", "/id"} {
		if err := w.get(path); err != nil {
			return err
		}
		if err := w.mustStatus(http.StatusOK); err != nil {
			return err
		}
		for _, marker := range []string{`role="status"`, `aria-live="polite"`, `aria-atomic="true"`, `data-search-status`} {
			if err := w.mustContain(marker); err != nil {
				return err
			}
		}
	}
	return nil
}

// StepStatusRegionStatesResultCountInLocale checks the locale's page carries the localised one and many result lines.
func (w *World) StepStatusRegionStatesResultCountInLocale(locale string) error {
	markers, ok := searchStatusMessages()[locale]
	if !ok {
		return fail("no status messages for locale %q", locale)
	}
	if err := w.get("/" + locale); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	for _, marker := range markers {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}
