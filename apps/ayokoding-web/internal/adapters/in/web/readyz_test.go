package web_test

import (
	"net/http"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestReadyzAnswersOKWithContent proves a server seeded with its content reports ready.
func TestReadyzAnswersOKWithContent(t *testing.T) {
	t.Parallel()
	recorder := request(t, web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler(), "/readyz")
	if recorder.Code != http.StatusOK || recorder.Body.String() != "ok" {
		t.Fatalf("readyz with content = %d %q, want 200 \"ok\"", recorder.Code, recorder.Body.String())
	}
}

// TestReadyzAnswersServiceUnavailableWithoutContent proves a server that lost its corpus reports not ready, so the
// deploy slots hold traffic back.
func TestReadyzAnswersServiceUnavailableWithoutContent(t *testing.T) {
	t.Parallel()
	deps := fixtureDeps()
	deps.Content = nil
	recorder := request(t, web.NewServer(web.Config{Port: 3102}, deps).Handler(), "/readyz")
	if recorder.Code != http.StatusServiceUnavailable || recorder.Body.String() != "not ready" {
		t.Fatalf("readyz without content = %d %q, want 503 \"not ready\"", recorder.Code, recorder.Body.String())
	}
	if got := recorder.Header().Get("Content-Type"); got != "text/plain; charset=utf-8" {
		t.Fatalf("readyz without content Content-Type = %q, want text/plain; charset=utf-8", got)
	}
}

// TestReadyzAnswersServiceUnavailableWhileDraining proves the readiness route turns not ready once a shutdown has begun,
// before the listener closes, so the deploy slots stop routing new traffic.
func TestReadyzAnswersServiceUnavailableWhileDraining(t *testing.T) {
	t.Parallel()
	server := web.NewServer(web.Config{Port: 3102}, fixtureDeps())
	server.BeginDrain()
	recorder := request(t, server.Handler(), "/readyz")
	if recorder.Code != http.StatusServiceUnavailable || recorder.Body.String() != "not ready" {
		t.Fatalf("readyz while draining = %d %q, want 503 \"not ready\"", recorder.Code, recorder.Body.String())
	}
}
