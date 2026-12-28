package integration_test

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/wiring"
)

// TestReadinessAnswers503WhileTheContentCatalogIsLoading builds the server before its content is loaded, the state the
// binary never reaches at its public boundary, and asserts the readiness route answers 503 with its not-ready body.
func TestReadinessAnswers503WhileTheContentCatalogIsLoading(t *testing.T) {
	t.Parallel()
	deps := wiring.SeedFixtureDeps(web.FixtureParity, web.CannedSources())
	deps.Content = nil
	handler := web.NewServer(web.Config{Port: web.DefaultPort}, deps).Handler()
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/readyz", nil))
	if recorder.Code != http.StatusServiceUnavailable {
		t.Fatalf("readyz status = %d, want %d", recorder.Code, http.StatusServiceUnavailable)
	}
	if body := recorder.Body.String(); body != "not ready" {
		t.Fatalf("readyz body = %q, want %q", body, "not ready")
	}
}
