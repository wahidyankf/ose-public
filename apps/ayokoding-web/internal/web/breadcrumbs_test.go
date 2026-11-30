package web

import (
	"reflect"
	"testing"
)

func TestBreadcrumbTrailLeavesOutTheCurrentPage(t *testing.T) {
	got := breadcrumbTrail("en", "learn/courses/go-basics/learning/setup")
	want := []crumb{
		{Label: "Home", Href: "/en"},
		{Label: "Browse", Href: "/en/browse", Middle: true},
		{Label: "Learn", Href: "/en/learn", Middle: true},
		{Label: "Courses", Href: "/en/learn/courses", Middle: true},
		{Label: "Go basics", Href: "/en/learn/courses/go-basics", Middle: true},
		{Label: "Learning", Href: "/en/learn/courses/go-basics/learning"},
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("trail = %+v, want %+v", got, want)
	}
}

func TestBreadcrumbTrailOfAPlainPageIsHomeAndBrowse(t *testing.T) {
	got := breadcrumbTrail("en", "about-ayokoding")
	want := []crumb{
		{Label: "Home", Href: "/en"},
		{Label: "Browse", Href: "/en/browse"},
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("trail = %+v, want %+v", got, want)
	}
}

func TestBreadcrumbTrailIsLocalised(t *testing.T) {
	got := breadcrumbTrail("id", "belajar/manusia")
	want := []crumb{
		{Label: "Beranda", Href: "/id"},
		{Label: "Jelajahi", Href: "/id/browse"},
		{Label: "Belajar", Href: "/id/belajar"},
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("trail = %+v, want %+v", got, want)
	}
}
