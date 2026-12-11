package glue

import (
	"net/http"
	"regexp"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// cachingState carries one scenario's validators, the responses it compares, and the URL its Then steps judge.
type cachingState struct {
	validator string
	original  http.Header
	etags     []string
	target    string
}

// cachingPageRoute is the revalidating page the caching scenarios request. Its layout links the fingerprinted assets.
const cachingPageRoute = "/en/tools"

// fingerprintedAssetPattern matches the versioned htmx link the layout emits, as recipe HTTP-05 does.
var fingerprintedAssetPattern = regexp.MustCompile(`/assets/js/htmx\.min\.js\?v=[^"]+`)

// uncachedRoutes maps each case of the no-store outline to the request that answers it.
func uncachedRoutes() map[string]string {
	return map[string]string{
		"search fragment": "/htmx/search?q=go",
		"missing page":    "/en/not-a-real-page",
	}
}

// mustHeader checks one response header equals want exactly.
func (w *World) mustHeader(name, want string) error {
	if got := w.header.Get(name); got != want {
		return fail("%s = %q, want %q", name, got, want)
	}
	return nil
}

// fingerprintedAsset requests the page that links the asset and returns the versioned URL the layout emitted.
func (w *World) fingerprintedAsset() (string, error) {
	if err := w.get(cachingPageRoute); err != nil {
		return "", err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return "", err
	}
	link := fingerprintedAssetPattern.FindString(w.body)
	if link == "" {
		return "", fail("page links no fingerprinted htmx asset")
	}
	return link, nil
}

// StepReaderHoldsPageResponseAndValidator runs the step "a reader holds a page response and its validator".
func (w *World) StepReaderHoldsPageResponseAndValidator() error {
	if err := w.get(cachingPageRoute); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	w.caching.validator = w.header.Get("ETag")
	w.caching.original = w.header.Clone()
	if w.caching.validator == "" {
		return fail("page response carries no ETag")
	}
	return nil
}

// StepReaderRequestsSamePageWithValidator runs the step "the reader requests the same page with that validator".
func (w *World) StepReaderRequestsSamePageWithValidator() error {
	return w.callWith(http.MethodGet, cachingPageRoute, http.Header{"If-None-Match": {w.caching.validator}})
}

// StepResponseIs304WithNoBody runs the step "the response is 304 with no body".
func (w *World) StepResponseIs304WithNoBody() error {
	if err := w.mustStatus(http.StatusNotModified); err != nil {
		return err
	}
	if w.body != "" {
		return fail("304 carries a body of %d bytes", len(w.body))
	}
	return nil
}

// StepCacheHeadersEqualOriginal runs the step "its cache headers equal the original response's".
func (w *World) StepCacheHeadersEqualOriginal() error {
	for _, name := range []string{"Cache-Control", "ETag"} {
		if got, want := w.header.Get(name), w.caching.original.Get(name); got != want {
			return fail("%s = %q, want the original %q", name, got, want)
		}
	}
	return nil
}

// StepReaderRequestsUncachedCase runs the step "a reader requests a (search fragment|missing page)".
func (w *World) StepReaderRequestsUncachedCase(kind string) error {
	return w.get(uncachedRoutes()[kind])
}

// StepResponseCarriesNoStore runs the step "the response carries Cache-Control no-store".
func (w *World) StepResponseCarriesNoStore() error {
	return w.mustHeader("Cache-Control", "no-store")
}

// StepCatalogIsUnavailable runs the step "the catalog is unavailable".
func (w *World) StepCatalogIsUnavailable() error {
	cfg := w.cfg
	cfg.Fixture = web.FixtureUnavailableCatalog
	deps := wiring.SeedFixtureDeps(web.FixtureUnavailableCatalog, web.CannedSources())
	w.handler = web.NewServer(cfg, deps).Handler()
	return nil
}

// StepReaderRequestsCatalogPage runs the step "a reader requests a page".
func (w *World) StepReaderRequestsCatalogPage() error {
	return w.get("/en")
}

// StepTwoDifferentPagesSameLocale runs the step "two different pages with the same locale".
func (w *World) StepTwoDifferentPagesSameLocale() error {
	w.caching.etags = nil
	return nil
}

// StepReaderRequestsEachPage runs the step "a reader requests each page".
func (w *World) StepReaderRequestsEachPage() error {
	for _, route := range []string{"/en/browse", "/en/tools"} {
		if err := w.get(route); err != nil {
			return err
		}
		if err := w.mustStatus(http.StatusOK); err != nil {
			return err
		}
		w.caching.etags = append(w.caching.etags, w.header.Get("ETag"))
	}
	return nil
}

// StepTwoEtagValuesDiffer runs the step "the two ETag values differ".
func (w *World) StepTwoEtagValuesDiffer() error {
	if len(w.caching.etags) != 2 {
		return fail("recorded %d ETag values, want 2", len(w.caching.etags))
	}
	if w.caching.etags[0] == "" || w.caching.etags[0] == w.caching.etags[1] {
		return fail("ETag values %q and %q must be present and differ", w.caching.etags[0], w.caching.etags[1])
	}
	return nil
}

// StepFingerprintedAsset runs the step "a fingerprinted asset".
func (w *World) StepFingerprintedAsset() error {
	link, err := w.fingerprintedAsset()
	if err != nil {
		return err
	}
	w.caching.target = link
	return nil
}

// StepSameAssetWithoutFingerprint runs the step "the same asset requested without its fingerprint".
func (w *World) StepSameAssetWithoutFingerprint() error {
	link, err := w.fingerprintedAsset()
	if err != nil {
		return err
	}
	w.caching.target = strings.SplitN(link, "?", 2)[0]
	return nil
}

// StepPermanentRedirect runs the step "a permanent redirect".
func (w *World) StepPermanentRedirect() error {
	w.caching.target = "/en/learn/information-security/by-example"
	return nil
}

// StepReaderRequestsCachingTarget runs the step "a reader requests it".
func (w *World) StepReaderRequestsCachingTarget() error {
	return w.get(w.caching.target)
}

// StepResponseCarriesImmutableAssetPolicy runs the step "the response carries Cache-Control public, max-age=31536000,
// immutable".
func (w *World) StepResponseCarriesImmutableAssetPolicy() error {
	return w.mustHeader("Cache-Control", "public, max-age=31536000, immutable")
}

// StepResponseRevalidatesWithEtag runs the step "the response carries Cache-Control public, max-age=0,
// must-revalidate and an ETag".
func (w *World) StepResponseRevalidatesWithEtag() error {
	if err := w.mustHeader("Cache-Control", "public, max-age=0, must-revalidate"); err != nil {
		return err
	}
	if w.header.Get("ETag") == "" {
		return fail("revalidated response carries no ETag")
	}
	return nil
}

// StepResponseCarriesRedirectPolicy runs the step "the response carries Cache-Control public, max-age=3600".
func (w *World) StepResponseCarriesRedirectPolicy() error {
	return w.mustHeader("Cache-Control", "public, max-age=3600")
}
