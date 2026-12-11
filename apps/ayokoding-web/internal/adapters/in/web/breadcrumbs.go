package web

import (
	"strings"
	"unicode"
	"unicode/utf8"
)

// maxOpenTrail is the longest trail shown in full; a longer trail marks its middle crumbs for collapsing.
const maxOpenTrail = 3

// crumb is one visible breadcrumb of a content page: its label, its href, and whether a phone collapses it (every
// crumb between the first and the last is hidden below the sm breakpoint once the trail has more than three).
type crumb struct {
	Label   string
	Href    string
	Middle  bool
	Current bool
}

// breadcrumbPathTrail is the trail of a lesson opened with a learning path in context (?path=). As the earlier TypeScript site's
// resolveEffectiveSegments does, it replaces Browse and the folders with Learn and the path title, and it keeps the
// current page as the last crumb, rendered as a non-link (showCurrent). Learn is the locale's navLearn label.
func breadcrumbPathTrail(locale, pathID, pathTitle, pageTitle string) []crumb {
	home, learn := labelHomeEN, "Learn"
	if locale == "id" {
		home, learn = labelHomeID, "Belajar"
	}
	trail := []crumb{
		{Label: home, Href: "/" + locale},
		{Label: learn, Href: "/" + locale + "/browse"},
		{Label: pathTitle, Href: "/" + locale + "/learn/paths/" + pathID},
		{Label: pageTitle, Current: true},
	}
	for index := 1; index < len(trail)-1; index++ {
		trail[index].Middle = true
	}
	return trail
}

// browseTrail is the trail of the browse page: Home as a link, then Browse as the current page, which is not a link
// (the old browse index's breadcrumb with showCurrent).
func browseTrail(locale string) []crumb {
	home, browse := labelHomeEN, labelBrowseEN
	if locale == "id" {
		home, browse = labelHomeID, labelBrowseID
	}
	return []crumb{
		{Label: home, Href: "/" + locale},
		{Label: browse, Current: true},
	}
}

// breadcrumbTrail is the trail of a content page at slug, without the current page, which the title already shows.
// It is Home, Browse, and then each folder of the slug, labelled from the folder name as the earlier TypeScript site labels it.
func breadcrumbTrail(locale, slug string) []crumb {
	home, browse := labelHomeEN, labelBrowseEN
	if locale == "id" {
		home, browse = labelHomeID, labelBrowseID
	}
	trail := []crumb{
		{Label: home, Href: "/" + locale},
		{Label: browse, Href: "/" + locale + "/browse"},
	}
	parts := strings.Split(slug, "/")
	for index := range len(parts) - 1 {
		if parts[index] == "" {
			continue
		}
		trail = append(trail, crumb{
			Label: folderLabel(parts[index]),
			Href:  "/" + locale + "/" + strings.Join(parts[:index+1], "/"),
		})
	}
	if len(trail) > maxOpenTrail {
		for index := 1; index < len(trail)-1; index++ {
			trail[index].Middle = true
		}
	}
	return trail
}

// folderLabel titles a folder name: its first letter capitalised, and its hyphens read as spaces.
func folderLabel(part string) string {
	first, size := utf8.DecodeRuneInString(part)
	return string(unicode.ToUpper(first)) + strings.ReplaceAll(part[size:], "-", " ")
}
