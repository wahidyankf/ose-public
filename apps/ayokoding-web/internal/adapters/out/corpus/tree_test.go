package corpus_test

import (
	"maps"
	"testing"
	"testing/fstest"

	corpusfs "github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/corpus"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// treeFile is one in-memory Markdown source with a title and a weight.
func treeFile(title string, weight int) *fstest.MapFile {
	body := "---\ntitle: " + title + "\nweight: " + itoa(weight) + "\n---\n\nBody of " + title + ".\n"
	return &fstest.MapFile{Data: []byte(body)}
}

// treeSection is one in-memory _index.md section with a title.
func treeSection(title string) *fstest.MapFile {
	return &fstest.MapFile{Data: []byte("---\ntitle: " + title + "\n---\n\nSection " + title + ".\n")}
}

// treeCorpus holds one authored page of each kind the tree serves: a root page, a course overview, a learning track
// with its overview, a nested lesson, a drilling overview, a legacy page, a rants post, and an Indonesian page.
func treeCorpus() fstest.MapFS {
	return fstest.MapFS{
		"en/_index.md":                                            treeSection("Home"),
		"en/about-ayokoding.md":                                   treeFile("About", 0),
		"en/learn/_index.md":                                      treeSection("Learn"),
		"en/learn/courses/go-basics/_index.md":                    treeSection("Go Basics"),
		"en/learn/courses/go-basics/overview.md":                  treeFile("Course Overview", 0),
		"en/learn/courses/go-basics/learning/_index.md":           treeSection("Learning"),
		"en/learn/courses/go-basics/learning/overview.md":         treeFile("Learning Track", 0),
		"en/learn/courses/go-basics/learning/beginner.md":         treeFile("Beginner", 1),
		"en/learn/courses/go-basics/learning/alpha.md":            treeFile("Alpha", 1),
		"en/learn/courses/go-basics/learning/capstone/project.md": treeFile("Capstone Project", 2),
		"en/learn/courses/go-basics/drilling/overview.md":         treeFile("Drilling Track", 0),
		"en/learn/legacy/_index.md":                               treeSection("Legacy"),
		"en/learn/legacy/software-engineering/notes.md":           treeFile("Notes", 0),
		"en/rants/_index.md":                                      treeSection("Rants"),
		"en/rants/2023/post.md":                                   treeFile("A Post", 0),
		"id/_index.md":                                            treeSection("Beranda"),
		"id/belajar/_index.md":                                    treeSection("Belajar"),
		"id/belajar/ikhtisar.md":                                  treeFile("Ikhtisar", 0),
	}
}

// itoa renders a small non-negative integer for frontmatter.
func itoa(value int) string {
	return string(rune('0' + value)) //nolint:gosec // the trees under test number their children with single digits
}

// loadTree loads the in-memory corpus, optionally with one extra source.
func loadTree(t *testing.T, extra fstest.MapFS) *content.FakeStore {
	t.Helper()
	corpus := treeCorpus()
	maps.Copy(corpus, extra)
	store, err := corpusfs.LoadFS(corpus)
	if err != nil {
		t.Fatalf("LoadFS: %v", err)
	}
	return store
}

// TestTreeLooksUpEveryKindByItsCanonicalPath locks that each authored kind resolves at its route path, in its locale,
// with its section flag, and that a section resolves at its directory.
func TestTreeLooksUpEveryKindByItsCanonicalPath(t *testing.T) {
	t.Parallel()
	store := loadTree(t, nil)
	for _, testCase := range []struct {
		locale, path, title string
		section             bool
	}{
		{"en", "about-ayokoding", "About", false},
		{"en", "learn/courses/go-basics/overview", "Course Overview", false},
		{"en", "learn/courses/go-basics", "Go Basics", true},
		{"en", "learn/courses/go-basics/learning", "Learning", true},
		{"en", "learn/courses/go-basics/learning/overview", "Learning Track", false},
		{"en", "learn/courses/go-basics/learning/beginner", "Beginner", false},
		{"en", "learn/courses/go-basics/learning/capstone/project", "Capstone Project", false},
		{"en", "learn/courses/go-basics/drilling/overview", "Drilling Track", false},
		{"en", "learn/legacy", "Legacy", true},
		{"en", "learn/legacy/software-engineering/notes", "Notes", false},
		{"en", "rants/2023/post", "A Post", false},
		{"id", "belajar", "Belajar", true},
		{"id", "belajar/ikhtisar", "Ikhtisar", false},
	} {
		node, ok := store.Lookup(testCase.locale, testCase.path)
		if !ok {
			t.Errorf("Lookup(%s, %s) not found, want %q", testCase.locale, testCase.path, testCase.title)
			continue
		}
		if node.Title != testCase.title || node.IsSection != testCase.section || node.Locale != testCase.locale {
			t.Errorf("Lookup(%s, %s) = {title %q, section %v, locale %q}, want {%q, %v, %q}",
				testCase.locale, testCase.path, node.Title, node.IsSection, node.Locale, testCase.title, testCase.section, testCase.locale)
		}
		if node.BodyHTML == "" {
			t.Errorf("Lookup(%s, %s) has no rendered body", testCase.locale, testCase.path)
		}
	}
}

// TestTreeAddressesOnlyCanonicalPaths locks that a collapsed nested lesson, a track name used as a page name, a
// hostile segment, and another locale's path are not keys of the tree.
func TestTreeAddressesOnlyCanonicalPaths(t *testing.T) {
	t.Parallel()
	store := loadTree(t, nil)
	for _, testCase := range []struct{ locale, path string }{
		{"en", "learn/courses/go-basics/learning/project"},
		{"en", "learn/courses/go-basics/learning/learning"},
		{"en", "learn/courses/go-basics/learning/capstone"},
		{"id", "learn/courses/go-basics/learning/beginner"},
		{"en", "learn/courses/go-basics/learning/../beginner"},
		{"en", "learn//courses"},
		{"en", "../about-ayokoding"},
		{"en", "learn/courses/go-basics/learning/a\\b"},
		{"en", "learn/courses/go-basics/learning/a\x00b"},
	} {
		if node, ok := store.Lookup(testCase.locale, testCase.path); ok {
			t.Errorf("Lookup(%s, %q) = %q, want not found", testCase.locale, testCase.path, node.Title)
		}
	}
}

// TestTreeChildrenAreDirectAndOrderedByWeightThenTitle locks that a section lists only its direct children, ordered by
// weight and then by title.
func TestTreeChildrenAreDirectAndOrderedByWeightThenTitle(t *testing.T) {
	t.Parallel()
	store := loadTree(t, nil)
	children := store.Children("en", "learn/courses/go-basics/learning")
	var titles []string
	for _, child := range children {
		titles = append(titles, child.Title)
	}
	want := []string{"Learning Track", "Alpha", "Beginner"}
	if len(titles) != len(want) {
		t.Fatalf("Children titles = %q, want %q (the nested Capstone Project is not a direct child)", titles, want)
	}
	for index := range want {
		if titles[index] != want[index] {
			t.Fatalf("Children titles = %q, want %q", titles, want)
		}
	}
	if none := store.Children("en", "learn/courses/go-basics/overview"); len(none) != 0 {
		t.Fatalf("a page has %d children, want none", len(none))
	}
}

// TestTreeHidesDraftsUnlessShown locks the draft rule: a draft is absent from lookups and listings unless drafts are
// shown.
func TestTreeHidesDraftsUnlessShown(t *testing.T) {
	t.Parallel()
	draft := fstest.MapFS{
		"en/learn/courses/go-basics/learning/secret.md": {Data: []byte("---\ntitle: Secret\ndraft: true\n---\n\nHidden.\n")},
	}
	store := loadTree(t, draft)
	if _, ok := store.Lookup("en", "learn/courses/go-basics/learning/secret"); ok {
		t.Fatal("a draft resolved with drafts hidden")
	}
	for _, child := range store.Children("en", "learn/courses/go-basics/learning") {
		if child.Title == "Secret" {
			t.Fatal("a draft is listed with drafts hidden")
		}
	}
	store.ShowDrafts(true)
	if _, ok := store.Lookup("en", "learn/courses/go-basics/learning/secret"); !ok {
		t.Fatal("a draft does not resolve with drafts shown")
	}
}

// TestSeededPagesTakeTheCanonicalPathTheirKindImplies locks the path a seeded page takes when it names no path: a
// generic page is its slug, a course overview sits at its course, a legacy page sits under learn/legacy, and a lesson
// sits under its track.
func TestSeededPagesTakeTheCanonicalPathTheirKindImplies(t *testing.T) {
	t.Parallel()
	store := content.NewFakeStore([]content.Page{
		{Locale: "en", Slug: "about", Title: "About"},
		{Locale: "en", Course: "go-basics", Kind: "course", Slug: "overview", Title: "Overview"},
		{Locale: "en", Course: "legacy", Slug: "software-engineering", Title: "Legacy"},
		{Locale: "en", Course: "go-basics", Kind: "drilling", Slug: "drill", Title: "Drill"},
		{Locale: "en", Course: "go-basics", Slug: "lesson", Title: "Lesson"},
	})
	for _, want := range []string{
		"about",
		"learn/courses/go-basics/overview",
		"learn/legacy/software-engineering",
		"learn/courses/go-basics/drilling/drill",
		"learn/courses/go-basics/learning/lesson",
	} {
		if _, ok := store.Lookup("en", want); !ok {
			t.Errorf("Lookup(en, %q) not found", want)
		}
	}
}
