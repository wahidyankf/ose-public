package web

import (
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// sidebarStore is a locale with two top-level sections, a loose top-level page, and a nested course under learn.
func sidebarStore() *content.FakeStore {
	return content.NewFakeStore([]content.Page{
		{Locale: "en", Path: "learn", Title: "Learn", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses", Title: "Courses", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics", Title: "Go Basics", IsSection: true, Weight: 1},
		{Locale: "en", Path: "learn/courses/go-basics/setup", Title: "Setup", Course: "go-basics", Slug: "setup", Weight: 1},
		{Locale: "en", Path: "learn/courses/accounting-basics", Title: "Accounting Basics", IsSection: true, Weight: 2},
		{Locale: "en", Path: "learn/paths", Title: "Paths", IsSection: true, Weight: 2},
		{Locale: "en", Path: "learn/paths/careers", Title: "Careers", IsSection: true, Weight: 1},
		{Locale: "en", Path: "tools", Title: "Tools", IsSection: true, Weight: 2},
		{Locale: "en", Path: "about", Title: "About", Weight: 3},
	})
}

// sidebarCourses assigns the courses of sidebarStore to their categories: go-basics to programming languages (the
// second group of the old taxonomy) and accounting-basics to accounting (the thirteenth).
func sidebarCourses() *coursepaths.FakeStore {
	return coursepaths.NewFakeStore(nil, []coursepaths.Course{
		{ID: "go-basics", Title: "Go Basics", Category: "programming-languages"},
		{ID: "accounting-basics", Title: "Accounting Basics", Category: "accounting"},
	}, nil)
}

func TestSidebarListsOnlyTheTopLevelSections(t *testing.T) {
	t.Parallel()
	items := sidebarTree(sidebarStore(), sidebarCourses(), "en", "learn/courses/go-basics/setup")
	titles := []string{}
	for _, item := range items {
		titles = append(titles, item.Title)
	}
	if len(titles) != 2 || titles[0] != "Learn" || titles[1] != "Tools" {
		t.Fatalf("top level = %v, want [Learn Tools] (the loose About page is not a section)", titles)
	}
}

func TestSidebarOpensTheAncestorsOfTheCurrentPage(t *testing.T) {
	t.Parallel()
	learn := sidebarTree(sidebarStore(), sidebarCourses(), "en", "learn/courses/go-basics/setup")[0]
	if !learn.Open || learn.Current {
		t.Fatalf("learn: open=%t current=%t, want an open ancestor that is not current", learn.Open, learn.Current)
	}
	if len(learn.Children) == 0 {
		t.Fatal("learn is an ancestor, so its children must be listed")
	}
	courses := learn.Children[0]
	if courses.Title != "Courses" || !courses.Open || len(courses.Children) != 2 {
		t.Fatalf("courses = %+v, want an open ancestor listing its two category groups", courses)
	}
	programming := courses.Children[0]
	if !programming.Group || !programming.Open || len(programming.Children) != 1 {
		t.Fatalf("programming group = %+v, want an open group listing its one course", programming)
	}
	checkOpenCourse(t, programming.Children[0])
}

// checkOpenCourse checks the go basics course node: an open ancestor whose one lesson is the current page.
func checkOpenCourse(t *testing.T, goBasics sidebarItem) {
	t.Helper()
	if !goBasics.Open || len(goBasics.Children) != 1 {
		t.Fatalf("go basics = %+v, want an open ancestor listing its lesson", goBasics)
	}
	setup := goBasics.Children[0]
	if setup.Title != "Setup" || !setup.Current || setup.Href != "/en/learn/courses/go-basics/setup" {
		t.Fatalf("setup = %+v, want the current page at its canonical href", setup)
	}
}

// TestSidebarGroupsCoursesByCategory locks the earlier TypeScript site's course groups (CourseCategoryGroups): one group per category in
// the taxonomy's order, a group reports its course count, and only the group holding the current page lists its courses.
func TestSidebarGroupsCoursesByCategory(t *testing.T) {
	t.Parallel()
	courses := sidebarTree(sidebarStore(), sidebarCourses(), "en", "learn/courses/go-basics/setup")[0].Children[0]
	if len(courses.Children) != 2 {
		t.Fatalf("courses groups = %d, want 2", len(courses.Children))
	}
	accounting := courses.Children[1]
	if accounting.Title != "Accounting" || accounting.Count != 1 || accounting.Open || len(accounting.Children) != 0 {
		t.Fatalf("accounting group = %+v, want a closed group of one course that lists nothing", accounting)
	}
	if programming := courses.Children[0]; programming.Title != "Programming languages" || programming.Count != 1 {
		t.Fatalf("programming group = %+v, want the old label and its count", programming)
	}
}

// TestSidebarCoursesWithoutACategoryFallIntoOtherCourses keeps a course with no known category visible, in the last group.
func TestSidebarCoursesWithoutACategoryFallIntoOtherCourses(t *testing.T) {
	t.Parallel()
	uncategorised := coursepaths.NewFakeStore(nil, []coursepaths.Course{
		{ID: "go-basics", Title: "Go Basics", Category: "fundamentals"},
	}, nil)
	courses := sidebarTree(sidebarStore(), uncategorised, "en", "learn/courses/go-basics/setup")[0].Children[0]
	last := courses.Children[len(courses.Children)-1]
	if last.Title != "Other courses" || last.Count != 2 {
		t.Fatalf("last group = %+v, want Other courses holding the two courses with no known category", last)
	}
}

func TestSidebarKeepsClosedBranchesFolded(t *testing.T) {
	t.Parallel()
	learn := sidebarTree(sidebarStore(), sidebarCourses(), "en", "learn/courses/go-basics/setup")[0]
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
	tools := sidebarTree(sidebarStore(), sidebarCourses(), "en", "learn/courses/go-basics/setup")[1]
	if tools.Open || tools.HasChildren {
		t.Fatalf("tools = %+v, want a closed leaf section", tools)
	}
}

func TestSidebarAnswersNoItemsForAnUnknownLocale(t *testing.T) {
	t.Parallel()
	if items := sidebarTree(sidebarStore(), sidebarCourses(), "id", "learn"); len(items) != 0 {
		t.Fatalf("unknown locale items = %d, want none", len(items))
	}
}

func TestLocalisedLabelFollowsTheLocale(t *testing.T) {
	t.Parallel()
	if got := localisedLabel("id", "Other courses", "Kursus lainnya"); got != "Kursus lainnya" {
		t.Fatalf("id label = %q, want the Indonesian text", got)
	}
	if got := localisedLabel("en", "Other courses", "Kursus lainnya"); got != "Other courses" {
		t.Fatalf("en label = %q, want the English text", got)
	}
}

func TestCourseCategoryOfIsEmptyWithoutACourseStore(t *testing.T) {
	t.Parallel()
	if got := courseCategoryOf(nil, content.Node{Path: "learn/courses/go-basics"}); got != "" {
		t.Fatalf("category without a course store = %q, want empty", got)
	}
}

// TestMobileNavTreeIsEmptyWithoutAContentStore proves the drawer tree is empty when the catalog is unavailable, so the
// generic 500 page can still render its shell (D28).
func TestMobileNavTreeIsEmptyWithoutAContentStore(t *testing.T) {
	t.Parallel()
	if items := mobileNavTree(nil, nil, "en"); len(items) != 0 {
		t.Fatalf("nav tree without a content store = %d items, want none", len(items))
	}
}

// TestMobileNavTreeListsLoosePagesWithSections proves the drawer's tree lists every top-level page in weight order, as
// the old drawer's tree does (P6S-03). The desktop sidebar keeps its section-only top level.
func TestMobileNavTreeListsLoosePagesWithSections(t *testing.T) {
	t.Parallel()
	items := mobileNavTree(sidebarStore(), sidebarCourses(), "en")
	var titles []string
	for _, item := range items {
		titles = append(titles, item.Title)
	}
	if got, want := strings.Join(titles, "|"), "Learn|Tools|About"; got != want {
		t.Fatalf("mobile nav tree titles = %q, want %q", got, want)
	}
	if last := items[len(items)-1]; last.HasChildren {
		t.Fatal("the loose About page must be a leaf in the drawer tree")
	}
}
