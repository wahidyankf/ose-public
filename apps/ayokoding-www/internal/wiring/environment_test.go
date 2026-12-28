package wiring_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-www/internal/wiring"
)

func TestOSEnvironmentSnapshotsLauncher(t *testing.T) {
	t.Setenv("AYOKODING_WEB_PORT", "3200")
	t.Setenv("AYOKODING_WEB_HOST", "0.0.0.0")
	t.Setenv("AYOKODING_WEB_FIXTURE", "parity")
	t.Setenv("AYOKODING_WEB_CONTENT_DIR", "content")
	t.Setenv("AYOKODING_WEB_MANIFESTS_DIR", "manifests")
	t.Setenv("AYOKODING_WEB_SHOW_DRAFTS", "true")
	t.Setenv("AYOKODING_WEB_SITE_URL", "https://example.test")
	environment := wiring.OSEnvironment()
	for key, want := range map[string]string{
		"AYOKODING_WEB_PORT":          "3200",
		"AYOKODING_WEB_HOST":          "0.0.0.0",
		"AYOKODING_WEB_FIXTURE":       "parity",
		"AYOKODING_WEB_CONTENT_DIR":   "content",
		"AYOKODING_WEB_MANIFESTS_DIR": "manifests",
		"AYOKODING_WEB_SHOW_DRAFTS":   "true",
		"AYOKODING_WEB_SITE_URL":      "https://example.test",
	} {
		if value, ok := environment(key); !ok || value != want {
			t.Fatalf("snapshot %s = %q, %v; want %q, true", key, value, ok, want)
		}
	}
	if value, ok := environment("AYOKODING_WEB_DOES_NOT_EXIST"); ok {
		t.Fatalf("unknown key = %q, true; want missing", value)
	}
	cfg, err := web.ResolveConfig(nil, environment)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.Port != 3200 || cfg.Fixture != web.FixtureParity {
		t.Fatalf("wired config = %+v, want port 3200 fixture parity", cfg)
	}
}
