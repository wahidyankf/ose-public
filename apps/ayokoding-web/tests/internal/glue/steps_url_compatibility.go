package glue

import (
	"net/http"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/web"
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

func (w *World) StepChainWhenFollowed() error {
	w.chainResult, w.chainErr = web.FollowRedirectChain(w.chainFetch(), w.chainStart)
	return nil
}

func (w *World) StepChainThenPageAnswers200() error {
	if w.chainErr != nil {
		return fail("the chain did not reach a page: %v", w.chainErr)
	}
	if w.chainResult.Status != http.StatusOK {
		return fail("the chain ended with status %d at %q, want 200", w.chainResult.Status, w.chainResult.Final)
	}
	return nil
}

func (w *World) StepChainThenFiveHopsAtMost() error {
	if w.chainErr != nil {
		return fail("the chain did not reach a page: %v", w.chainErr)
	}
	if w.chainResult.Hops > web.MaxRedirectHops {
		return fail("the chain took %d hops, want at most %d", w.chainResult.Hops, web.MaxRedirectHops)
	}
	return nil
}

// chainFetch answers one request for an address without following its
// redirect. The unit adapter answers from the redirect table and treats every
// other address as a page, which is the redirect fixture. The integration
// adapter asks the running app for each address.
func (w *World) chainFetch() web.ChainFetch {
	if w.adapter == "unit" {
		return func(path string) (int, string, error) {
			if destination, status, ok := web.ResolveOrderedRedirect(path); ok {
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
