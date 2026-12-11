package web_test

import (
	"strings"
	"testing"
)

// TestResolveConfigSiteURLDefaultsToPublicOrigin locks the default origin: the www host the earlier TypeScript site's SITE_URL names.
func TestResolveConfigSiteURLDefaultsToPublicOrigin(t *testing.T) {
	t.Parallel()
	cfg, err := resolve(nil, nil)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.SiteURL != "https://www.ayokoding.com" {
		t.Fatalf("default site URL = %q, want https://www.ayokoding.com", cfg.SiteURL)
	}
}

// TestResolveConfigSiteURLFromEnvironment reads the prefixed origin variable.
func TestResolveConfigSiteURLFromEnvironment(t *testing.T) {
	t.Parallel()
	cfg, err := resolve(nil, map[string]string{"AYOKODING_WEB_SITE_URL": "http://localhost:3102"})
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.SiteURL != "http://localhost:3102" {
		t.Fatalf("site URL = %q, want http://localhost:3102", cfg.SiteURL)
	}
}

// TestResolveConfigSiteURLFlagWinsOverEnvironment mirrors the port precedence: the flag, then the environment.
func TestResolveConfigSiteURLFlagWinsOverEnvironment(t *testing.T) {
	t.Parallel()
	cfg, err := resolve([]string{"--site-url", "https://flag.example"}, map[string]string{"AYOKODING_WEB_SITE_URL": "https://env.example"})
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.SiteURL != "https://flag.example" {
		t.Fatalf("site URL = %q, want the flag value", cfg.SiteURL)
	}
}

// TestResolveConfigSiteURLAcceptsRootPathOrigin accepts an origin written with a single trailing slash, and keeps the
// scheme and host only.
func TestResolveConfigSiteURLAcceptsRootPathOrigin(t *testing.T) {
	t.Parallel()
	cfg, err := resolve(nil, map[string]string{"AYOKODING_WEB_SITE_URL": "http://localhost:3102/"})
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.SiteURL != "http://localhost:3102" {
		t.Fatalf("site URL = %q, want the origin without its trailing slash", cfg.SiteURL)
	}
}

// TestResolveConfigRefusesInvalidSiteURL locks the validation: an absolute http or https origin without a path, query,
// fragment, or user information. Each refusal names the setting that carried the bad value.
func TestResolveConfigRefusesInvalidSiteURL(t *testing.T) {
	t.Parallel()
	for _, value := range []string{
		"site.example",
		"ftp://site.example",
		"https://site.example/learn",
		"https://site.example?lang=en",
		"https://site.example#top",
		"https://",
		"https://user@site.example",
		"",
	} {
		_, err := resolve(nil, map[string]string{"AYOKODING_WEB_SITE_URL": value})
		if err == nil {
			t.Fatalf("site URL %q was accepted, want a refusal", value)
		}
		if !strings.Contains(err.Error(), "AYOKODING_WEB_SITE_URL") {
			t.Fatalf("refusal of %q = %v, want it to name AYOKODING_WEB_SITE_URL", value, err)
		}
	}
}

// TestResolveConfigSiteURLFlagIsValidatedAndNamed accepts a valid --site-url flag, and refuses an invalid one with a
// message that names the flag. The valid case must pass for the origin to be read, so it is not a vacuous refusal.
func TestResolveConfigSiteURLFlagIsValidatedAndNamed(t *testing.T) {
	t.Parallel()
	cfg, err := resolve([]string{"--site-url", "https://flag.example"}, nil)
	if err != nil {
		t.Fatalf("valid --site-url refused: %v", err)
	}
	if cfg.SiteURL != "https://flag.example" {
		t.Fatalf("site URL = %q, want the flag value", cfg.SiteURL)
	}
	_, err = resolve([]string{"--site-url", "site.example/learn"}, nil)
	if err == nil || !strings.Contains(err.Error(), "--site-url") {
		t.Fatalf("invalid --site-url error = %v, want it to name --site-url", err)
	}
}

// TestResolveConfigSiteURLFlagNeedsAValue refuses a bare --site-url flag, which names no origin.
func TestResolveConfigSiteURLFlagNeedsAValue(t *testing.T) {
	t.Parallel()
	if _, err := resolve([]string{"--site-url"}, nil); err == nil || !strings.Contains(err.Error(), "--site-url") {
		t.Fatalf("bare --site-url error = %v, want a refusal naming --site-url", err)
	}
}
