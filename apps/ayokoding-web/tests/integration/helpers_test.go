package integration_test

import (
	"io"
	"net/http"
	"testing"
)

// readBody drains and closes one integration response body.
func readBody(t *testing.T, response *http.Response) string {
	t.Helper()
	defer closeBody(t, response)
	raw, err := io.ReadAll(response.Body)
	if err != nil {
		t.Fatalf("read body: %v", err)
	}
	return string(raw)
}

// closeBody closes one integration response body and fails the test if the close fails.
func closeBody(t *testing.T, response *http.Response) {
	t.Helper()
	if err := response.Body.Close(); err != nil {
		t.Errorf("close response body: %v", err)
	}
}
