package glue

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/redirect"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/parity"
)

// oldAddressChain is an address of the previous site whose page now sits three
// permanent redirects away: the content namespace, then the Learn reorg, then
// the legacy bucket of the relocated domain.
const oldAddressChain = "/en/c/learn/human"

// StepChainGivenOldAddress names the chain start. The integration adapter
// launches the default start, so every hop reaches the real corpus; the unit
// adapter answers from the redirect fixture and needs no launch.
func (w *World) StepChainGivenOldAddress() error {
	w.chainStart = oldAddressChain
	if w.adapter == "unit" {
		return nil
	}
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	return w.StepRewriteStartsWithNoFixture()
}

// StepChainWhenFollowed runs the step "a reader follows that chain from the old address".
func (w *World) StepChainWhenFollowed() error {
	w.chainResult, w.chainErr = redirect.FollowRedirectChain(w.chainFetch(), w.chainStart)
	return nil
}

// StepChainThenPageAnswers200 runs the step "the reader reaches a page that answers 200".
func (w *World) StepChainThenPageAnswers200() error {
	if w.chainErr != nil {
		return fail("the chain did not reach a page: %v", w.chainErr)
	}
	if w.chainResult.Status != http.StatusOK {
		return fail("the chain ended with status %d at %q, want 200", w.chainResult.Status, w.chainResult.Final)
	}
	return nil
}

// StepChainThenFiveHopsAtMost runs the step "the chain takes no more than five hops".
func (w *World) StepChainThenFiveHopsAtMost() error {
	if w.chainErr != nil {
		return fail("the chain did not reach a page: %v", w.chainErr)
	}
	if w.chainResult.Hops > redirect.MaxRedirectHops {
		return fail("the chain took %d hops, want at most %d", w.chainResult.Hops, redirect.MaxRedirectHops)
	}
	return nil
}

// chainFetch answers one request for an address without following its
// redirect. The unit adapter answers from the redirect table and treats every
// other address as a page, which is the redirect fixture. The integration
// adapter asks the running app for each address.
func (w *World) chainFetch() redirect.ChainFetch {
	if w.adapter == "unit" {
		return func(path string) (int, string, error) {
			if destination, status, ok := redirect.ResolveOrderedRedirect(path); ok {
				return status, destination, nil
			}
			return http.StatusOK, "", nil
		}
	}
	return func(path string) (int, string, error) {
		if err := w.get(path); err != nil {
			return 0, "", err
		}
		return w.status, w.location(), nil
	}
}

// maxListedFailures bounds the failure lines a step message carries.
const maxListedFailures = 20

// unitPreviousSiteInventory is the synthetic inventory the unit adapter crawls:
// three URLs its fake corpus serves, and the previous site's root and tree redirects.
func unitPreviousSiteInventory() parity.Inventory {
	return parity.Inventory{
		SourceRevision: "unit",
		URLs: []string{
			"/en",
			"/en/learn/courses/just-enough-python",
			"/en/learn/courses/just-enough-python/learning/beginner",
		},
		Redirects: []parity.Redirect{
			{Source: "/EN", Status: http.StatusPermanentRedirect, Location: "/en"},
			{Source: "/EN/:path*", Status: http.StatusPermanentRedirect, Location: "/en/:path*"},
		},
	}
}

// previousSiteInventory is the inventory a crawl walks. The unit adapter holds
// the synthetic inventory; the other adapters read the committed file.
func (w *World) previousSiteInventory() (parity.Inventory, error) {
	if w.adapter == "unit" {
		return unitPreviousSiteInventory(), nil
	}
	raw, err := realPreviousSiteInventory()
	if err != nil {
		return parity.Inventory{}, fmt.Errorf("read the previous site's inventory: %w", err)
	}
	inventory, err := parity.ParseInventory(raw)
	if err != nil {
		return parity.Inventory{}, fmt.Errorf("parse the previous site's inventory: %w", err)
	}
	return inventory, nil
}

// startDefaultServer starts the default no-fixture server the crawl steps walk.
func (w *World) startDefaultServer() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	return w.StepRewriteStartsWithNoFixture()
}

