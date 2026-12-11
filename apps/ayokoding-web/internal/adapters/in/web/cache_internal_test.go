package web

import (
	"html/template"
	"maps"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

// cacheExchange performs one GET against handler, carrying the given request headers.
func cacheExchange(t *testing.T, handler http.Handler, target string, header http.Header) *httptest.ResponseRecorder {
	t.Helper()
	request := httptest.NewRequestWithContext(t.Context(), http.MethodGet, target, nil)
	maps.Copy(request.Header, header)
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	return recorder
}

// cacheFixtureDeps builds the deps of one fixture mode, so the server under test is the one a fixture launch serves.
func cacheFixtureServer(fixture string) http.Handler {
	deps := SeedFixtureDeps(fixture, CannedSources())
	return NewServer(Config{Port: DefaultPort, Fixture: fixture}, deps).Handler()
}

// TestFixtureModeAnswersNoStoreOnEveryResponse locks the fixture rule: every response of a fixture launch is no-store,
// and no validator is issued, so authoring reloads stay observable.
func TestFixtureModeAnswersNoStoreOnEveryResponse(t *testing.T) {
	t.Parallel()
	handler := cacheFixtureServer(FixtureParity)
	versioned := "/assets/js/htmx.min.js?v=" + assetVersion(staticFiles()["htmx.min.js"])
	for _, target := range []string{
		"/en", "/en/tools", "/en/browse", "/sitemap.xml", "/feed.xml", "/robots.txt",
		"/htmx/search?q=go", "/en/not-a-real-page", versioned, "/favicon.ico",
		"/en/learn/information-security/by-example",
	} {
		recorder := cacheExchange(t, handler, target, nil)
		if got := recorder.Header().Get("Cache-Control"); got != "no-store" {
			t.Fatalf("fixture GET %s Cache-Control = %q, want no-store", target, got)
		}
		if etag := recorder.Header().Get("ETag"); etag != "" {
			t.Fatalf("fixture GET %s carries ETag %q, want none", target, etag)
		}
	}
}

// TestDefaultModeRevalidatesPagesWithAStrongValidator locks the page rule of the production caching table.
func TestDefaultModeRevalidatesPagesWithAStrongValidator(t *testing.T) {
	t.Parallel()
	handler := NewServer(Config{Port: DefaultPort}, SeedFixtureDeps(FixtureParity, CannedSources())).Handler()
	recorder := cacheExchange(t, handler, "/en/tools", nil)
	if got := recorder.Header().Get("Cache-Control"); got != "public, max-age=0, must-revalidate" {
		t.Fatalf("page Cache-Control = %q, want public, max-age=0, must-revalidate", got)
	}
	etag := recorder.Header().Get("ETag")
	if !strings.HasPrefix(etag, `"`) || !strings.HasSuffix(etag, `"`) || strings.HasPrefix(etag, `W/`) {
		t.Fatalf("page ETag = %q, want a strong quoted validator", etag)
	}
}

// TestDefaultModeFragmentAndMissingPageAreNoStore locks the no-store rule for fragments and the not-found page.
func TestDefaultModeFragmentAndMissingPageAreNoStore(t *testing.T) {
	t.Parallel()
	handler := NewServer(Config{Port: DefaultPort}, SeedFixtureDeps(FixtureParity, CannedSources())).Handler()
	for _, target := range []string{"/htmx/search?q=go", "/en/not-a-real-page"} {
		recorder := cacheExchange(t, handler, target, nil)
		if got := recorder.Header().Get("Cache-Control"); got != "no-store" {
			t.Fatalf("GET %s Cache-Control = %q, want no-store", target, got)
		}
	}
}

// TestRevalidationAnswersNotModifiedWithTheSameHeaders proves a matching If-None-Match gets 304 with no body and the
// same Cache-Control and ETag as the original response.
func TestRevalidationAnswersNotModifiedWithTheSameHeaders(t *testing.T) {
	t.Parallel()
	handler := NewServer(Config{Port: DefaultPort}, SeedFixtureDeps(FixtureParity, CannedSources())).Handler()
	first := cacheExchange(t, handler, "/en/tools", nil)
	validator := first.Header().Get("ETag")
	again := cacheExchange(t, handler, "/en/tools", http.Header{"If-None-Match": {validator}})
	if again.Code != http.StatusNotModified {
		t.Fatalf("revalidation status = %d, want 304", again.Code)
	}
	if again.Body.Len() != 0 {
		t.Fatalf("304 carries a body of %d bytes", again.Body.Len())
	}
	if got, want := again.Header().Get("Cache-Control"), first.Header().Get("Cache-Control"); got != want {
		t.Fatalf("304 Cache-Control = %q, want %q", got, want)
	}
	if got := again.Header().Get("ETag"); got != validator {
		t.Fatalf("304 ETag = %q, want %q", got, validator)
	}
}

// TestValidatorsDifferPerRouteAndStayStable proves two routes never share a validator and one route keeps its own.
func TestValidatorsDifferPerRouteAndStayStable(t *testing.T) {
	t.Parallel()
	handler := NewServer(Config{Port: DefaultPort}, SeedFixtureDeps(FixtureParity, CannedSources())).Handler()
	browse := cacheExchange(t, handler, "/en/browse", nil).Header().Get("ETag")
	tools := cacheExchange(t, handler, "/en/tools", nil).Header().Get("ETag")
	if browse == "" || browse == tools {
		t.Fatalf("browse ETag %q and tools ETag %q must be present and differ", browse, tools)
	}
	if again := cacheExchange(t, handler, "/en/tools", nil).Header().Get("ETag"); again != tools {
		t.Fatalf("tools ETag changed from %q to %q across requests of one server", tools, again)
	}
}

// TestCatalogFailureResponsesAreNoStoreInDefaultMode locks the failure rule: a generic 500 is never stored, even when
// the server is not in fixture mode.
func TestCatalogFailureResponsesAreNoStoreInDefaultMode(t *testing.T) {
	t.Parallel()
	handler := NewServer(Config{Port: DefaultPort}, SeedFixtureDeps(FixtureUnavailableCatalog, CannedSources())).Handler()
	for _, target := range []string{"/en", "/en/browse", "/en/learn/courses", "/sitemap.xml", "/feed.xml"} {
		recorder := cacheExchange(t, handler, target, nil)
		if recorder.Code != http.StatusInternalServerError {
			t.Fatalf("unavailable GET %s status = %d, want 500", target, recorder.Code)
		}
		if got := recorder.Header().Get("Cache-Control"); got != "no-store" {
			t.Fatalf("unavailable GET %s Cache-Control = %q, want no-store", target, got)
		}
		if etag := recorder.Header().Get("ETag"); etag != "" {
			t.Fatalf("unavailable GET %s carries ETag %q, want none", target, etag)
		}
	}
}

// TestUnavailableCatalogFixtureResponsesAreNoStore proves every response of the unavailable-catalog double is no-store.
func TestUnavailableCatalogFixtureResponsesAreNoStore(t *testing.T) {
	t.Parallel()
	handler := cacheFixtureServer(FixtureUnavailableCatalog)
	for _, target := range []string{"/en", "/en/browse", "/sitemap.xml", "/feed.xml", "/en/tools"} {
		if got := cacheExchange(t, handler, target, nil).Header().Get("Cache-Control"); got != "no-store" {
			t.Fatalf("unavailable-catalog GET %s Cache-Control = %q, want no-store", target, got)
		}
	}
}

// TestFingerprintedAssetIsImmutableAndAPlainRequestRevalidates proves the fingerprint decides the policy: the current
// version is immutable, and a request without it, or with a stale one, revalidates like a page.
func TestFingerprintedAssetIsImmutableAndAPlainRequestRevalidates(t *testing.T) {
	t.Parallel()
	handler := NewServer(Config{Port: DefaultPort}, SeedFixtureDeps(FixtureParity, CannedSources())).Handler()
	current := assetVersion(staticFiles()["htmx.min.js"])
	versioned := cacheExchange(t, handler, "/assets/js/htmx.min.js?v="+current, nil)
	if got := versioned.Header().Get("Cache-Control"); got != "public, max-age=31536000, immutable" {
		t.Fatalf("versioned asset Cache-Control = %q, want immutable for a year", got)
	}
	for _, target := range []string{"/assets/js/htmx.min.js", "/assets/js/htmx.min.js?v=stale"} {
		recorder := cacheExchange(t, handler, target, nil)
		if got := recorder.Header().Get("Cache-Control"); got != "public, max-age=0, must-revalidate" {
			t.Fatalf("GET %s Cache-Control = %q, want revalidation", target, got)
		}
		if recorder.Header().Get("ETag") == "" {
			t.Fatalf("GET %s carries no ETag", target)
		}
	}
	plain := cacheExchange(t, handler, "/assets/js/htmx.min.js", nil)
	again := cacheExchange(t, handler, "/assets/js/htmx.min.js", http.Header{"If-None-Match": {plain.Header().Get("ETag")}})
	if again.Code != http.StatusNotModified {
		t.Fatalf("revalidated asset status = %d, want 304", again.Code)
	}
	if missing := cacheExchange(t, handler, "/assets/js/not-a-real-asset.js", nil); missing.Code != http.StatusNotFound {
		t.Fatalf("unknown asset status = %d, want 404", missing.Code)
	} else if got := missing.Header().Get("Cache-Control"); got != "no-store" {
		t.Fatalf("unknown asset Cache-Control = %q, want no-store", got)
	}
}

// TestPermanentRedirectIsCachedOneHourAndTemporaryIsNotStored proves the redirect rule by status.
func TestPermanentRedirectIsCachedOneHourAndTemporaryIsNotStored(t *testing.T) {
	t.Parallel()
	handler := NewServer(Config{Port: DefaultPort}, SeedFixtureDeps(FixtureParity, CannedSources())).Handler()
	permanent := cacheExchange(t, handler, "/en/learn/information-security/by-example", nil)
	if permanent.Code != http.StatusPermanentRedirect {
		t.Fatalf("permanent redirect status = %d, want 308", permanent.Code)
	}
	if got := permanent.Header().Get("Cache-Control"); got != "public, max-age=3600" {
		t.Fatalf("308 Cache-Control = %q, want public, max-age=3600", got)
	}
	server := &Server{cfg: Config{Port: DefaultPort}, deps: SeedFixtureDeps(FixtureParity, CannedSources())}
	recorder := httptest.NewRecorder()
	server.redirect(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/en/tools", nil), "/en/browse", http.StatusTemporaryRedirect)
	if got := recorder.Header().Get("Cache-Control"); got != "no-store" {
		t.Fatalf("307 Cache-Control = %q, want no-store", got)
	}
}

// TestRenderFailureAnswersNoStoreWithoutAValidator proves a template failure never leaves a page validator or a
// stored body behind.
func TestRenderFailureAnswersNoStoreWithoutAValidator(t *testing.T) {
	t.Parallel()
	server := &Server{cfg: Config{Port: DefaultPort}, pages: template.Must(template.New("pages").Parse(`{{template "absent"}}`))}
	recorder := httptest.NewRecorder()
	server.render(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/en/tools", nil), "absent", nil)
	if recorder.Code != http.StatusInternalServerError {
		t.Fatalf("render failure status = %d, want 500", recorder.Code)
	}
	if got := recorder.Header().Get("Cache-Control"); got != "no-store" {
		t.Fatalf("render failure Cache-Control = %q, want no-store", got)
	}
	if etag := recorder.Header().Get("ETag"); etag != "" {
		t.Fatalf("render failure carries ETag %q, want none", etag)
	}
}

// TestIfNoneMatchReadsListsWeakValuesAndTheWildcard proves the validator comparison for each form of the header.
func TestIfNoneMatchReadsListsWeakValuesAndTheWildcard(t *testing.T) {
	t.Parallel()
	const etag = `"g1-abc"`
	cases := map[string]bool{
		"":                  false,
		`"g1-other"`:        false,
		etag:                true,
		`"g0-old", ` + etag: true,
		`W/` + etag:         true,
		"*":                 true,
	}
	for header, want := range cases {
		if got := ifNoneMatch(header, etag); got != want {
			t.Fatalf("ifNoneMatch(%q) = %t, want %t", header, got, want)
		}
	}
}

// TestAssetVersionFingerprintsEmbeddedFilesOnly proves the version is a stable short hash and an absent file has none.
func TestAssetVersionFingerprintsEmbeddedFilesOnly(t *testing.T) {
	t.Parallel()
	version := assetVersion(staticFiles()["htmx.min.js"])
	if len(version) != 12 {
		t.Fatalf("asset version %q has %d characters, want 12", version, len(version))
	}
	if again := assetVersion(staticFiles()["htmx.min.js"]); again != version {
		t.Fatalf("asset version changed from %q to %q", version, again)
	}
	if absent := assetVersion("assets/not-embedded.js"); absent != "" {
		t.Fatalf("absent asset version = %q, want none", absent)
	}
}

// TestAssetQueryVersionsKnownAssetsAndRefusesUnknownOnes proves the layout links a versioned URL and fails loudly on a
// name the server does not serve.
func TestAssetQueryVersionsKnownAssetsAndRefusesUnknownOnes(t *testing.T) {
	t.Parallel()
	href, err := assetQuery("/assets/js/htmx.min.js")
	if err != nil {
		t.Fatalf("known asset: %v", err)
	}
	if want := "?v=" + assetVersion(staticFiles()["htmx.min.js"]); href != want {
		t.Fatalf("assetQuery = %q, want %q", href, want)
	}
	if _, err := assetQuery("/assets/js/unknown.js"); err == nil {
		t.Fatal("unknown asset linked without an error")
	}
	if _, err := assetQuery("/assets/vendor/unknown.js"); err == nil {
		t.Fatal("unknown vendor asset linked without an error")
	}
}

// TestEmbeddedForMapsEachServedNameToItsFile proves the URL-to-file mapping for static and vendored names.
func TestEmbeddedForMapsEachServedNameToItsFile(t *testing.T) {
	t.Parallel()
	cases := map[string]string{
		"/assets/js/htmx.min.js":        "assets/vendor/htmx.min.js",
		"/assets/css/site.css":          "assets/css/site.css",
		"/assets/vendor/katex/katex.js": "assets/vendor/katex/katex.js",
	}
	for urlPath, want := range cases {
		got, ok := embeddedFor(urlPath)
		if !ok || got != want {
			t.Fatalf("embeddedFor(%q) = %q, %t; want %q, true", urlPath, got, ok, want)
		}
	}
	if got, ok := embeddedFor("/assets/js/nope.js"); ok {
		t.Fatalf("embeddedFor unknown name = %q, want none", got)
	}
}
