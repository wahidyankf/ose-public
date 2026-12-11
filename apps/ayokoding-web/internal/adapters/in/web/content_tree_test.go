package web_test

import (
	"net/http"
	"strings"
	"testing"
	"testing/fstest"

	corpusfs "github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// treeRouteCorpus holds one authored page of each kind the generic route serves, plus a page at a path no specific
// route owns and a page at the address of the AI benchmark tool.
func treeRouteCorpus() fstest.MapFS {
	page := func(title, weight string) *fstest.MapFile {
		return &fstest.MapFile{Data: []byte("---\ntitle: " + title + "\nweight: " + weight + "\n---\n\nBody of " + title + ".\n")}
	}
	section := func(title string) *fstest.MapFile {
		return &fstest.MapFile{Data: []byte("---\ntitle: " + title + "\n---\n\nSection " + title + ".\n")}
	}
	return fstest.MapFS{
		"en/_index.md":                                            section("Home"),
		"en/about-ayokoding.md":                                   page("About", "0"),
		"en/learn/_index.md":                                      section("Learn"),
		"en/learn/courses/go-basics/_index.md":                    section("Go Basics"),
		"en/learn/courses/go-basics/overview.md":                  page("Course Overview", "0"),
		"en/learn/courses/go-basics/learning/_index.md":           section("Learning"),
		"en/learn/courses/go-basics/learning/overview.md":         page("Learning Track", "0"),
		"en/learn/courses/go-basics/learning/beginner.md":         page("Beginner", "1"),
		"en/learn/courses/go-basics/learning/alpha.md":            page("Alpha", "1"),
		"en/learn/courses/go-basics/learning/capstone/project.md": page("Capstone Project", "2"),
		"en/learn/courses/go-basics/drilling/overview.md":         page("Drilling Track", "0"),
		"en/learn/legacy/_index.md":                               section("Legacy"),
		"en/learn/legacy/software-engineering/notes.md":           page("Notes", "0"),
		"en/rants/_index.md":                                      section("Rants"),
		"en/rants/2023/post.md":                                   page("A Post", "0"),
		"en/tools/guide.md":                                       page("Tools Guide", "0"),
		"en/tools/ai-benchmark.md":                                page("Staged Content", "0"),
		"id/_index.md":                                            section("Beranda"),
		"id/belajar/_index.md":                                    section("Belajar"),
		"id/belajar/ikhtisar.md":                                  page("Ikhtisar", "0"),
	}
}

// treeRouteHandler serves the route table over the in-memory corpus, with the canned catalog for the other pages.
func treeRouteHandler(t *testing.T, corpus fstest.MapFS) http.Handler {
	t.Helper()
	store, err := corpusfs.LoadFS(corpus)
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	deps := web.SeedFixtureDeps(web.FixtureParity, web.CannedSources)
	deps.Content = store
	return web.NewServer(web.Config{Port: web.DefaultPort}, deps).Handler()
}

// TestGenericRouteServesEveryKindAtItsCanonicalPath locks that each authored kind answers 200 at its canonical path,
// in the document language of its locale.
func TestGenericRouteServesEveryKindAtItsCanonicalPath(t *testing.T) {
	t.Parallel()
	handler := treeRouteHandler(t, treeRouteCorpus())
	for _, tc := range []struct{ target, lang, marker string }{
		{"/en/about-ayokoding", "en", "Body of About."},
		{"/en/learn/courses/go-basics/overview", "en", "Body of Course Overview."},
		{"/en/learn/courses/go-basics/learning/overview", "en", "Body of Learning Track."},
		{"/en/learn/courses/go-basics/learning/capstone/project", "en", "Body of Capstone Project."},
		{"/en/learn/courses/go-basics/drilling/overview", "en", "Body of Drilling Track."},
		{"/en/learn/legacy/software-engineering/notes", "en", "Body of Notes."},
		{"/en/rants/2023/post", "en", "Body of A Post."},
		{"/id/belajar/ikhtisar", "id", "Body of Ikhtisar."},
	} {
		recorder := request(t, handler, http.MethodGet, tc.target)
		if recorder.Code != http.StatusOK {
			t.Errorf("GET %s status = %d, want 200", tc.target, recorder.Code)
			continue
		}
		if !strings.Contains(recorder.Body.String(), `<html lang="`+tc.lang+`"`) {
			t.Errorf("GET %s does not serve the %s document language", tc.target, tc.lang)
		}
		if !strings.Contains(recorder.Body.String(), tc.marker) {
			t.Errorf("GET %s misses its body %q", tc.target, tc.marker)
		}
	}
}

// TestSectionPageListsItsChildrenByWeightThenTitle locks that a section answers 200 with its direct children as links,
// in weight order and then title order.
func TestSectionPageListsItsChildrenByWeightThenTitle(t *testing.T) {
	t.Parallel()
	handler := treeRouteHandler(t, treeRouteCorpus())
	recorder := request(t, handler, http.MethodGet, "/en/learn/courses/go-basics/learning")
	if recorder.Code != http.StatusOK {
		t.Fatalf("GET section status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	positions := []int{
		strings.Index(body, `href="/en/learn/courses/go-basics/learning/overview"`),
		strings.Index(body, `href="/en/learn/courses/go-basics/learning/alpha"`),
		strings.Index(body, `href="/en/learn/courses/go-basics/learning/beginner"`),
	}
	for index, position := range positions {
		if position < 0 {
			t.Fatalf("section misses child link %d in body %.300q", index, body)
		}
	}
	if positions[0] >= positions[1] || positions[1] >= positions[2] {
		t.Fatalf("section child links at %v, want weight then title order", positions)
	}
	if strings.Contains(body, "/en/learn/courses/go-basics/learning/capstone/project") {
		t.Fatal("section lists a nested lesson as a direct child")
	}
}

// TestNestedLessonAnswersOnlyAtItsFullPath locks that a nested lesson with its folder collapsed is not found and that
// its full path answers 200.
func TestNestedLessonAnswersOnlyAtItsFullPath(t *testing.T) {
	t.Parallel()
	handler := treeRouteHandler(t, treeRouteCorpus())
	if recorder := request(t, handler, http.MethodGet, "/en/learn/courses/go-basics/learning/project"); recorder.Code != http.StatusNotFound {
		t.Fatalf("collapsed nested lesson status = %d, want 404", recorder.Code)
	}
	if recorder := request(t, handler, http.MethodGet, "/en/learn/courses/go-basics/learning/capstone/project"); recorder.Code != http.StatusOK {
		t.Fatalf("full nested lesson status = %d, want 200", recorder.Code)
	}
}

// TestHostileRequestPathsAnswerNotFoundWithoutTheCorpusRoot locks the request boundary of the generic route: traversal
// segments, encoded separators, a backslash, and a NUL byte answer the localized 404, and the body names no source path.
func TestHostileRequestPathsAnswerNotFoundWithoutTheCorpusRoot(t *testing.T) {
	t.Parallel()
	handler := treeRouteHandler(t, treeRouteCorpus())
	for _, target := range []string{
		"/en/%2e%2e/about-ayokoding",
		"/en/learn/%2e%2e/about-ayokoding",
		"/en/learn%2F..%2F..%2Fsecret",
		"/en/..%2F..%2Fabout-ayokoding",
		"/en/learn/courses/go-basics%2Flearning%2Fbeginner",
		"/en/learn/courses/go-basics/learning/a%5Cb",
		"/en/learn/courses/go-basics/learning/a%00b",
		"/fr%2Fabout-ayokoding",
	} {
		recorder := request(t, handler, http.MethodGet, target)
		if recorder.Code != http.StatusNotFound {
			t.Errorf("GET %s status = %d, want 404", target, recorder.Code)
		}
		for _, root := range []string{"apps/", "ayokoding-web/content", "/content/", "Body of"} {
			if strings.Contains(recorder.Body.String(), root) {
				t.Errorf("GET %s response names %q", target, root)
			}
		}
	}
}

// TestSpecificRouteWinsOverTheGenericRoute locks precedence: the AI benchmark tool answers at its own address even
// though the corpus holds a page there, and a page at a path no specific route owns is served by the generic route.
func TestSpecificRouteWinsOverTheGenericRoute(t *testing.T) {
	t.Parallel()
	handler := treeRouteHandler(t, treeRouteCorpus())
	recorder := request(t, handler, http.MethodGet, "/en/tools/ai-benchmark")
	if recorder.Code != http.StatusOK || !strings.Contains(recorder.Body.String(), `data-tool="benchmark"`) {
		t.Fatalf("specific tool route status = %d, want the tool page", recorder.Code)
	}
	if strings.Contains(recorder.Body.String(), "Staged Content") {
		t.Fatal("the content page answered at the address of a specific route")
	}
	guide := request(t, handler, http.MethodGet, "/en/tools/guide")
	if guide.Code != http.StatusOK || !strings.Contains(guide.Body.String(), "Body of Tools Guide.") {
		t.Fatalf("GET /en/tools/guide status = %d, want the generic route to serve the page", guide.Code)
	}
}

// TestGenericPageRendersNoProgressControl locks that a page outside a course renders no progress control, because its
// progress keys would be empty. A lesson's progress control names its course and slug.
func TestGenericPageRendersNoProgressControl(t *testing.T) {
	t.Parallel()
	handler := treeRouteHandler(t, treeRouteCorpus())
	recorder := request(t, handler, http.MethodGet, "/en/tools/guide")
	if recorder.Code != http.StatusOK {
		t.Fatalf("GET /en/tools/guide status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	if strings.Contains(body, "data-progress-region") || strings.Contains(body, `data-page="/`) {
		t.Fatal("a generic page renders a progress control with empty keys")
	}
}

// TestNestedLessonRendersItsCourseAndSlugInProgressKeys locks that a nested lesson's progress control names its course
// and its full slug.
func TestNestedLessonRendersItsCourseAndSlugInProgressKeys(t *testing.T) {
	t.Parallel()
	handler := treeRouteHandler(t, treeRouteCorpus())
	recorder := request(t, handler, http.MethodGet, "/en/learn/courses/go-basics/learning/capstone/project")
	if recorder.Code != http.StatusOK {
		t.Fatalf("GET nested lesson status = %d, want 200", recorder.Code)
	}
	if !strings.Contains(recorder.Body.String(), `data-page="go-basics/capstone/project"`) {
		t.Fatal("a nested lesson progress control lacks its course and slug")
	}
}
