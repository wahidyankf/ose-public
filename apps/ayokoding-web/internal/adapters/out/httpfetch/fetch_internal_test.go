package httpfetch

import (
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/parity"
)

// roundTripFunc answers requests in memory, so the probe opens no socket.
type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func answer(status int, location string) *http.Response {
	header := http.Header{}
	if location != "" {
		header.Set("Location", location)
	}
	return &http.Response{StatusCode: status, Header: header, Body: io.NopCloser(strings.NewReader(""))}
}

// failingClose is a response body whose Close fails after the status was read.
type failingClose struct{ io.Reader }

func (failingClose) Close() error { return errors.New("close failed") }

func TestProbeReportsAFailedBodyCloseInsteadOfDiscardingIt(t *testing.T) {
	t.Parallel()
	transport := roundTripFunc(func(*http.Request) (*http.Response, error) {
		response := answer(200, "")
		response.Body = failingClose{strings.NewReader("")}
		return response, nil
	})
	probe := New(&http.Client{Transport: transport, CheckRedirect: NoFollow})

	if _, err := probe("http://127.0.0.1:3102/en"); err == nil || err.Error() != "close failed" {
		t.Fatalf("probe error = %v; want the body close failure returned", err)
	}
}

func TestProbeReportsTheStatusAndNeverFollowsARedirect(t *testing.T) {
	t.Parallel()
	transport := roundTripFunc(func(r *http.Request) (*http.Response, error) {
		switch r.URL.Path {
		case "/en":
			return answer(200, ""), nil
		case "/moved":
			return answer(308, "/en"), nil
		case "/down":
			return nil, errors.New("connection refused")
		}
		return answer(404, ""), nil
	})
	probe := New(&http.Client{Transport: transport, CheckRedirect: NoFollow})

	if got, err := probe("http://127.0.0.1:3102/en"); err != nil || got != (parity.Reply{Status: 200}) {
		t.Fatalf("200 probe = %+v, %v", got, err)
	}
	if got, err := probe("http://127.0.0.1:3102/moved"); err != nil || got != (parity.Reply{Status: 308, Location: "/en"}) {
		t.Fatalf("308 probe = %+v, %v; want the redirect recorded, not followed", got, err)
	}
	if _, err := probe("http://127.0.0.1:3102/down"); err == nil {
		t.Fatal("unreachable probe returned no error")
	}
	if _, err := probe("://not a url"); err == nil {
		t.Fatal("malformed URL returned no error")
	}
}
