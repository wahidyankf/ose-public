package web

import (
	"strings"
	"unicode"
	"unicode/utf8"
)

// crumb is one visible breadcrumb of a content page: its label, its href, and whether a phone collapses it (every
// crumb between the first and the last is hidden below the sm breakpoint once the trail has more than three).
type crumb struct {
	Label  string
	Href   string
	Middle bool
}

// breadcrumbTrail is the trail of a content page at slug, without the current page, which the title already shows.
// It is Home, Browse, and then each folder of the slug, labelled from the folder name as the old app labels it.
func breadcrumbTrail(locale, slug string) []crumb {
	home, browse := "Home", "Browse"
	if locale == "id" {
		home, browse = "Beranda", "Jelajahi"
	}
	trail := []crumb{
		{Label: home, Href: "/" + locale},
		{Label: browse, Href: "/" + locale + "/browse"},
	}
	parts := strings.Split(slug, "/")
	for index := 0; index < len(parts)-1; index++ {
		if parts[index] == "" {
			continue
		}
		trail = append(trail, crumb{
			Label: folderLabel(parts[index]),
			Href:  "/" + locale + "/" + strings.Join(parts[:index+1], "/"),
		})
	}
	if len(trail) > 3 {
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
