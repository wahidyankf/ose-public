package web_test

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

func redirectTarget(t *testing.T, handler http.Handler, target string) (int, string) {
	t.Helper()
	recorder := httptest.NewRecorder()
	request := httptest.NewRequestWithContext(t.Context(), http.MethodGet, target, nil)
	handler.ServeHTTP(recorder, request)
	return recorder.Code, recorder.Header().Get("Location")
}

func TestOrderedRedirectLocaleEntryFirst(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps("parity", web.CannedSources())).Handler()
	for source, destination := range map[string]string{
		"/":                 "/en",
		"/EN":               "/en",
		"/ID":               "/id",
		"/EN/learn/courses": "/en/learn/courses",
	} {
		code, location := redirectTarget(t, handler, source)
		if code != http.StatusPermanentRedirect {
			t.Fatalf("%s status = %d, want 308", source, code)
		}
		if location != destination {
			t.Fatalf("%s Location = %q, want %q", source, location, destination)
		}
	}
}

func TestOrderedRedirectContentNamespaceStripsC(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps("parity", web.CannedSources())).Handler()
	code, location := redirectTarget(t, handler, "/en/c/learn/software-engineering")
	if code != http.StatusPermanentRedirect {
		t.Fatalf("content-namespace status = %d, want 308", code)
	}
	if location != "/en/learn/software-engineering" {
		t.Fatalf("content-namespace Location = %q", location)
	}
}

// TestOrderedRedirectByExampleParentsAnswer308 pins D14: the three by-example
// parents, once temporary in the www modules, answer 308 and keep the query.
func TestOrderedRedirectByExampleParentsAnswer308(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps("parity", web.CannedSources())).Handler()
	for _, testCase := range []struct{ source, location string }{
		{
			source:   "/en/learn/software-engineering/software-architecture/by-example",
			location: "/en/learn/software-engineering/software-architecture/by-example/overview",
		},
		{
			source:   "/en/learn/software-engineering/system-design/by-example",
			location: "/en/learn/software-engineering/system-design/by-example/overview",
		},
		{
			source:   "/en/learn/information-security/by-example?from=nav",
			location: "/en/learn/information-security/by-example/foundations?from=nav",
		},
	} {
		code, location := redirectTarget(t, handler, testCase.source)
		if code != http.StatusPermanentRedirect {
			t.Fatalf("by-example parent %s status = %d, want 308", testCase.source, code)
		}
		if location != testCase.location {
			t.Fatalf("by-example parent %s Location = %q, want %q", testCase.source, location, testCase.location)
		}
	}
}

func TestOrderedRedirectCourseRehomeWinsOverLegacyBucket(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps("parity", web.CannedSources())).Handler()
	code, location := redirectTarget(t, handler, "/en/learn/fundamentally-strong/software-engineer/just-enough-python/learning/beginner")
	if code != http.StatusPermanentRedirect {
		t.Fatalf("course-rehome status = %d, want 308", code)
	}
	if location != "/en/learn/courses/just-enough-python/learning/beginner" {
		t.Fatalf("course-rehome Location = %q", location)
	}
}

func TestOrderedRedirectLearnHomeExactOnly(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps("parity", web.CannedSources())).Handler()
	code, location := redirectTarget(t, handler, "/en/learn/overview")
	if code != http.StatusPermanentRedirect || location != "/en/learn" {
		t.Fatalf("learn-home = %d %q, want 308 /en/learn", code, location)
	}
}

func TestOrderedRedirectThreeBucketLast(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps("parity", web.CannedSources())).Handler()
	code, location := redirectTarget(t, handler, "/en/learn/software-engineering/overview")
	if code != http.StatusPermanentRedirect {
		t.Fatalf("three-bucket status = %d, want 308", code)
	}
	if location != "/en/learn/legacy/software-engineering/overview" {
		t.Fatalf("three-bucket Location = %q", location)
	}
}

func TestOrderedRedirectPreservesQuery(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps("parity", web.CannedSources())).Handler()
	code, location := redirectTarget(t, handler, "/en/learn/software-engineering/overview?from=nav")
	if code != http.StatusPermanentRedirect {
		t.Fatalf("query status = %d, want 308", code)
	}
	if location != "/en/learn/legacy/software-engineering/overview?from=nav" {
		t.Fatalf("query Location = %q", location)
	}
}

func TestOrderedRedirectRetiredRootsToCourses(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, web.SeedFixtureDeps("parity", web.CannedSources())).Handler()
	for _, source := range []string{
		"/en/learn/fundamentally-strong",
		"/en/learn/fundamentally-strong/software-engineer",
		"/en/learn/fundamentally-strong/software-engineer/overview",
	} {
		code, location := redirectTarget(t, handler, source)
		if code != http.StatusPermanentRedirect || location != "/en/learn/courses" {
			t.Fatalf("%s = %d %q, want 308 /en/learn/courses", source, code, location)
		}
	}
}
