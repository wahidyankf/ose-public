package web

import "github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/coursepaths"

// syllabusCourse is one course row of a path's syllabus. Its estimate and format are already in the page's locale.
type syllabusCourse struct {
	Position    int
	ID          string
	Href        string
	Title       string
	Format      string
	Estimate    string
	Outline     bool
	OutlineText string
}

// syllabusPhase is one phase of a path's syllabus. Core phases carry a number; extension phases do not.
type syllabusPhase struct {
	Number  int
	Name    string
	Courses []syllabusCourse
}

// syllabusView is a path's syllabus: its core phases, then its optional extensions.
type syllabusView struct {
	Core       []syllabusPhase
	Extensions []syllabusPhase
}

// syllabusFor builds a path's syllabus. Core phases are numbered from one; course positions run on across core and
// extension phases in path order, as the old roadmap numbers them.
func (s *Server) syllabusFor(locale string, path coursepaths.LearningPath) syllabusView {
	id := locale == "id"
	var view syllabusView
	position := 0
	coreNumber := 0
	for _, phase := range path.Phases {
		built := syllabusPhase{Name: phase.Name}
		for _, courseID := range phase.Courses {
			position++
			row := syllabusCourse{Position: position, ID: courseID, Title: courseID, Href: "/" + locale + "/learn/courses/" + courseID}
			if course, ok := s.deps.Paths.Course(courseID); ok {
				row.Title = course.Title
				row.Format = courseFormatLabel(id, course.Format)
				row.Estimate = courseEstimate(id, course)
				row.Outline = course.Outline
				row.OutlineText = outlineBadge(id)
			}
			built.Courses = append(built.Courses, row)
		}
		if phase.Kind == "extension" {
			view.Extensions = append(view.Extensions, built)
			continue
		}
		coreNumber++
		built.Number = coreNumber
		view.Core = append(view.Core, built)
	}
	return view
}
