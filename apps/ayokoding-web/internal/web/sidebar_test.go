package web

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/content"
)

// sidebarStore is a locale with two top-level sections, a loose top-level page, and a nested course under learn.
func sidebarStore() *content.FakeStore {
	return content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn", Title: "Learn", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses", Title: "Courses", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics", Title: "Go Basics", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics/setup", Title: "Setup", Course: "go-basics", Slug: "setup", Weight: 1},
		{Locale: "en", Path: "learn/paths", Title: "Paths", IsSection: true, Weight: 2},
		{Locale: "en", Path: "learn/paths/careers", Title: "Careers", IsSection: true, Weight: 1},
		{Locale: "en", Path: "tools", Title: "Tools", IsSection: true, Weight: 2},
		{Locale: "en", Path: "about", Title: "About", Weight: 3},
	})
}

func TestSidebarListsOnlyTheTopLevelSections(t *testing.T) {
	items := sidebarTree(sidebarStore(), "en", "learn/courses/go-basics/setup")
	titles := []string{}
	for _, item := range items {
		titles = append(titles, item.Title)
	}
	if len(titles) != 2 || titles[0] != "Learn" || titles[1] != "Tools" {
		t.Fatalf("top level = %v, want [Learn Tools] (the loose About page is not a section)", titles)
	}
}

func TestSidebarOpensTheAncestorsOfTheCurrentPage(t *testing.T) {
	learn := sidebarTree(sidebarStore(), "en", "learn/courses/go-basics/setup")[0]
	if !learn.Open || learn.Current {
		t.Fatalf("learn: open=%t current=%t, want an open ancestor that is not current", learn.Open, learn.Current)
	}
	if len(learn.Children) == 0 {
		t.Fatal("learn is an ancestor, so its children must be listed")
	}
	courses := learn.Children[0]
	if courses.Title != "Courses" || !courses.Open || len(courses.Children) != 1 {
		t.Fatalf("courses = %+v, want an open ancestor with one listed child", courses)
	}
	goBasics := courses.Children[0]
	if !goBasics.Open || len(goBasics.Children) != 1 {
		t.Fatalf("go basics = %+v, want an open ancestor listing its lesson", goBasics)
	}
	setup := goBasics.Children[0]
	if setup.Title != "Setup" || !setup.Current || setup.Href != "/en/learn/courses/go-basics/setup" {
		t.Fatalf("setup = %+v, want the current page at its canonical href", setup)
	}
}

func TestSidebarKeepsClosedBranchesFolded(t *testing.T) {
	learn := sidebarTree(sidebarStore(), "en", "learn/courses/go-basics/setup")[0]
	var paths *sidebarItem
	for index := range learn.Children {
		if learn.Children[index].Title == "Paths" {
			paths = &learn.Children[index]
		}
	}
	if paths == nil {
		t.Fatal("paths is a child of learn and must be listed")
	}
	if paths.Open || len(paths.Children) != 0 || !paths.HasChildren {
		t.Fatalf("paths = %+v, want a closed branch that reports children without listing them", paths)
	}
	tools := sidebarTree(sidebarStore(), "en", "learn/courses/go-basics/setup")[1]
	if tools.Open || tools.HasChildren {
		t.Fatalf("tools = %+v, want a closed leaf section", tools)
	}
}

func TestSidebarAnswersNoItemsForAnUnknownLocale(t *testing.T) {
	if items := sidebarTree(sidebarStore(), "id", "learn"); len(items) != 0 {
		t.Fatalf("unknown locale items = %d, want none", len(items))
	}
}
