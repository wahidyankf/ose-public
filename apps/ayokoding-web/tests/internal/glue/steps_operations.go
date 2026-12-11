package glue

import (
	"net/http"
)

// StepResponseStatus200 asserts the last response answered 200.
func (w *World) StepResponseStatus200() error {
	return w.mustStatus(http.StatusOK)
}

// StepResponseBodyIs asserts the last response body equals want exactly.
func (w *World) StepResponseBodyIs(want string) error {
	if w.body != want {
		return fail("body = %q, want %q", w.body, want)
	}
	return nil
}

// securityHeaders pins the six DR-48 security headers to the live capture of
// row ZF-7 (2026-12-08 read of https://www.ayokoding.com/): the exact values the
// old Vercel site serves, which Unit A now sets in the app.
func securityHeaders() []struct {
	name string
	want string
} {
	return []struct{ name, want string }{
		{"Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.google.com;"},
		{"Referrer-Policy", "strict-origin-when-cross-origin"},
		{"Strict-Transport-Security", "max-age=63072000"},
		{"X-Content-Type-Options", "nosniff"},
		{"X-Frame-Options", "SAMEORIGIN"},
		{"X-XSS-Protection", "1; mode=block"},
	}
}

// StepResponseCarriesSecurityHeaders asserts the last response carries every
// DR-48 security header, including X-XSS-Protection, with its captured value.
func (w *World) StepResponseCarriesSecurityHeaders() error {
	for _, header := range securityHeaders() {
		if err := w.mustHeader(header.name, header.want); err != nil {
			return err
		}
	}
	return nil
}
