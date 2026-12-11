package web_test

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// launcher records the launcher variables one test sets. The resolver reads
// only what it is given, so no process environment moves under test.
func launcher(values map[string]string) web.Environment {
	return func(key string) (string, bool) {
		value, ok := values[key]
		return value, ok
	}
}

// resolve runs ResolveConfig with the recorded launcher variables.
func resolve(args []string, values map[string]string) (web.Config, error) {
	return web.ResolveConfig(args, launcher(values))
}

func TestResolveConfigDefaultsTo3102(t *testing.T) {
	t.Parallel()
	cfg, err := resolve(nil, nil)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.Port != web.DefaultPort {
		t.Fatalf("default port = %d, want %d", cfg.Port, web.DefaultPort)
	}
}

func TestResolveConfigIgnoresBarePort(t *testing.T) {
	t.Parallel()
	cfg, err := resolve(nil, map[string]string{"PORT": "4100"})
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.Port != web.DefaultPort {
		t.Fatalf("bare PORT must be ignored, got port %d", cfg.Port)
	}
}

func TestResolveConfigPrefixedEnvWins(t *testing.T) {
	t.Parallel()
	cfg, err := resolve(nil, map[string]string{"AYOKODING_WEB_PORT": "3200"})
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.Port != 3200 {
		t.Fatalf("prefixed env port = %d, want 3200", cfg.Port)
	}
}

func TestResolveConfigExplicitFlagWinsOverEnv(t *testing.T) {
	t.Parallel()
	cfg, err := resolve([]string{"--port", "3300"}, map[string]string{"AYOKODING_WEB_PORT": "3200"})
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.Port != 3300 {
		t.Fatalf("flag port = %d, want 3300", cfg.Port)
	}
}

// TestResolveConfigDefaultsToNoFixture pins the default: no fixture is selected,
// so the launcher serves the real corpus.
func TestResolveConfigDefaultsToNoFixture(t *testing.T) {
	t.Parallel()
	cfg, err := resolve(nil, nil)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.Fixture != "" {
		t.Fatalf("default fixture = %q, want none (the real corpus)", cfg.Fixture)
	}
}

func TestResolveConfigRejectsInvalidPort(t *testing.T) {
	t.Parallel()
	for _, value := range []string{"abc", "0", "70000", "-1", ""} {
		if _, err := resolve(nil, map[string]string{"AYOKODING_WEB_PORT": value}); err == nil {
			t.Fatalf("port %q must fail", value)
		}
	}
}

func TestOSEnvironmentSnapshotsLauncher(t *testing.T) {
	t.Setenv("AYOKODING_WEB_PORT", "3200")
	t.Setenv("AYOKODING_WEB_FIXTURE", "parity")
	t.Setenv("AYOKODING_WEB_CONTENT_DIR", "content")
	t.Setenv("AYOKODING_WEB_MANIFESTS_DIR", "manifests")
	t.Setenv("AYOKODING_WEB_SHOW_DRAFTS", "true")
	t.Setenv("AYOKODING_WEB_SITE_URL", "https://example.test")
	environment := web.OSEnvironment()
	for key, want := range map[string]string{
		"AYOKODING_WEB_PORT":          "3200",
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

func TestResolveConfigRejectsInvalidFlag(t *testing.T) {
	t.Parallel()
	if _, err := resolve([]string{"--port", "nope"}, nil); err == nil {
		t.Fatal("invalid --port must fail")
	}
	if _, err := resolve([]string{"--port", "0"}, nil); err == nil {
		t.Fatal("zero flag port must fail")
	} else if got := err.Error(); !contains(got, "--port") {
		t.Fatalf("diagnostic %q must name --port", got)
	}
}

func TestResolveErrorNamesSource(t *testing.T) {
	t.Parallel()
	if _, err := resolve(nil, map[string]string{"AYOKODING_WEB_PORT": "abc"}); err == nil {
		t.Fatal("invalid env port must fail")
	} else if got := err.Error(); !contains(got, "AYOKODING_WEB_PORT") {
		t.Fatalf("diagnostic %q must name AYOKODING_WEB_PORT", got)
	}
}

func TestResolveRejectsUnknownAndMissingFlags(t *testing.T) {
	t.Parallel()
	if _, err := resolve([]string{"--bogus"}, nil); err == nil {
		t.Fatal("unknown flag must fail")
	}
	if _, err := resolve([]string{"--port"}, nil); err == nil {
		t.Fatal("missing flag value must fail")
	}
	if _, err := resolve([]string{"positional"}, nil); err == nil {
		t.Fatal("positional args must fail")
	}
}

func TestResolveEqualsFormFlag(t *testing.T) {
	t.Parallel()
	cfg, err := resolve([]string{"--port=3333"}, nil)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.Port != 3333 {
		t.Fatalf("equals-form port = %d, want 3333", cfg.Port)
	}
}

func TestResolveFixtureMissingValue(t *testing.T) {
	t.Parallel()
	if _, err := resolve([]string{"--fixture"}, nil); err == nil {
		t.Fatal("missing fixture value must fail")
	}
}

func TestResolveFixtureModes(t *testing.T) {
	t.Parallel()
	cfg, err := resolve([]string{"--fixture", "unavailable-catalog"}, nil)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.Fixture != web.FixtureUnavailableCatalog {
		t.Fatalf("fixture = %q, want unavailable-catalog", cfg.Fixture)
	}
	cfg, err = resolve(nil, map[string]string{"AYOKODING_WEB_FIXTURE": "parity"})
	if err != nil || cfg.Fixture != web.FixtureParity {
		t.Fatalf("env fixture = %+v, %v; want parity", cfg, err)
	}
	if _, err := resolve([]string{"--fixture", "nope"}, nil); err == nil {
		t.Fatal("unknown fixture must fail")
	}
}

func TestCanonicalRedirect(t *testing.T) {
	t.Parallel()
	destination, err := web.CanonicalRedirect(map[string]string{"/old": "/new"}, "/old")
	if err != nil || destination != "/new" {
		t.Fatalf("redirect = %q, %v; want /new", destination, err)
	}
	if _, err := web.CanonicalRedirect(map[string]string{"/old": "/new"}, "/missing"); err == nil {
		t.Fatal("missing inventory entry must not redirect")
	}
}

func contains(body, fragment string) bool {
	for index := 0; index+len(fragment) <= len(body); index++ {
		if body[index:index+len(fragment)] == fragment {
			return true
		}
	}
	return false
}

func TestSupportedLocales(t *testing.T) {
	t.Parallel()
	for _, locale := range []string{"en", "id"} {
		if !web.IsSupportedLocale(locale) {
			t.Fatalf("locale %q must be supported", locale)
		}
	}
	if web.IsSupportedLocale("xx") {
		t.Fatal("locale xx must not be supported")
	}
}
