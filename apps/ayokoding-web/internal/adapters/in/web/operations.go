package web

import (
	"net/http"
	"time"
)

// Operational endpoint bodies. The deploy probes gate traffic on status, and
// the body names the contract the scenario pins.
const (
	healthzBody = "ok"
	readyzBody  = "ok"
)

// ShutdownBudget bounds the graceful drain after SIGTERM. It sits below the host unit's 30-second stop timeout, so the
// application decides that a drain has failed before systemd kills the process.
const ShutdownBudget = 25 * time.Second

// Security headers Unit A sets on every response: the six headers the old
// Vercel site served, pinned to the live capture of row ZF-7 (DR-48), including
// X-XSS-Protection, which the cutover first dropped. The be-e2e header case and
// the godog header scenario assert these exact values, so a capture change
// fails the suite first.
func securityHeaders() [][2]string {
	return [][2]string{
		{"Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.google.com;"},
		{"Referrer-Policy", "strict-origin-when-cross-origin"},
		{"Strict-Transport-Security", "max-age=63072000"},
		{"X-Content-Type-Options", "nosniff"},
		{"X-Frame-Options", "SAMEORIGIN"},
		{"X-XSS-Protection", "1; mode=block"},
	}
}

// securityHeadersMiddleware sets the six DR-48 security headers before the wrapped
// handler answers, so pages, discovery documents, assets, redirects, and the
// operational endpoints all carry them.
func securityHeadersMiddleware(next http.Handler) http.Handler {
	// The header list is built once per server here, not once per request.
	headers := securityHeaders()
	return http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		for _, header := range headers {
			writer.Header().Set(header[0], header[1])
		}
		next.ServeHTTP(writer, request)
	})
}

// handleHealthz answers the liveness probe: the process is alive and serving.
func (s *Server) handleHealthz(writer http.ResponseWriter, _ *http.Request) {
	writer.Header().Set("Content-Type", "text/plain; charset=utf-8")
	_, _ = writer.Write([]byte(healthzBody))
}

// handleReadyz answers the readiness probe: the content the server was seeded
// with is loaded and no shutdown has begun. A server that lost its corpus, or
// is draining, answers 503 instead of 200, so the deploy slots hold traffic back.
func (s *Server) handleReadyz(writer http.ResponseWriter, _ *http.Request) {
	if s.deps.Content == nil || s.draining.Load() {
		writer.Header().Set("Content-Type", "text/plain; charset=utf-8")
		writer.WriteHeader(http.StatusServiceUnavailable)
		_, _ = writer.Write([]byte("not ready"))
		return
	}
	writer.Header().Set("Content-Type", "text/plain; charset=utf-8")
	_, _ = writer.Write([]byte(readyzBody))
}