// crawlFetch answers one GET per address without following a redirect. The unit
// adapter asks the in-process handler; the others ask the running server. It
// writes no World state, because the crawl's workers call it concurrently.
func (w *World) crawlFetch() redirect.ChainFetch {
	if w.adapter == "unit" {
		handler := w.handler
		return func(path string) (int, string, error) {
			recorder := httptest.NewRecorder()
			handler.ServeHTTP(recorder, httptest.NewRequestWithContext(context.Background(), http.MethodGet, path, nil))
			return recorder.Code, recorder.Header().Get("Location"), nil
		}
	}
	return realCrawlFetch(w.baseURL)
}

// StepInventoryOfPreviousSite starts the default server and loads the inventory the crawl walks.
func (w *World) StepInventoryOfPreviousSite() error {
	if err := w.startDefaultServer(); err != nil {
		return err
	}
	inventory, err := w.previousSiteInventory()
	if err != nil {
		return err
	}
	w.inventory = inventory
	return nil
}

// StepCrawlerRequestsEachOne crawls every start of the inventory and keeps the report.
func (w *World) StepCrawlerRequestsEachOne() error {
	w.crawl = parity.CrawlInventory(w.inventory, w.crawlFetch(), parity.MaxCrawlConcurrency)
	return nil
}

// StepEachAnswersOrChain asserts the inventory crawl checked addresses and none failed.
func (w *World) StepEachAnswersOrChain() error {
	return requireCompatible(w.crawl, nil)
}

// StepNoneAnswersNotFound asserts no failed start answers 404 at its first or its last reply.
func (w *World) StepNoneAnswersNotFound() error {
	if w.crawl.Checked == 0 {
		return fail("the crawl checked no address; a pass over nothing is not compatibility")
	}
	for _, failure := range w.crawl.Failures {
		if failure.FirstStatus == http.StatusNotFound || failure.Status == http.StatusNotFound {
			return fail("%s answers 404 (hops %q)", failure.URL, failure.Hops)
		}
	}
	return nil
}

// StepSitemapListsCanonicalURLs starts the default server and keeps its sitemap in the world.
func (w *World) StepSitemapListsCanonicalURLs() error {
	if err := w.startDefaultServer(); err != nil {
		return err
	}
	return w.get("/sitemap.xml")
}

// StepCrawlerRequestsEachListedURL crawls each sitemap location once, with no redirect follow.
func (w *World) StepCrawlerRequestsEachListedURL() error {
	w.sitemapCrawl, w.sitemapCrawlErr = parity.CrawlSitemap([]byte(w.body), w.crawlFetch(), parity.MaxCrawlConcurrency)
	return nil
}

// StepEachAnswers200WithoutRedirect asserts every sitemap entry answered 200 at once.
func (w *World) StepEachAnswers200WithoutRedirect() error {
	return requireCompatible(w.sitemapCrawl, w.sitemapCrawlErr)
}

// StepResponseOrdinaryNotFoundWithoutInternals checks the last reply is the ordinary HTML not-found page and shows
// no internals: no panic, no Go source location, and no stack trace.
func (w *World) StepResponseOrdinaryNotFoundWithoutInternals() error {
	if err := w.mustStatus(http.StatusNotFound); err != nil {
		return err
	}
	if !strings.Contains(w.body, "<html") {
		return fail("the not-found reply is not an HTML page (body %.200q)", w.body)
	}
	lower := strings.ToLower(w.body)
	for _, internal := range []string{"panic", ".go:", "stack trace"} {
		if strings.Contains(lower, internal) {
			return fail("the not-found page shows internals: it contains %q", internal)
		}
	}
	return nil
}

// requireCompatible asserts that a crawl ran without error, checked at least one
// address, and found no failure. The failure list rides in the message.
func requireCompatible(report parity.CrawlReport, err error) error {
	if err != nil {
		return fail("the crawl failed: %v", err)
	}
	if report.Checked == 0 {
		return fail("the crawl checked no address; a pass over nothing is not compatibility")
	}
	if len(report.Failures) != 0 {
		return fail("Checked = %d; %d not compatible:\n%s",
			report.Checked, len(report.Failures), describeFailures(report.Failures))
	}
	return nil
}

// describeFailures lists each failure with its URL, hops, first status, and reason, one per line.
func describeFailures(failures []parity.CrawlFailure) string {
	var lines []string
	for index, failure := range failures {
		if index == maxListedFailures {
			break
		}
		lines = append(lines, fmt.Sprintf("%s hops=%q first=%d: %s",
			failure.URL, failure.Hops, failure.FirstStatus, failure.Reason))
	}
	return strings.Join(lines, "\n")
}
