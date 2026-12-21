package integration_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

func fixturePath(t *testing.T, name string) string {
	t.Helper()
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("runtime.Caller cannot locate this test file")
	}
	return filepath.Join(filepath.Dir(file), "..", "fixtures", name)
}

func liveServer(t *testing.T) *httptest.Server {
	t.Helper()
	server := httptest.NewServer(web.NewServer(web.Config{Port: 0}, wiring.SeedFixtureDeps("parity", web.CannedSources())).Handler())
	t.Cleanup(server.Close)
	return server
}

func noRedirectClient() *http.Client {
	return &http.Client{
		CheckRedirect: func(*http.Request, []*http.Request) error {
			return http.ErrUseLastResponse
		},
	}
}

func TestLiveHomeServesLocale(t *testing.T) {
	t.Parallel()
	server := liveServer(t)
	for _, locale := range []string{"en", "id"} {
		response, err := httpGet(t, http.DefaultClient, server.URL+"/"+locale)
		if err != nil {
			t.Fatalf("GET /%s: %v", locale, err)
		}
		body := readAll(t, response)
		closeBody(t, response)
		if response.StatusCode != http.StatusOK {
			t.Fatalf("/%s status = %d, want 200", locale, response.StatusCode)
		}
		if !strings.Contains(body, `lang="`+locale+`"`) {
			t.Fatalf("/%s misses document language", locale)
		}
	}
}

func TestLiveRootRedirectsWithoutLoop(t *testing.T) {
	t.Parallel()
	server := liveServer(t)
	response, err := httpGet(t, noRedirectClient(), server.URL+"/")
	if err != nil {
		t.Fatalf("GET /: %v", err)
	}
	closeBody(t, response)
	if response.StatusCode != http.StatusPermanentRedirect {
		t.Fatalf("root status = %d, want 308", response.StatusCode)
	}
	location, err := response.Location()
	if err != nil {
		t.Fatalf("root Location: %v", err)
	}
	if location == nil || location.Path != "/en" {
		t.Fatalf("root Location = %v, want /en", location)
	}
}

func TestLiveInventoryRedirects(t *testing.T) {
	t.Parallel()
	raw, err := os.ReadFile(fixturePath(t, "redirects.json"))
	if err != nil {
		t.Fatalf("read redirects fixture: %v", err)
	}
	var inventory map[string]string
	if err := json.Unmarshal(raw, &inventory); err != nil {
		t.Fatalf("decode redirects fixture: %v", err)
	}
	if len(inventory) == 0 {
		t.Fatal("redirect inventory fixture must not be empty")
	}
	server := liveServer(t)
	for old, canonical := range inventory {
		requireRedirectKeepsQuery(t, server.URL, old, canonical)
	}
}

// requireRedirectKeepsQuery fails unless the old path answers one 308 to its canonical path with the query kept.
func requireRedirectKeepsQuery(t *testing.T, baseURL, old, canonical string) {
	t.Helper()
	response, err := httpGet(t, noRedirectClient(), baseURL+old+"?from=local")
	if err != nil {
		t.Fatalf("GET %s: %v", old, err)
	}
	closeBody(t, response)
	if response.StatusCode != http.StatusPermanentRedirect {
		t.Fatalf("%s status = %d, want 308", old, response.StatusCode)
	}
	location, err := response.Location()
	if err != nil {
		t.Fatalf("%s Location: %v", old, err)
	}
	if location == nil || location.Path != canonical || location.Query().Get("from") != "local" {
		t.Fatalf("%s Location = %v, want %s?from=local", old, location, canonical)
	}
}

func TestLiveLessonAndDraft(t *testing.T) {
	t.Parallel()
	server := liveServer(t)
	response, err := httpGet(t, http.DefaultClient, server.URL+"/en/learn/courses/go-basics/learning/hello-world")
	if err != nil {
		t.Fatalf("GET lesson: %v", err)
	}
	body := readAll(t, response)
	closeBody(t, response)
	if response.StatusCode != http.StatusOK || !strings.Contains(body, "Hello World") {
		t.Fatalf("lesson = %d, want 200 with title", response.StatusCode)
	}
	draft, err := httpGet(t, http.DefaultClient, server.URL+"/en/learn/courses/go-basics/learning/draft-note")
	if err != nil {
		t.Fatalf("GET draft: %v", err)
	}
	closeBody(t, draft)
	if draft.StatusCode != http.StatusNotFound {
		t.Fatalf("draft status = %d, want 404", draft.StatusCode)
	}
}

