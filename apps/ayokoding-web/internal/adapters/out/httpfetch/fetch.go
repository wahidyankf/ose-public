// Package httpfetch is the outbound HTTP adapter of the parity tool: one GET per URL that records a redirect
// instead of following it.
package httpfetch

import (
	"context"
	"fmt"
	"net/http"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/parity"
)

// New returns the probe for one URL. It makes a single GET through the
// client and reports the status and the redirect target, if any. It never
// retries, and it never follows a redirect: NoFollow stops the client first.
func New(client *http.Client) func(url string) (parity.Reply, error) {
	return func(target string) (parity.Reply, error) {
		request, err := http.NewRequestWithContext(context.Background(), http.MethodGet, target, nil)
		if err != nil {
			return parity.Reply{}, fmt.Errorf("fetch: %w", err)
		}
		response, err := client.Do(request)
		if err != nil {
			return parity.Reply{}, fmt.Errorf("fetch: %w", err)
		}
		reply := parity.Reply{Status: response.StatusCode, Location: response.Header.Get("Location")}
		if err := response.Body.Close(); err != nil {
			return parity.Reply{}, err //nolint:wrapcheck // the probe hands back the close failure itself, as its test pins
		}
		return reply, nil
	}
}

// NoFollow stops the client at the first redirect, so the probe records the
// redirect as the reply instead of requesting its target.
func NoFollow(*http.Request, []*http.Request) error {
	return http.ErrUseLastResponse
}
