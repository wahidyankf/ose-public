package web

import (
	"reflect"
	"testing"
)

func TestBreadcrumbTrailLeavesOutTheCurrentPage(t *testing.T) {
	t.Parallel()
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
	t.Parallel()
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
	t.Parallel()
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

// TestBreadcrumbPathTrailShowsThePathAndTheCurrentPage locks the path-context trail of a lesson opened with ?path=: the old
// breadcrumb collapses to Home, Learn, the path title, and the current page (showCurrent, resolveEffectiveSegments).
func TestBreadcrumbPathTrailShowsThePathAndTheCurrentPage(t *testing.T) {
	t.Parallel()
	got := breadcrumbPathTrail("en", "backend-id", "Backend", "Hello World")
	want := []crumb{
		{Label: "Home", Href: "/en"},
		{Label: "Learn", Href: "/en/browse", Middle: true},
		{Label: "Backend", Href: "/en/learn/paths/backend-id", Middle: true},
		{Label: "Hello World", Current: true},
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("path trail = %+v, want %+v", got, want)
	}
}

func TestBreadcrumbPathTrailIsLocalised(t *testing.T) {
	t.Parallel()
	got := breadcrumbPathTrail("id", "backend-id", "Backend", "Halo Dunia")
	if got[0].Label != "Beranda" || got[1].Label != "Belajar" {
		t.Fatalf("path trail labels = %q, %q, want Beranda, Belajar", got[0].Label, got[1].Label)
	}
}

func TestBreadcrumbTrailSkipsEmptyFolders(t *testing.T) {
	t.Parallel()
	got := breadcrumbTrail("en", "learn//setup/page")
	want := []crumb{
		{Label: "Home", Href: "/en"},
		{Label: "Browse", Href: "/en/browse", Middle: true},
		{Label: "Learn", Href: "/en/learn", Middle: true},
		{Label: "Setup", Href: "/en/learn//setup"},
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("trail = %+v, want %+v", got, want)
	}
}

// TestBrowseTrailIsHomeAndTheCurrentBrowsePage locks the browse page's trail: Home as a link, then Browse as the
// current page, which is not a link (the old BrowseIndex breadcrumb with showCurrent).
func TestBrowseTrailIsHomeAndTheCurrentBrowsePage(t *testing.T) {
	t.Parallel()
	got := browseTrail("en")
	want := []crumb{
		{Label: "Home", Href: "/en"},
		{Label: "Browse", Current: true},
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("trail = %+v, want %+v", got, want)
	}
}

// TestBrowseTrailIsLocalised keeps the Indonesian labels of the browse trail.
func TestBrowseTrailIsLocalised(t *testing.T) {
	t.Parallel()
	got := browseTrail("id")
	want := []crumb{
		{Label: "Beranda", Href: "/id"},
		{Label: "Jelajahi", Current: true},
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("trail = %+v, want %+v", got, want)
	}
}
