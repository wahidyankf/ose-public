package content

import (
	"sort"
	"strings"
)

// Node is one authored source of the content tree, addressed by its canonical route path. It is the same record as
// Page: the tree and the catalog share one store, so a lesson, a section, and a generic page resolve the same way.
type Node = Page

// Lookup resolves one canonical route path of a locale. Drafts stay hidden unless ShowDrafts is set. The path must be
// the exact canonical path; no alias, collapsed folder, or hostile segment is a key of the tree.
func (s *FakeStore) Lookup(locale, path string) (Node, bool) {
	for _, node := range s.pages {
		if node.Locale != locale || node.Path != path {
			continue
		}
		if node.Draft && !s.showDrafts {
			return Node{}, false
		}
		return node, true
	}
	return Node{}, false
}

// Children lists the visible direct children of a section or page path, ordered by weight, then title. A nested
// source is a child of its own folder, never of the folder above it.
func (s *FakeStore) Children(locale, path string) []Node {
	var children []Node
	for _, node := range s.pages {
		if node.Locale != locale || node.Path == path || parentPath(node.Path) != path {
			continue
		}
		if node.Draft && !s.showDrafts {
			continue
		}
		children = append(children, node)
	}
	sort.SliceStable(children, func(i, j int) bool {
		if children[i].Weight != children[j].Weight {
			return children[i].Weight < children[j].Weight
		}
		return children[i].Title < children[j].Title
	})
	return children
}

// Searchable lists the pages the search index reads: every visible page of every locale that is not a section, in
// locale and route order. Drafts stay out unless ShowDrafts is set.
func (s *FakeStore) Searchable() []Page {
	var pages []Page
	for _, node := range s.pages {
		if node.IsSection || (node.Draft && !s.showDrafts) {
			continue
		}
		pages = append(pages, node)
	}
	sort.SliceStable(pages, func(i, j int) bool {
		if pages[i].Locale != pages[j].Locale {
			return pages[i].Locale < pages[j].Locale
		}
		return pages[i].Path < pages[j].Path
	})
	return pages
}

// Visible lists the pages of one locale that a reader can reach: every non-section source a draft-free reader sees,
// in weight then title order. The sitemap and the feed read this list, so a page held only by the tree is listed.
func (s *FakeStore) Visible(locale string) []Page {
	var visible []Page
	for _, node := range s.pages {
		if node.Locale != locale || node.IsSection || (node.Draft && !s.showDrafts) {
			continue
		}
		visible = append(visible, node)
	}
	sort.SliceStable(visible, func(i, j int) bool {
		if visible[i].Weight != visible[j].Weight {
			return visible[i].Weight < visible[j].Weight
		}
		return visible[i].Title < visible[j].Title
	})
	return visible
}

// parentPath returns the route path one level above a canonical path; a top-level path has the locale home as parent.
func parentPath(path string) string {
	if index := strings.LastIndex(path, "/"); index >= 0 {
		return path[:index]
	}
	return ""
}
