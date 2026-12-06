package glue

import (
	"regexp"
	"strings"
)

// The sidebar tooltip scenario of S-02 (AYB-106). The desktop sidebar clips a long label silently, so each tree link
// carries its full label as its title. The steps read the served sidebar markup: the tooltip equals the visible label,
// and no label attribute replaces the link's own text as its accessible name.

var (
	sidebarRegion    = regexp.MustCompile(`(?s)<aside data-sidebar-nav.*?</aside>`)
	sidebarLinkMatch = regexp.MustCompile(`<a ([^>]*)>([^<]*)</a>`)
)

// sidebarTreeLinks returns the attributes and the visible label of every link in the served sidebar.
func (w *World) sidebarTreeLinks() ([][2]string, error) {
	if err := w.mustStatus(200); err != nil {
		return nil, err
	}
	region := sidebarRegion.FindString(w.body)
	if region == "" {
		return nil, fail("the page has no sidebar (body %.300q)", w.body)
	}
	matches := sidebarLinkMatch.FindAllStringSubmatch(region, -1)
	if len(matches) <= 2 {
		return nil, fail("the sidebar holds %d links, want the course tree", len(matches))
	}
	links := make([][2]string, 0, len(matches))
	for _, match := range matches {
		links = append(links, [2]string{match[1], match[2]})
	}
	return links, nil
}

// StepEverySidebarLinkShowsFullLabelAsTooltip checks each sidebar link carries its visible label as its title.
func (w *World) StepEverySidebarLinkShowsFullLabelAsTooltip() error {
	links, err := w.sidebarTreeLinks()
	if err != nil {
		return err
	}
	for _, link := range links {
		if !strings.Contains(link[0], ` title="`+link[1]+`"`) {
			return fail("sidebar link %q has no tooltip of its full label (attributes %q)", link[1], link[0])
		}
	}
	return nil
}

// StepSidebarLinkAccessibleNameIsLabelAlone checks no label attribute replaces the visible label as a link's name.
func (w *World) StepSidebarLinkAccessibleNameIsLabelAlone() error {
	links, err := w.sidebarTreeLinks()
	if err != nil {
		return err
	}
	for _, link := range links {
		if strings.Contains(link[0], "aria-label") || strings.Contains(link[0], "aria-labelledby") {
			return fail("sidebar link %q names itself by an attribute (attributes %q)", link[1], link[0])
		}
	}
	return nil
}
