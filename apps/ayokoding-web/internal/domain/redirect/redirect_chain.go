package redirect

import (
	"errors"
	"fmt"
)

// MaxRedirectHops is the most permanent redirects a compatible URL may take
// before the page it names answers 200 (D14, URL compatibility contract).
const MaxRedirectHops = 5

// ErrRedirectLoop reports a chain that returns to an address it has visited.
var ErrRedirectLoop = errors.New("redirect chain loops")

// ErrRedirectTooLong reports a chain whose permanent redirects exceed MaxRedirectHops.
var ErrRedirectTooLong = errors.New("redirect chain exceeds five hops")

// ChainFetch answers one GET for a path without following its redirect. It
// returns the status and the Location of that single response.
type ChainFetch func(path string) (status int, location string, err error)

// ChainResult reports where a followed chain ended.
type ChainResult struct {
	Hops   int    // permanent redirects followed before the page
	Final  string // path of the address that answered
	Status int    // status of that answer
}

// FollowRedirectChain requests start and follows each permanent redirect until
// an address answers 200. It sends one request per address and no retry. It
// sends no request for an address it has already visited, and none for a hop
// beyond MaxRedirectHops. Any status other than 200 or 308 fails the chain.
func FollowRedirectChain(fetch ChainFetch, start string) (ChainResult, error) {
	seen := map[string]bool{start: true}
	current := start
	hops := 0
	for {
		status, location, err := fetch(current)
		if err != nil {
			return ChainResult{Hops: hops, Final: current, Status: 0}, err
		}
		switch status {
		case statusOK:
			return ChainResult{Hops: hops, Final: current, Status: status}, nil
		case statusPermanentRedirect:
			if hops == MaxRedirectHops {
				return ChainResult{Hops: hops, Final: current, Status: status}, ErrRedirectTooLong
			}
			if seen[location] {
				return ChainResult{Hops: hops, Final: current, Status: status}, ErrRedirectLoop
			}
			seen[location] = true
			hops++
			current = location
		default:
			return ChainResult{Hops: hops, Final: current, Status: status},
				fmt.Errorf("%s %w %d, want 200 or 308", current, errUnexpectedAnswer, status)
		}
	}
}
