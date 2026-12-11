package integration_test

import (
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/wiring"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// The real-corpus links the Start course proof follows. Each is a link the page renders, so the proof reads what a reader
// would click.
var (
	courseStartHref  = regexp.MustCompile(`class="course-start-link" href="([^"]*)"`)
	lessonCourseHref = regexp.MustCompile(`class="lesson-context-course" href="([^"]*)"`)
	pathCardHref     = regexp.MustCompile(`class="path-card-title" href="([^"]+)"`)
	pathStartHref    = regexp.MustCompile(`class="path-start-link" href="([^"]*)"`)
)

// startRealCorpusServer serves the launcher's default configuration over httptest on the real repository.
func startRealCorpusServer(t *testing.T) *httptest.Server {
	t.Helper()
	working, err := os.Getwd()
	if err != nil {
		t.Fatalf("Getwd: %v", err)
	}
	noLauncher := func(string) (string, bool) { return "", false }
	cfg, err := web.ResolveConfig(nil, noLauncher)
	if err != nil {
		t.Fatalf("ResolveConfig: %v", err)
	}
	deps, err := wiring.SeedDeps(cfg, web.Sources{Environment: noLauncher, Root: os.DirFS, Working: working})
	if err != nil {
		t.Fatalf("SeedDeps: %v", err)
	}
	server := httptest.NewServer(web.NewServer(cfg, deps).Handler())
	t.Cleanup(server.Close)
	return server
}

// fetchBody GETs a route of the server and returns its status and body.
func fetchBody(t *testing.T, server *httptest.Server, route string) (int, string) {
	t.Helper()
	response, err := httpGet(t, http.DefaultClient, server.URL+route)
	if err != nil {
		t.Fatalf("GET %s: %v", route, err)
	}
	defer closeBody(t, response)
	raw, err := io.ReadAll(response.Body)
	if err != nil {
		t.Fatalf("read %s: %v", route, err)
	}
	return response.StatusCode, string(raw)
}

// englishCourses lists every English course directory of the real corpus, the courses the catalog must offer.
func englishCourses(t *testing.T) []string {
	t.Helper()
	entries, err := os.ReadDir(filepath.Join(contentRealRoot(t), "en", "learn", "courses"))
	if err != nil {
		t.Fatalf("read English courses: %v", err)
	}
	var courses []string
	for _, entry := range entries {
		if entry.IsDir() {
			courses = append(courses, entry.Name())
		}
	}
	return courses
}

// TestEveryEnglishCourseLandingStartsAtAPageThatAnswers200 proves, over the real corpus, that every English course landing
// answers 200, that its Start course link opens a page that answers 200 inside a folder with its own index page, and that the
// lesson context bar's course link answers 200. The courses come from the content root, not from the catalog page.
func TestEveryEnglishCourseLandingStartsAtAPageThatAnswers200(t *testing.T) {
	t.Parallel()
	server := startRealCorpusServer(t)
	courses := englishCourses(t)
	if len(courses) < 2 {
		t.Fatalf("the real corpus holds %d English courses, want the whole catalog", len(courses))
	}
	for _, course := range courses {
		landing := "/en/learn/courses/" + course
		status, body := fetchBody(t, server, landing)
		if status != http.StatusOK {
			t.Errorf("course landing %s = %d, want 200", landing, status)
			continue
		}
		match := courseStartHref.FindStringSubmatch(body)
		if match == nil {
			t.Errorf("course landing %s has no Start course link", landing)
			continue
		}
		start := match[1]
		if status, _ := fetchBody(t, server, start); status != http.StatusOK {
			t.Errorf("Start course of %s = %s, which answers %d, want 200", course, start, status)
			continue
		}
		if folder := path.Dir(start); folder != landing {
			if status, _ := fetchBody(t, server, folder); status != http.StatusOK {
				t.Errorf("Start course of %s = %s sits in folder %s, which answers %d, want an index page", course, start, folder, status)
			}
		}
		// The lesson context bar is present only when the start page is in the course sequence, so its course link proves it.
		_, lesson := fetchBody(t, server, start)
		context := lessonCourseHref.FindStringSubmatch(lesson)
		if context == nil {
			t.Errorf("the Start page %s of %s has no lesson context bar", start, course)
			continue
		}
		if status, _ := fetchBody(t, server, context[1]); status != http.StatusOK {
			t.Errorf("lesson context course link of %s = %s, which answers %d", course, context[1], status)
		}
	}
}

// TestEveryPathStartLinkAnswers200 proves, over the real corpus, that every path page's "Start" link answers 200.
func TestEveryPathStartLinkAnswers200(t *testing.T) {
	t.Parallel()
	server := startRealCorpusServer(t)
	status, hub := fetchBody(t, server, "/en/learn/paths")
	if status != http.StatusOK {
		t.Fatalf("paths hub = %d, want 200", status)
	}
	cards := pathCardHref.FindAllStringSubmatch(hub, -1)
	if len(cards) == 0 {
		t.Fatal("the paths hub lists no path card")
	}
	for _, card := range cards {
		status, page := fetchBody(t, server, card[1])
		if status != http.StatusOK {
			t.Errorf("path page %s = %d, want 200", card[1], status)
			continue
		}
		for _, start := range pathStartHref.FindAllStringSubmatch(page, -1) {
			if status, _ := fetchBody(t, server, start[1]); status != http.StatusOK {
				t.Errorf("path start link %s on %s = %d, want 200", start[1], card[1], status)
			}
		}
	}
}

// TestIndonesianCourseLandingsAreNotFoundAndNotListed proves that no Indonesian course landing exists in the real corpus,
// since the corpus holds no Indonesian course page: each answers the localized 404, and the Indonesian sitemap lists none
// of them. The Indonesian Learn home, catalog, and paths keep answering 200 and stay listed.
func TestIndonesianCourseLandingsAreNotFoundAndNotListed(t *testing.T) {
	t.Parallel()
	server := startRealCorpusServer(t)
	for _, course := range englishCourses(t) {
		status, body := fetchBody(t, server, "/id/learn/courses/"+course)
		if status != http.StatusNotFound {
			t.Errorf("Indonesian landing of %s = %d, want 404", course, status)
		}
		if !strings.Contains(body, `lang="id"`) {
			t.Errorf("Indonesian landing of %s is not the localized not-found page", course)
		}
	}
	for _, route := range []string{"/id/learn", "/id/learn/courses", "/id/learn/paths"} {
		if status, _ := fetchBody(t, server, route); status != http.StatusOK {
			t.Errorf("%s = %d, want 200", route, status)
		}
	}
	_, sitemap := fetchBody(t, server, "/sitemap.xml")
	// The catalog entry ends at "/courses</loc>", so a course landing is the only entry with a slash after "courses".
	if strings.Contains(sitemap, "/id/learn/courses/") {
		t.Error("the sitemap lists an Indonesian course landing")
	}
	for _, want := range []string{"/id/learn</loc>", "/id/learn/courses</loc>", "/id/learn/paths</loc>"} {
		if !strings.Contains(sitemap, want) {
			t.Errorf("the sitemap misses %s", want)
		}
	}
}
