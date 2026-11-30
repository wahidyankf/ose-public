package web

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/content"
)

func TestNeighborsCarryTheTitleOfEachLessonTheyLink(t *testing.T) {
	store := content.NewFakeStore([]content.Page{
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
