package glue

import (
	"net/http"
	"path"
	"strings"
	"testing/fstest"
)

// The two AC-17 witnesses. Each word occurs in exactly one real-corpus page title and in no fixture page; the
// unit adapter stages a stand-in page at the real address (evidence/P4-Search/c1-start.txt).
const (
	realOnlyTerm    = "absinthe"
	realOnlyPageURL = "/en/learn/legacy/software-engineering/programming-languages/elixir/in-the-field/graphql-absinthe"
	indonesianTerm  = "gelombang"
)

// searchRealOnlyFiles is the unit adapter's stand-in for the real-corpus witness page.
func searchRealOnlyFiles() map[string]string {
	return map[string]string{
		"en/learn/legacy/software-engineering/programming-languages/elixir/in-the-field/graphql-absinthe.md": "---\ntitle: GraphQL Absinthe\n---\n\nBody of GraphQL Absinthe.\n",
	}
}

// searchIndonesianFiles is the unit adapter's stand-in for the Indonesian page of the locale scenario.
func searchIndonesianFiles() map[string]string {
	return map[string]string{
		"id/belajar/gelombang.md": "---\ntitle: Gelombang\n---\n\nBody of Gelombang.\n",
	}
}

// stageSearchFiles adds the stand-in pages to the unit adapter's fake repository. The other adapters read the
// checked-in corpus, so they stage nothing.
func (w *World) stageSearchFiles(files map[string]string) {
	if w.adapter != "unit" {
		return
	}
	repo := strings.TrimPrefix(unitRepoRoot, "/")
	for rel, body := range files {
		w.unitTree[path.Join(repo, treeContentRel, rel)] = &fstest.MapFile{Data: []byte(body)}
	}
}

// StepSearchGivenRealOnlyPage starts the default corpus with the witness page in place.
func (w *World) StepSearchGivenRealOnlyPage() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	w.stageSearchFiles(searchRealOnlyFiles())
	return w.launch()
}

// StepSearchWhenTermFromPage searches the htmx fragment for the witness term.
func (w *World) StepSearchWhenTermFromPage() error {
	w.searchQuery = realOnlyTerm
	return w.get("/htmx/search?q=" + realOnlyTerm)
}

// StepSearchThenFragmentListsPage checks the fragment answers 200 and links the witness page.
func (w *World) StepSearchThenFragmentListsPage() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(`href="` + realOnlyPageURL + `"`)
}

// StepSearchGivenBothLocales starts the default corpus with an Indonesian page in place next to the English pages.
func (w *World) StepSearchGivenBothLocales() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	w.stageSearchFiles(searchIndonesianFiles())
	return w.launch()
}

// StepSearchWhenIndonesianQuery submits a valid query on the Indonesian search page.
func (w *World) StepSearchWhenIndonesianQuery() error {
	w.searchQuery = indonesianTerm
	return w.get("/id/search?q=" + indonesianTerm)
}

// StepSearchThenOnlyLocaleResults checks every result link of the reply is an Indonesian route, and that there is one.
func (w *World) StepSearchThenOnlyLocaleResults() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	results := resultURLs(w.body)
	if len(results) == 0 {
		return fail("the Indonesian query for %q lists no result", indonesianTerm)
	}
	for _, url := range results {
		if !strings.HasPrefix(url, "/id/") {
			return fail("result %s is outside the id locale", url)
		}
	}
	return nil
}

// StepSearchThenNoSourcePathOrProgress checks the result list names neither a source path nor a progress record. The
// page layout carries progress hooks on every page, so the check reads the result list only.
func (w *World) StepSearchThenNoSourcePathOrProgress() error {
	list := resultList(w.body)
	if list == "" {
		return fail("the search reply has no result list")
	}
	roots := []string{"apps/ayokoding", "unit-repo", "data-progress"}
	if w.adapter != "unit" {
		roots = append(roots, realContentDir())
	}
	for _, root := range roots {
		if strings.Contains(list, root) {
			return fail("the result list names %q", root)
		}
	}
	return nil
}

// resultList is the search result list of a reply, from its opening marker to its closing list tag.
func resultList(body string) string {
	start := strings.Index(body, `data-search-results`)
	if start < 0 {
		return ""
	}
	rest := body[start:]
	if before, _, ok := strings.Cut(rest, "</ul>"); ok {
		return before
	}
	return rest
}

// resultURLs lists the data-result links of a search reply in order.
func resultURLs(body string) []string {
	const marker = `data-result="`
	var urls []string
	for rest := body; ; {
		start := strings.Index(rest, marker)
		if start < 0 {
			return urls
		}
		rest = rest[start+len(marker):]
		end := strings.Index(rest, `"`)
		if end < 0 {
			return urls
		}
		urls = append(urls, rest[:end])
		rest = rest[end:]
	}
}
