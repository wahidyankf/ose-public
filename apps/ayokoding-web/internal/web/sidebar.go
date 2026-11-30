package web

import (
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/content"
)

// sidebarItem is one entry of the sidebar tree: a section or page of the locale, with its href. Children are listed
// only for an open item (the current page or one of its ancestors); HasChildren reports a closed branch's children.
type sidebarItem struct {
	Title       string
	Href        string
	Current     bool
	Open        bool
	HasChildren bool
	Children    []sidebarItem
}

// sidebarView is the sidebar a content page renders: the tree, the active page's slug, and the resize handle label.
type sidebarView struct {
	Items       []sidebarItem
	Active      string
	ResizeLabel string
}

// sidebarFor is the sidebar of a content page: its tree, its active slug, and the resize handle label of its locale.
func sidebarFor(store *content.FakeStore, locale string, node content.Node, resizeLabel string) sidebarView {
	return sidebarView{
		Items:       sidebarTree(store, locale, node.Path),
		Active:      node.Slug,
		ResizeLabel: resizeLabel,
	}
}

// sidebarTree builds the sidebar of one locale for the page at current. The top level lists sections only, as the
// old sidebar does: a loose page is not a section and belongs in the footer. Below it every child is listed, but only
// under an open item, so the page's ancestors show their children and every other branch stays folded.
func sidebarTree(store *content.FakeStore, locale, current string) []sidebarItem {
	return sidebarLevel(store, locale, "", current, true)
}

func sidebarLevel(store *content.FakeStore, locale, parent, current string, topLevel bool) []sidebarItem {
	items := []sidebarItem{}
	for _, node := range store.Children(locale, parent) {
		if topLevel && !node.IsSection {
			continue
		}
		item := sidebarItem{
			Title:       node.Title,
			Href:        "/" + locale + "/" + node.Path,
			Current:     current == node.Path,
			Open:        current == node.Path || strings.HasPrefix(current, node.Path+"/"),
			HasChildren: len(store.Children(locale, node.Path)) > 0,
		}
		if item.Open && item.HasChildren {
			item.Children = sidebarLevel(store, locale, node.Path, current, false)
		}
		items = append(items, item)
	}
	return items
}