func TestFixtureVectorsDecode(t *testing.T) {
	t.Parallel()
	checkBenchmarkFixtureVector(t)
	checkCalculatorFixtureVector(t)
}

// checkBenchmarkFixtureVector fails unless the benchmark fixture decodes and its planning vector lists the five
// shared-dataset models in consensus order.
func checkBenchmarkFixtureVector(t *testing.T) {
	t.Helper()
	benchRaw, err := glue.Vector("benchmark-vectors.json")
	if err != nil {
		t.Fatalf("read benchmark fixture: %v", err)
	}
	var benchVectors map[string]struct {
		Models []struct {
			Name       string `json:"name"`
			Agreeing   string `json:"agreeing"`
			Considered string `json:"considered"`
			Price      string `json:"price"`
		} `json:"models"`
		Count int  `json:"count"`
		Empty bool `json:"empty"`
	}
	if decodeErr := json.Unmarshal(benchRaw, &benchVectors); decodeErr != nil {
		t.Fatalf("decode benchmark fixture: %v", decodeErr)
	}
	benchVector, found := benchVectors["harness=command-code-pro&tier=planning"]
	if !found || len(benchVector.Models) != 12 || benchVector.Count != 12 || benchVector.Empty {
		t.Fatalf("fixture benchmark vector = %+v, want 12 ordered shared-dataset models", benchVector)
	}
	if benchVector.Models[0].Name != "Mistral 5 Flash" || benchVector.Models[1].Name != "Muse Ember 1.1" {
		t.Fatalf("fixture benchmark vector = %+v, want Mistral 5 Flash first in consensus order", benchVector)
	}
}

// checkCalculatorFixtureVector fails unless the calculator fixture decodes and its Singapore vector holds the
// shared-dataset estimate.
func checkCalculatorFixtureVector(t *testing.T) {
	t.Helper()
	calcRaw, err := glue.Vector("calculator-vectors.json")
	if err != nil {
		t.Fatalf("read calculator fixture: %v", err)
	}
	var calcVectors map[string]struct {
		Cost   string `json:"cost"`
		Saving string `json:"saving"`
		Role   string `json:"min_role"`
		Empty  bool   `json:"empty"`
	}
	if err := json.Unmarshal(calcRaw, &calcVectors); err != nil {
		t.Fatalf("decode calculator fixture: %v", err)
	}
	calcVector, found := calcVectors["city=singapore&gross=5000&baseline=my_salary&mygross=5000&mysalarycity=singapore"]
	if !found || calcVector.Empty {
		t.Fatalf("fixture calculator vector = %+v, want the shared-dataset estimate", calcVector)
	}
	if calcVector.Cost != "SGD 4,718" || calcVector.Saving != "846 USD" || calcVector.Role != "SWE I" {
		t.Fatalf("fixture calculator vector = %+v, want cost SGD 4,718 saving 846 USD role SWE I", calcVector)
	}
}

func TestFixtureLessonFrontmatter(t *testing.T) {
	t.Parallel()
	raw, err := os.ReadFile(fixturePath(t, filepath.Join("lessons", "hello-world.en.md")))
	if err != nil {
		t.Fatalf("read lesson fixture: %v", err)
	}
	front, body := content.SplitFrontmatter(string(raw))
	meta, err := corpus.ParseFrontmatter(front)
	if err != nil {
		t.Fatalf("ParseFrontmatter: %v", err)
	}
	if meta["title"] != "Hello World" {
		t.Fatalf("title = %v, want Hello World", meta["title"])
	}
	if !strings.Contains(body, "# Hello") {
		t.Fatalf("body misses markdown heading: %q", body)
	}
}
