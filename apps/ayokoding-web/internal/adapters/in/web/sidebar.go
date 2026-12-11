package web

import (
	"path"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// coursesPath is the section whose children are courses. The sidebar groups them by course category, as the earlier TypeScript site does.
const coursesPath = "learn/courses"

// sidebarItem is one entry of the sidebar tree: a section or page of the locale, with its href. Children are listed
// only for an open item (the current page or one of its ancestors); HasChildren reports a closed branch's children.
// A Group is a course category of the courses section: it has no href and reports how many courses it holds (Count).
type sidebarItem struct {
	Title       string
	Href        string
	Current     bool
	Open        bool
	HasChildren bool
	Group       bool
	Count       int
	Children    []sidebarItem
}

// sidebarView is the sidebar a content page renders: the tree, the active page's slug, and the resize handle label.
type sidebarView struct {
	Items       []sidebarItem
	Active      string
	ResizeLabel string
}

// sidebarFor is the sidebar of a content page: its tree, its active slug, and the resize handle label of its locale.
func sidebarFor(store *content.FakeStore, courses *coursepaths.FakeStore, locale string, node content.Node, resizeLabel string) sidebarView {
	return sidebarView{
		Items:       sidebarTree(store, courses, locale, node.Path),
		Active:      node.Slug,
		ResizeLabel: resizeLabel,
	}
}

// sidebarTree builds the sidebar of one locale for the page at current. The top level lists sections only, as the
// old sidebar does: a loose page is not a section and belongs in the footer. Below it every child is listed, but only
// under an open item, so the page's ancestors show their children and every other branch stays folded.
func sidebarTree(store *content.FakeStore, courses *coursepaths.FakeStore, locale, current string) []sidebarItem {
	items := []sidebarItem{}
	for _, node := range store.Children(locale, "") {
		if !node.IsSection {
			continue
		}
		items = append(items, sidebarItemFor(store, courses, locale, node, current))
	}
	return items
}

// mobileNavTree builds the drawer's tree of one locale: every top-level page, sections and loose pages alike, in the
// store's order, as the old drawer's tree lists them (P6S-03). Only the open branches show their children, as in the
// sidebar. The desktop sidebar keeps sidebarTree's section-only top level.
func mobileNavTree(store *content.FakeStore, courses *coursepaths.FakeStore, locale string) []sidebarItem {
	items := []sidebarItem{}
	// Without a content store (the catalog is unavailable) the drawer has no tree, and the shell still renders.
	if store == nil {
		return items
	}
	for _, node := range store.Children(locale, "") {
		items = append(items, sidebarItemFor(store, courses, locale, node, ""))
	}
	return items
}

func sidebarLevel(store *content.FakeStore, courses *coursepaths.FakeStore, locale, parent, current string) []sidebarItem {
	children := store.Children(locale, parent)
	items := make([]sidebarItem, 0, len(children))
	for _, node := range children {
		items = append(items, sidebarItemFor(store, courses, locale, node, current))
	}
	return items
}

func sidebarItemFor(store *content.FakeStore, courses *coursepaths.FakeStore, locale string, node content.Node, current string) sidebarItem {
	item := sidebarItem{
		Title:       node.Title,
		Href:        "/" + locale + "/" + node.Path,
		Current:     current == node.Path,
		Open:        current == node.Path || strings.HasPrefix(current, node.Path+"/"),
		HasChildren: len(store.Children(locale, node.Path)) > 0,
	}
	if item.Open && item.HasChildren {
		if node.Path == coursesPath {
			item.Children = courseGroups(store, courses, locale, current)
		} else {
			item.Children = sidebarLevel(store, courses, locale, node.Path, current)
		}
	}
	return item
}

// courseCategoryLabel is one course category of the old taxonomy (COURSE_CATEGORIES) with its label in each locale.
type courseCategoryLabel struct {
	id        string
	english   string
	indonesia string
}

// courseCategoryLabels lists the taxonomy in its display order; a course group appears in this order.
func courseCategoryLabels() []courseCategoryLabel {
	return []courseCategoryLabel{
		{"tools-and-practices", "Tools and practices", "Alat dan praktik"},
		{"programming-languages", "Programming languages", "Bahasa pemrograman"},
		{"computer-science", "Computer science", "Ilmu komputer"},
		{"application-development", "Application development", "Pengembangan aplikasi"},
		{"data-and-databases", "Data and databases", "Data dan basis data"},
		{"systems-and-networking", "Systems and networking", "Sistem dan jaringan"},
		{"architecture-and-distributed-systems", "Architecture and distributed systems", "Arsitektur dan sistem terdistribusi"},
		{"infrastructure-and-operations", "Infrastructure and operations", "Infrastruktur dan operasi"},
		{"security", "Security", "Keamanan"},
		{"ai-engineering", "AI engineering", "Rekayasa AI"},
		{"product-and-leadership", "Product and leadership", "Produk dan kepemimpinan"},
		{"interview-preparation", "Interview preparation", "Persiapan wawancara"},
		{"accounting", "Accounting", "Akuntansi"},
		{"erp-systems", "ERP systems", "Sistem ERP"},
	}
}

// courseGroups groups the courses of the courses section by category. A course with no category in the taxonomy falls
// into a final "Other courses" group.
func courseGroups(store *content.FakeStore, courses *coursepaths.FakeStore, locale, current string) []sidebarItem {
	byCategory := map[string][]sidebarItem{}
	other := []sidebarItem{}
	for _, node := range store.Children(locale, coursesPath) {
		item := sidebarItemFor(store, courses, locale, node, current)
		if category := courseCategoryOf(courses, node); knownCourseCategory(category) {
			byCategory[category] = append(byCategory[category], item)
		} else {
			other = append(other, item)
		}
	}
	groups := []sidebarItem{}
	for _, category := range courseCategoryLabels() {
		if items := byCategory[category.id]; len(items) > 0 {
			groups = append(groups, courseGroup(localisedLabel(locale, category.english, category.indonesia), items))
		}
	}
	if len(other) > 0 {
		groups = append(groups, courseGroup(localisedLabel(locale, "Other courses", "Kursus lainnya"), other))
	}
	return groups
}

// courseGroup is one category group. It lists its courses only while one of them is open (the current page's branch).
func courseGroup(title string, items []sidebarItem) sidebarItem {
	group := sidebarItem{Title: title, Group: true, HasChildren: true, Count: len(items)}
	for _, item := range items {
		if item.Open {
			group.Open = true
			group.Children = items
		}
	}
	return group
}

// courseCategoryOf is the category of a course node: the course's own category, found by its node's course id (or its
// folder name when the node names no course). A node with no known course has no category.
func courseCategoryOf(courses *coursepaths.FakeStore, node content.Node) string {
	if courses == nil {
		return ""
	}
	id := node.Course
	if id == "" {
		id = path.Base(node.Path)
	}
	course, ok := courses.Course(id)
	if !ok {
		return ""
	}
	return course.Category
}

// knownCourseCategory reports whether id is a category of the old taxonomy.
func knownCourseCategory(id string) bool {
	for _, category := range courseCategoryLabels() {
		if category.id == id {
			return true
		}
	}
	return false
}

func localisedLabel(locale, english, indonesian string) string {
	if locale == "id" {
		return indonesian
	}
	return english
}
