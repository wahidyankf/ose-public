package wiring_test

import (
	"maps"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/wiring"
)

// validatorPage is a file-backed lesson whose body the content root supplies, so an edit to the file changes the page.
const validatorPage = "/en/learn/courses/go-basics/learning/hello-world"

// productionHandler builds the handler the binary serves with no fixture, over the recorded sources.
func productionHandler(t *testing.T, sources web.Sources) http.Handler {
	t.Helper()
	cfg, err := web.ResolveConfig(nil, noLauncher)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	deps, err := wiring.SeedDeps(cfg, sources)
	if err != nil {
		t.Fatalf("SeedDeps: %v", err)
	}
	return web.NewServer(cfg, deps).Handler()
}

// pageExchange performs one GET of the validator page, carrying the given request headers.
func pageExchange(t *testing.T, handler http.Handler, header http.Header) *httptest.ResponseRecorder {
	t.Helper()
	request := httptest.NewRequestWithContext(t.Context(), http.MethodGet, validatorPage, nil)
	maps.Copy(request.Header, header)
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	return recorder
}

// TestReplicasLoadedFromTheSameContentShareValidators proves two servers of one build, loaded from the same content,
// answer each other's validator with 304 and no body.
func TestReplicasLoadedFromTheSameContentShareValidators(t *testing.T) {
	t.Parallel()
	first := productionHandler(t, fileBacked("/content", "/manifests", "").sources())
	second := productionHandler(t, fileBacked("/content", "/manifests", "").sources())
	issued := pageExchange(t, first, nil)
	if issued.Code != http.StatusOK {
		t.Fatalf("first replica status = %d, want 200", issued.Code)
	}
	validator := issued.Header().Get("ETag")
	if validator == "" {
		t.Fatal("first replica issued no ETag for the page")
	}
	again := pageExchange(t, second, http.Header{"If-None-Match": {validator}})
	if again.Code != http.StatusNotModified || again.Body.Len() != 0 {
		t.Fatalf("second replica answered %d with %d body bytes to the first replica's validator, want 304 with no body",
			again.Code, again.Body.Len())
	}
}

// TestEditedContentIssuesANewValidator proves a server that loads an edited page answers the old validator with the new
// page, not with 304.
func TestEditedContentIssuesANewValidator(t *testing.T) {
	t.Parallel()
	issued := pageExchange(t, productionHandler(t, fileBacked("/content", "/manifests", "").sources()), nil)
	validator := issued.Header().Get("ETag")
	edited := fileBacked("/content", "/manifests", "")
	tree := seedContentTree()
	tree["en/learn/courses/go-basics/learning/hello-world.md"] = seedFile("---\ntitle: Hello World\ndescription: First program\nweight: 1\n---\n\n# Hello\n\nServed from disk, edited.\n")
	edited.trees["/content"] = tree
	again := pageExchange(t, productionHandler(t, edited.sources()), http.Header{"If-None-Match": {validator}})
	if again.Code != http.StatusOK {
		t.Fatalf("edited content answered %d to the old validator, want 200", again.Code)
	}
	if got := again.Header().Get("ETag"); got == validator {
		t.Fatalf("edited content kept the old validator %q", got)
	}
}
