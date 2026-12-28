package web_test

import (
	"strings"
	"testing"
)

// TestResolveConfigHostDefaultsToLoopback keeps the default bind address on loopback, so the deployed VM listens where it does today.
func TestResolveConfigHostDefaultsToLoopback(t *testing.T) {
	t.Parallel()
	cfg, err := resolve(nil, nil)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.Host != "127.0.0.1" {
		t.Fatalf("default host = %q, want 127.0.0.1", cfg.Host)
	}
}

// TestResolveConfigHostFromEnvironment reads the bind address a container needs to accept traffic from its network.
func TestResolveConfigHostFromEnvironment(t *testing.T) {
	t.Parallel()
	cfg, err := resolve(nil, map[string]string{"AYOKODING_WEB_HOST": "0.0.0.0"})
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.Host != "0.0.0.0" {
		t.Fatalf("host = %q, want 0.0.0.0", cfg.Host)
	}
}

// TestResolveConfigHostAcceptsIPv6Wildcard accepts an IPv6 literal, which the listener address then brackets.
func TestResolveConfigHostAcceptsIPv6Wildcard(t *testing.T) {
	t.Parallel()
	cfg, err := resolve(nil, map[string]string{"AYOKODING_WEB_HOST": "::"})
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if cfg.Host != "::" {
		t.Fatalf("host = %q, want ::", cfg.Host)
	}
}

// TestResolveConfigRefusesInvalidHost refuses a name, an empty value and a host with a port, and names the setting.
func TestResolveConfigRefusesInvalidHost(t *testing.T) {
	t.Parallel()
	for _, value := range []string{"localhost", "", "0.0.0.0:3102", "not-an-ip"} {
		_, err := resolve(nil, map[string]string{"AYOKODING_WEB_HOST": value})
		if err == nil {
			t.Fatalf("host %q accepted, want an error", value)
		}
		if !strings.Contains(err.Error(), "AYOKODING_WEB_HOST") {
			t.Fatalf("host %q error = %v, want it to name AYOKODING_WEB_HOST", value, err)
		}
	}
}
