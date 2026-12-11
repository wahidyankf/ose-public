package web

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

func TestNeighborsCarryTheTitleOfEachLessonTheyLink(t *testing.T) {
	t.Parallel()
	store := content.NewFakeStore([]content.Page{
		{Locale: "en", Course: "go-basics", Kind: "learning", Slug: "learning", Path: "learn/courses/go-basics/learning", Title: "Learning", IsSection: true, Weight: 1},
		{Locale: "en", Course: "go-basics", Kind: "lesson", Slug: "setup", Path: "learn/courses/go-basics/learning/setup", Title: "Setup", Weight: 1},
		{Locale: "en", Course: "go-basics", Kind: "lesson", Slug: "hello-world", Path: "learn/courses/go-basics/learning/hello-world", Title: "Hello, World", Weight: 2},
		{Locale: "en", Course: "go-basics", Kind: "lesson", Slug: "variables", Path: "learn/courses/go-basics/learning/variables", Title: "Variables", Weight: 3},
	})
	server := NewServer(Config{Port: 3102}, Deps{Content: store})
	page, ok := store.Lookup("en", "learn/courses/go-basics/learning/hello-world")
	if !ok {
		t.Fatal("hello-world must resolve in the store")
	}

	prev, next := server.neighbors("en", page, "", false)
	if prev.URL != "/en/learn/courses/go-basics/learning/setup" || prev.Title != "Setup" {
		t.Fatalf("previous = %+v, want the setup lesson with its title", prev)
	}
	if next.URL != "/en/learn/courses/go-basics/learning/variables" || next.Title != "Variables" {
		t.Fatalf("next = %+v, want the variables lesson with its title", next)
	}
}

func TestNeighborsWalkTheCourseAcrossSectionsOfEveryKind(t *testing.T) {
	t.Parallel()
	const course = "accounting-foundations"
	store := content.NewFakeStore([]content.Page{
		{Locale: "en", Course: course, Kind: "learning", Slug: "learning", Path: "learn/courses/" + course + "/learning", Title: "Learning", IsSection: true, Weight: 1},
		{Locale: "en", Course: course, Kind: "learning", Slug: "overview", Path: "learn/courses/" + course + "/learning/overview", Title: "Overview", Weight: 1},
		{Locale: "en", Course: course, Kind: "drilling", Slug: "drilling", Path: "learn/courses/" + course + "/drilling", Title: "Drilling", IsSection: true, Weight: 2},
		{Locale: "en", Course: course, Kind: "drilling", Slug: "overview", Path: "learn/courses/" + course + "/drilling/overview", Title: "Overview", Weight: 1},
	})
	server := NewServer(Config{Port: 3102}, Deps{Content: store})
	page, ok := store.Lookup("en", "learn/courses/"+course+"/drilling/overview")
	if !ok {
		t.Fatal("drilling overview must resolve in the store")
	}

	prev, next := server.neighbors("en", page, "", false)
	if prev.URL != "/en/learn/courses/"+course+"/learning/overview" || prev.Title != "Overview" {
		t.Fatalf("previous = %+v, want the learning overview across the kind boundary", prev)
	}
	if next.URL != "" {
		t.Fatalf("next = %+v, want none at the end of the course", next)
	}
}

func TestNeighborsOrderSiblingsByWeightThenSlugLikeTheCatalogSequence(t *testing.T) {
	t.Parallel()
	const course = "accounting-foundations"
	store := content.NewFakeStore([]content.Page{
		{Locale: "en", Course: course, Kind: "learning", Slug: "learning", Path: "learn/courses/" + course + "/learning", Title: "Learning", IsSection: true, Weight: 1},
		{Locale: "en", Course: course, Kind: "learning", Slug: "beta", Path: "learn/courses/" + course + "/learning/beta", Title: "Alpha", Weight: 1},
		{Locale: "en", Course: course, Kind: "learning", Slug: "alpha", Path: "learn/courses/" + course + "/learning/alpha", Title: "Zeta", Weight: 1},
	})
	server := NewServer(Config{Port: 3102}, Deps{Content: store})
	page, ok := store.Lookup("en", "learn/courses/"+course+"/learning/alpha")
	if !ok {
		t.Fatal("alpha must resolve in the store")
	}

	prev, next := server.neighbors("en", page, "", false)
	if prev.URL != "" {
		t.Fatalf("previous = %+v, want none: alpha is first by slug", prev)
	}
	if next.URL != "/en/learn/courses/"+course+"/learning/beta" || next.Title != "Alpha" {
		t.Fatalf("next = %+v, want beta by slug order", next)
	}
}
