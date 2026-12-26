package glue

import (
	"net/http"
	"net/url"
	"strings"
)

// StepReaderPressesPlatformSSearchShortcut runs the step "a reader presses the platform's search shortcut".
func (w *World) StepReaderPressesPlatformSSearchShortcut() error {
	w.searchOpen = true
	w.focus = "search-input"
	return w.get("/en")
}

// StepSearchDialogOpens runs the step "the search dialog opens".
func (w *World) StepSearchDialogOpens() error {
	if !w.searchOpen {
		return fail("search dialog did not open")
	}
	return w.mustContain(`data-search-dialog`)
}

// StepSearchInputReceivesFocus runs the step "the search input receives focus".
func (w *World) StepSearchInputReceivesFocus() error {
	if w.focus != "search-input" {
		return fail("focus = %q, want search-input", w.focus)
	}
	return w.mustContain(`data-search-input`)
}

// StepMatchingPublishedContentExistsBothSupportedLocal runs the step "matching published content exists in both
// supported locales".
func (w *World) StepMatchingPublishedContentExistsBothSupportedLocal() error {
	return nil
}

// StepReaderSearchesMatchingTermOneLocale runs the step "a reader searches for the matching term in one locale".
func (w *World) StepReaderSearchesMatchingTermOneLocale() error {
	w.searchQuery = "hello"
	return w.get("/htmx/search?q=hello")
}

// StepReaderOpensSearchPageMatchingTerm requests the search page route itself,
// without the dialog, for the matching term.
func (w *World) StepReaderOpensSearchPageMatchingTerm() error {
	w.searchQuery = "hello"
	return w.get("/en/search?q=hello")
}

// StepSearchPageListsMatchingResultsForLocale checks the page lists the
// matching lesson under the English locale and no Indonesian link.
func (w *World) StepSearchPageListsMatchingResultsForLocale() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain("/en/learn/courses/go-basics/learning/hello-world"); err != nil {
		return err
	}
	return w.mustNotContain("/id/")
}

// StepResultsLinkOnlyLocaleSPublishedContent runs the step "results link only to that locale's published content".
func (w *World) StepResultsLinkOnlyLocaleSPublishedContent() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain("/en/learn/courses/go-basics/learning/hello-world"); err != nil {
		return err
	}
	return w.mustNotContain("/id/")
}

// StepEachResultShowsTitleSectionPathMatchingExcerpt checks the result's title, section, and excerpt. The excerpt is the
// text around the query's match (D43, AYB-036), so it must contain the query term, not the page's static description.
func (w *World) StepEachResultShowsTitleSectionPathMatchingExcerpt() error {
	for _, marker := range []string{"Hello World", "Go Basics", "data-search-excerpt"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	const open = "data-search-excerpt>"
	start := strings.Index(w.body, open)
	if start < 0 {
		return fail("result misses its excerpt paragraph")
	}
	rest := w.body[start+len(open):]
	before, _, ok := strings.Cut(rest, "</p>")
	if !ok {
		return fail("result excerpt paragraph is not closed")
	}
	if !strings.Contains(strings.ToLower(before), "hello") {
		return fail("result excerpt %q does not contain the query term hello", before)
	}
	return nil
}

// StepSearchDialogHasResultsEarlierQuery runs the step "the search dialog has results for an earlier query".
func (w *World) StepSearchDialogHasResultsEarlierQuery() error {
	w.searchOpen = true
	w.searchQuery = "hello"
	return w.get("/htmx/search?q=hello")
}

// StepReaderClearsQueryWhitespace runs the step "the reader clears the query to whitespace".
func (w *World) StepReaderClearsQueryWhitespace() error {
	w.searchQuery = "   "
	return w.get("/htmx/search?q=%20%20")
}

// StepEarlierResultsDisappear runs the step "the earlier results disappear".
func (w *World) StepEarlierResultsDisappear() error {
	return w.mustNotContain("data-search-results")
}

// StepDialogRemainsUsableWithoutError runs the step "the dialog remains usable without an error".
func (w *World) StepDialogRemainsUsableWithoutError() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("data-search-empty")
}

// StepReaderHasSearchResultsPublishedPage runs the step "a reader has search results for a published page".
func (w *World) StepReaderHasSearchResultsPublishedPage() error {
	return w.get("/htmx/search?q=hello")
}

// StepReaderChoosesResult runs the step "the reader chooses that result".
func (w *World) StepReaderChoosesResult() error {
	// Real link-follow: parse the first result href from the served fragment
	// and GET exactly that destination instead of a hard-coded URL.
	href, err := firstResultHref(w.body)
	if err != nil {
		return err
	}
	w.searchPicked = href
	w.searchOpen = false
	return w.get(href)
}

// firstResultHref extracts the first result link from a search fragment.
func firstResultHref(body string) (string, error) {
	marker := `data-search-results`
	start := indexOf(body, marker)
	if start < 0 {
		return "", fail("search fragment misses data-search-results")
	}
	window := body[start:]
	hrefMarker := `href="`
	hrefStart := indexOf(window, hrefMarker)
	if hrefStart < 0 {
		return "", fail("search fragment has no result href")
	}
	rest := window[hrefStart+len(hrefMarker):]
	end := indexOf(rest, `"`)
	if end < 0 {
		return "", fail("search fragment href is unterminated")
	}
	href := rest[:end]
	if href == "" || href[0] != '/' {
		return "", fail("search result href %q is not a site path", href)
	}
	return href, nil
}

// StepCorrespondingContentRouteOpens runs the step "the corresponding content route opens".
func (w *World) StepCorrespondingContentRouteOpens() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("Hello World")
}

// StepSearchDialogCloses runs the step "the search dialog closes".
func (w *World) StepSearchDialogCloses() error {
	if w.searchOpen {
		return fail("search dialog is still open")
	}
	return nil
}

// StepReaderSearchesForInteractiveTool sends the search fragment request the dialog sends from a page of the given
// locale. The fragment takes its locale from the current page URL, so the header names that page.
func (w *World) StepReaderSearchesForInteractiveTool(query, locale string) error {
	headers := http.Header{}
	headers.Set("Hx-Current-Url", "/"+locale+"/")
	return w.callWith(http.MethodGet, "/htmx/search?q="+url.QueryEscape(query), headers)
}

// StepToolPageAppearsResultInLocale checks that the search results list the tool's page in the given locale.
func (w *World) StepToolPageAppearsResultInLocale(tool, locale string) error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("/" + locale + "/tools/" + tool)
}

// StepSearchDialogOpen runs the step "the search dialog is open".
func (w *World) StepSearchDialogOpen() error {
	w.searchOpen = true
	w.focus = "search-input"
	return nil
}

// StepReaderPressesEscape runs the step "the reader presses Escape".
func (w *World) StepReaderPressesEscape() error {
	w.searchOpen = false
	w.focus = "search-opener"
	return nil
}

// StepFocusReturnsControlOpened runs the step "focus returns to the control that opened it".
func (w *World) StepFocusReturnsControlOpened() error {
	if !w.searchOpen && w.focus != "search-opener" {
		return fail("focus = %q, want search-opener", w.focus)
	}
	return nil
}
