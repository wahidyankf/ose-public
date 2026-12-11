package web

import (
	"net/http"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// arcCourse is one course of a single-role arc's first phase, numbered from one in path order.
type arcCourse struct {
	Position int
	Title    string
}

// arcRole is one role on an arc landing: its card, and, for an arc with one role, the preview of that role's first
// phase. The preview's labels are already in the page's locale.
type arcRole struct {
	Card       learnCard
	Single     bool
	StartsWith string
	PhaseLabel string
	Phase      string
	Courses    []arcCourse
}

// arcRoles lists the careers paths of one arc in path order. An arc with one role also previews that role's first
// phase, so the lone card never reads as a stub.
func (s *Server) arcRoles(locale, arc string) []arcRole {
	var paths []coursepaths.LearningPath
	for _, path := range s.deps.Paths.Paths() {
		if path.Category == coursepaths.CategoryCareers && path.Arc == arc {
			paths = append(paths, path)
		}
	}
	roles := make([]arcRole, 0, len(paths))
	for _, path := range paths {
		role := arcRole{Card: s.learnCardFor(locale, path)}
		if len(paths) == 1 && len(path.Phases) > 0 {
			first := path.Phases[0]
			role.Single = true
			role.StartsWith = localisedLabel(locale, "Starts with", "Dimulai dengan")
			role.PhaseLabel = localisedLabel(locale, "Phase", "Fase")
			role.Phase = first.Name
			for index, courseID := range first.Courses {
				title := humanizeSlug(courseID)
				if course, ok := s.deps.Paths.Course(courseID); ok {
					title = course.Title
				}
				role.Courses = append(role.Courses, arcCourse{Position: index + 1, Title: title})
			}
		}
		roles = append(roles, role)
	}
	return roles
}

// renderArcLanding serves one careers arc: its title and description from its content page, and its roles.
func (s *Server) renderArcLanding(writer http.ResponseWriter, request *http.Request, locale, arc string) {
	title := s.arcTitle(locale, arc)
	description := ""
	node, ok := s.deps.Content.Lookup(locale, "learn/paths/careers/"+arc)
	if ok {
		description = node.Description
	} else {
		node = content.Page{Path: "learn/paths/careers/" + arc, Slug: arc}
	}
	page := s.baseShell(locale, title, description, "/"+locale+"/learn/paths/careers/"+arc)
	data := map[string]any{
		"Shell":       page,
		"Title":       title,
		"Description": description,
		"Arc":         arc,
		"Roles":       s.arcRoles(locale, arc),
		"Sidebar":     sidebarFor(s.deps.Content, s.deps.Paths, locale, node, page.ResizeLabel),
	}
	s.render(writer, request, "paths-arc", data)
}
