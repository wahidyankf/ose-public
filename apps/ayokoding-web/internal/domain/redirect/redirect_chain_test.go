package redirect_test

import (
	"errors"
	"net/http"
	"slices"
	"strconv"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/redirect"
)

// chainAnswer is one scripted response of a fixture address.
type chainAnswer struct {
	status   int
	location string
}

// scriptedChain answers each listed path from its script and records every path
// it is asked for, so a test can prove which addresses were never requested.
type scriptedChain struct {
	answers   map[string]chainAnswer
	requested []string
	failAt    string
}

func (s *scriptedChain) fetch(path string) (int, string, error) {
	s.requested = append(s.requested, path)
	if path == s.failAt {
		return 0, "", errors.New("connection refused")
	}
	answer, ok := s.answers[path]
	if !ok {
		return http.StatusNotFound, "", nil
	}
	return answer.status, answer.location, nil
}

// hopChain scripts /h0 to /h<count-1> as permanent redirects to the next
// address, and the address /h<count> as a page that answers 200.
func hopChain(count int) *scriptedChain {
	answers := map[string]chainAnswer{}
	for index := range count {
		answers[hopPath(index)] = chainAnswer{status: http.StatusPermanentRedirect, location: hopPath(index + 1)}
	}
	answers[hopPath(count)] = chainAnswer{status: http.StatusOK}
	return &scriptedChain{answers: answers}
}

func hopPath(index int) string {
	return "/h" + strconv.Itoa(index)
}

func TestRedirectChainReportsLoopWithoutRequestingAfterIt(t *testing.T) {
	t.Parallel()
	chain := &scriptedChain{answers: map[string]chainAnswer{
		"/a": {status: http.StatusPermanentRedirect, location: "/b"},
		"/b": {status: http.StatusPermanentRedirect, location: "/a"},
	}}
	_, err := redirect.FollowRedirectChain(chain.fetch, "/a")
	if !errors.Is(err, redirect.ErrRedirectLoop) {
		t.Fatalf("error = %v, want a redirect loop", err)
	}
	if want := []string{"/a", "/b"}; !slices.Equal(chain.requested, want) {
		t.Fatalf("requested %q, want %q: no request may follow the loop", chain.requested, want)
	}
}

func TestRedirectChainFailsSixthHopBeforeRequestingIt(t *testing.T) {
	t.Parallel()
	chain := hopChain(6)
	_, err := redirect.FollowRedirectChain(chain.fetch, "/h0")
	if !errors.Is(err, redirect.ErrRedirectTooLong) {
		t.Fatalf("error = %v, want a chain that exceeds five hops", err)
	}
	if slices.Contains(chain.requested, "/h6") {
		t.Fatalf("requested %q: the sixth hop must not be requested", chain.requested)
	}
	if want := []string{"/h0", "/h1", "/h2", "/h3", "/h4", "/h5"}; !slices.Equal(chain.requested, want) {
		t.Fatalf("requested %q, want %q", chain.requested, want)
	}
}

func TestRedirectChainAcceptsFiveHopsEndingInPage(t *testing.T) {
	t.Parallel()
	chain := hopChain(5)
	result, err := redirect.FollowRedirectChain(chain.fetch, "/h0")
	if err != nil {
		t.Fatalf("error = %v, want the five-hop chain to succeed", err)
	}
	if result.Hops != 5 || result.Final != "/h5" || result.Status != http.StatusOK {
		t.Fatalf("result = %+v, want 5 hops ending at /h5 with 200", result)
	}
}

func TestRedirectChainAnswersPageWithoutHops(t *testing.T) {
	t.Parallel()
	chain := &scriptedChain{answers: map[string]chainAnswer{"/page": {status: http.StatusOK}}}
	result, err := redirect.FollowRedirectChain(chain.fetch, "/page")
	if err != nil || result.Hops != 0 || result.Final != "/page" {
		t.Fatalf("result = %+v, error = %v, want the page itself with no hops", result, err)
	}
}

func TestRedirectChainRejectsTemporaryRedirectWithoutRetry(t *testing.T) {
	t.Parallel()
	chain := &scriptedChain{answers: map[string]chainAnswer{
		"/t": {status: http.StatusTemporaryRedirect, location: "/x"},
	}}
	if _, err := redirect.FollowRedirectChain(chain.fetch, "/t"); err == nil {
		t.Fatal("error = nil, want a temporary redirect to fail the chain")
	}
	if want := []string{"/t"}; !slices.Equal(chain.requested, want) {
		t.Fatalf("requested %q, want one attempt %q", chain.requested, want)
	}
}

func TestRedirectChainStopsOnFetchErrorWithoutRetry(t *testing.T) {
	t.Parallel()
	chain := &scriptedChain{
		answers: map[string]chainAnswer{"/s": {status: http.StatusPermanentRedirect, location: "/down"}},
		failAt:  "/down",
	}
	if _, err := redirect.FollowRedirectChain(chain.fetch, "/s"); err == nil {
		t.Fatal("error = nil, want the failed fetch to be returned")
	}
	if want := []string{"/s", "/down"}; !slices.Equal(chain.requested, want) {
		t.Fatalf("requested %q, want one attempt per address %q", chain.requested, want)
	}
}
