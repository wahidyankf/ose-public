package web

import (
	"net/http"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// pathSection is one category section of the paths hub or of a category page. Careers lists its arcs, each a group of
// path cards; skills lists its paths as one flat grid of cards. LinkArcs makes each arc heading link to its arc page,
// as the category page does and the hub does not.
type pathSection struct {
	ID        string
	Locale    string
	Heading   string
	Strapline string
	LinkArcs  bool
	// FlatArcs is the category page's shape: no section heading, and each arc heading is a level-two heading, as the old
	// category page renders them. The hub keeps the section heading and level-three arc headings.
	FlatArcs bool
	Arcs     []learnArc
	Cards    []learnCard
	Empty    string
}

// careersSection is the careers category as the hub and the careers category page show it.
func (s *Server) careersSection(locale string, linkArcs bool) pathSection {
	return pathSection{
		ID:        coursepaths.CategoryCareers,
		Locale:    locale,
		Heading:   "Careers",
		Strapline: "A focused core for your goal, then optional depth",
		LinkArcs:  linkArcs,
		Arcs:      s.learnArcs(locale),
		Empty:     "No paths are available in the careers category.",
	}
}

// skillsSection is the skills category as the hub and the skills category page show it.
func (s *Server) skillsSection(locale string) pathSection {
	return pathSection{
		ID:        coursepaths.CategorySkills,
		Locale:    locale,
		Heading:   "Skills",
		Strapline: "Up and running fast, then deeper and deeper",
		Cards:     s.learnSkills(locale),
		Empty:     "No paths are available in the skills category.",
	}
}

// renderPathCategory serves one category page: its heading, and its one section.
func (s *Server) renderPathCategory(writer http.ResponseWriter, request *http.Request, locale, category string) {
	section := s.skillsSection(locale)
	if category == coursepaths.CategoryCareers {
		section = s.careersSection(locale, true)
	}
	// The category page shows the category's own content description under its heading, as the old page does; the
	// strapline stays the fallback for a category with no description.
	if node, ok := s.deps.Content.Lookup(locale, "learn/paths/"+category); ok && node.Description != "" {
		section.Strapline = node.Description
	}
	section.FlatArcs = true
	page := s.baseShell(locale, section.Heading, section.Heading, "/"+locale+"/learn/paths/"+category)
	data := map[string]any{
		"Shell":   page,
		"Title":   section.Heading,
		"Section": section,
		"Sidebar": sidebarFor(s.deps.Content, s.deps.Paths, locale, content.Node{}, page.ResizeLabel),
	}
	s.render(writer, request, "paths-category", data)
}
