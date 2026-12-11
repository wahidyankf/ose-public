package web_test

import (
	"io/fs"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// corpusRepo is the in-memory repository a default start discovers: the
// marker, the real content root, and the real manifests root.
func corpusRepo() map[string]fs.FS {
	return map[string]fs.FS{
		"/repo": fstest.MapFS{
			"repo-config.yml": seedFile("# marker\n"),
			"apps/ayokoding-web/content/en/learn/courses/just-enough-python/learning/beginner.md": seedFile("---\ntitle: Beginner\n---\n\n# Beginner\n"),
			"apps/ayokoding-web/manifests/careers/backend.json":                                   seedFile("{}"),
		},
	}
}

func TestResolveCorpusRefusesAMissingManifestsRoot(t *testing.T) {
	t.Parallel()
	trees := map[string]fs.FS{
		"/repo": fstest.MapFS{
			"repo-config.yml":                          seedFile("# marker\n"),
			"apps/ayokoding-web/content/en/learn/x.md": seedFile("---\ntitle: X\n---\n"),
		},
	}
	_, err := web.ResolveCorpus(repoSources("/repo/apps/ayokoding-web", nil, trees))
	if err == nil {
		t.Fatal("ResolveCorpus accepted a repository with no manifests root")
	}
	if !strings.Contains(err.Error(), "AYOKODING_WEB_MANIFESTS_DIR") {
		t.Fatalf("error = %q, want the manifests setting named", err)
	}
}

func TestResolveCorpusNeedsAKnownWorkingDirectory(t *testing.T) {
	t.Parallel()
	_, err := web.ResolveCorpus(repoSources("", nil, corpusRepo()))
	if err == nil {
		t.Fatal("ResolveCorpus resolved roots without a working directory")
	}
}

// noLauncher reports every launcher variable as unset.
func noLauncher(string) (string, bool) { return "", false }

func repoSources(working string, env map[string]string, trees map[string]fs.FS) web.Sources {
	return web.Sources{
		Environment: func(key string) (string, bool) {
			value, ok := env[key]
			return value, ok
		},
		Root: func(dir string) fs.FS {
			for root, tree := range trees {
				if dir == root {
					return tree
				}
				if rest, ok := strings.CutPrefix(dir, root+"/"); ok {
					if sub, err := fs.Sub(tree, rest); err == nil {
						return sub
					}
				}
			}
			return unreadableFS{}
		},
		Working: working,
	}
}

func TestResolveCorpusDiscoversRealRootsFromTheWorkingDirectory(t *testing.T) {
	t.Parallel()
	sources := repoSources("/repo/apps/ayokoding-web", nil, corpusRepo())
	corpus, err := web.ResolveCorpus(sources)
	if err != nil {
		t.Fatalf("ResolveCorpus: %v", err)
	}
	if corpus.ContentDir != "/repo/apps/ayokoding-web/content" {
		t.Fatalf("content root = %q, want the real ayokoding-web content root", corpus.ContentDir)
	}
	if corpus.ManifestsDir != "/repo/apps/ayokoding-web/manifests" {
		t.Fatalf("manifests root = %q, want the real ayokoding-web manifests root", corpus.ManifestsDir)
	}
}

func TestResolveCorpusPrefersTheMovedContentCandidate(t *testing.T) {
	t.Parallel()
	trees := corpusRepo()
	trees["/repo"] = fstest.MapFS{
		"repo-config.yml": seedFile("# marker\n"),
		"apps/ayokoding-web/content/en/learn/courses/just-enough-python/learning/beginner.md": seedFile("---\ntitle: Beginner\n---\n"),
		"apps/ayokoding-web/manifests/careers/backend.json":                                   seedFile("{}"),
	}
	corpus, err := web.ResolveCorpus(repoSources("/repo/apps/ayokoding-web", nil, trees))
	if err != nil {
		t.Fatalf("ResolveCorpus: %v", err)
	}
	if corpus.ContentDir != "/repo/apps/ayokoding-web/content" {
		t.Fatalf("content root = %q, want the first candidate", corpus.ContentDir)
	}
}

func TestResolveCorpusRefusesAWorkingDirectoryOutsideARepository(t *testing.T) {
	t.Parallel()
	if _, err := web.ResolveCorpus(repoSources("/elsewhere", nil, corpusRepo())); err == nil {
		t.Fatal("a working directory with no repo-config.yml above it must refuse the default corpus")
	}
}

func TestResolveCorpusRefusesAnUnreadableNamedRoot(t *testing.T) {
	t.Parallel()
	env := map[string]string{"AYOKODING_WEB_CONTENT_DIR": "/missing-root"}
	_, err := web.ResolveCorpus(repoSources("/repo/apps/ayokoding-web", env, corpusRepo()))
	if err == nil {
		t.Fatal("an unreadable AYOKODING_WEB_CONTENT_DIR must refuse startup")
	}
	if got := err.Error(); !strings.Contains(got, "AYOKODING_WEB_CONTENT_DIR") {
		t.Fatalf("diagnostic %q must name AYOKODING_WEB_CONTENT_DIR", got)
	}
}

func TestSeedDepsDefaultServesTheRealCorpus(t *testing.T) {
	t.Parallel()
	cfg, err := web.ResolveConfig(nil, noLauncher)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	deps, err := wiring.SeedDeps(cfg, repoSources("/repo/apps/ayokoding-web", nil, corpusRepo()))
	if err != nil {
		t.Fatalf("SeedDeps: %v", err)
	}
	if _, ok := deps.Content.Lookup("en", "learn/courses/just-enough-python/learning/beginner"); !ok {
		t.Fatal("the default start must serve the real lesson just-enough-python/beginner")
	}
	if _, ok := deps.Content.Lookup("en", "learn/courses/go-basics/learning/hello-world"); ok {
		t.Fatal("the default start must not serve the fixture-only lesson go-basics/hello-world")
	}
}

// TestSeedDepsDefaultDoesNotServeTheFixtureRedirect pins tech-docs/006 G2: the
// one-entry canned redirect is a fixture seed value only, so the default start
// answers its address through the ordered table alone, which has no such rule.
func TestSeedDepsDefaultDoesNotServeTheFixtureRedirect(t *testing.T) {
	t.Parallel()
	cfg, err := web.ResolveConfig(nil, noLauncher)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	deps, err := wiring.SeedDeps(cfg, repoSources("/repo/apps/ayokoding-web", nil, corpusRepo()))
	if err != nil {
		t.Fatalf("SeedDeps: %v", err)
	}
	recorder := httptest.NewRecorder()
	request := httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/en/old-guide?from=local", nil)
	web.NewServer(web.Config{Port: web.DefaultPort}, deps).Handler().ServeHTTP(recorder, request)
	if recorder.Code != http.StatusNotFound {
		t.Fatalf("the default start answered the fixture-only address with %d, want 404", recorder.Code)
	}
}

func TestSeedDepsStopsStartupOnAnUnreadableDefaultRoot(t *testing.T) {
	t.Parallel()
	trees := map[string]fs.FS{"/repo": fstest.MapFS{"repo-config.yml": seedFile("# marker\n")}}
	cfg, err := web.ResolveConfig(nil, noLauncher)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	if _, err := wiring.SeedDeps(cfg, repoSources("/repo/apps/ayokoding-web", nil, trees)); err == nil {
		t.Fatal("a repository with no readable corpus root must stop startup")
	}
}

func TestSeedDepsFixtureSelectionServesTheCannedCorpus(t *testing.T) {
	t.Parallel()
	cfg, err := web.ResolveConfig([]string{"--fixture", "parity"}, noLauncher)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	deps, err := wiring.SeedDeps(cfg, repoSources("/repo/apps/ayokoding-web", nil, corpusRepo()))
	if err != nil {
		t.Fatalf("SeedDeps: %v", err)
	}
	if _, ok := deps.Content.Lookup("en", "learn/courses/go-basics/learning/hello-world"); !ok {
		t.Fatal("a selected parity fixture must serve the canned lesson go-basics/hello-world")
	}
}
