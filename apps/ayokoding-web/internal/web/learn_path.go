package web

import (
	"fmt"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/coursepaths"
)

// syllabusCourse is one course row of a path's syllabus. Its estimate and format are already in the page's locale.
// Status is the row's initial progress state, which is not started until the reader has progress to show.
type syllabusCourse struct {
	Position    int
	ID          string
	Href        string
	Title       string
	Format      string
	Estimate    string
	Outline     bool
	OutlineText string
	Status      string
}

// syllabusPhase is one phase of a path's syllabus. Core phases carry a number; extension phases do not. Progress and
// Count are the phase's initial progress line and its course count, in the page's locale.
type syllabusPhase struct {
	Number   int
	Name     string
	Courses  []syllabusCourse
	Count    string
	Progress string
}

// syllabusView is a path's syllabus: its core phases, then its optional extensions, plus the core heading and the
// start card that sit above it.
type syllabusView struct {
	Core         []syllabusPhase
	Extensions   []syllabusPhase
	Start        *syllabusCourse
	StartLabel   string
	CoreHeading  string
	CoreProgress string
}

// syllabusFor builds a path's syllabus. Core phases are numbered from one; course positions run on across core and
// extension phases in path order, as the old roadmap numbers them.
func (s *Server) syllabusFor(locale string, path coursepaths.LearningPath) syllabusView {
	id := locale == "id"
	var view syllabusView
	position := 0
	coreNumber := 0
	coreCourses := 0
	var coreHours float64
	for _, phase := range path.Phases {
		built := syllabusPhase{Name: phase.Name}
		for _, courseID := range phase.Courses {
			position++
			row := syllabusCourse{
				Position: position,
				ID:       courseID,
				Title:    courseID,
				Href:     "/" + locale + "/learn/courses/" + courseID,
				Status:   localisedLabel(locale, "Not started", "Belum dimulai"),
			}
			if course, ok := s.deps.Paths.Course(courseID); ok {
				row.Title = course.Title
				row.Format = courseFormatLabel(id, course.Format)
				row.Estimate = courseEstimate(id, course)
				row.Outline = course.Outline
				row.OutlineText = outlineBadge(id)
				if phase.Kind != "extension" && !course.Outline {
					coreHours += course.Hours
				}
			}
			built.Courses = append(built.Courses, row)
		}
		built.Count = courseCountLabel(id, len(built.Courses))
		built.Progress = progressLabel(id, len(built.Courses), "done", "selesai")
		if phase.Kind == "extension" {
			view.Extensions = append(view.Extensions, built)
			continue
		}
		coreNumber++
		coreCourses += len(built.Courses)
		built.Number = coreNumber
		view.Core = append(view.Core, built)
	}
	view.CoreHeading = coreHeadingLabel(id, coreNumber, coreHours)
	view.CoreProgress = progressLabel(id, coreCourses, "core courses done", "kursus inti selesai")
	if len(view.Core) > 0 && len(view.Core[0].Courses) > 0 {
		view.Start = &view.Core[0].Courses[0]
		view.StartLabel = localisedLabel(locale, "Start: ", "Mulai: ") + view.Start.Title
	}
	return view
}

// courseCountLabel is the course count of a phase or extension in the locale, singular for one course.
func courseCountLabel(id bool, count int) string {
	switch {
	case id:
		return fmt.Sprintf("%d kursus", count)
	case count == 1:
		return "1 course"
	default:
		return fmt.Sprintf("%d courses", count)
	}
}

// progressLabel is the zero-progress line for a count of courses: "0 of N done" in the locale's words.
func progressLabel(id bool, total int, english, indonesian string) string {
	if id {
		return fmt.Sprintf("0 dari %d %s", total, indonesian)
	}
	return fmt.Sprintf("0 of %d %s", total, english)
}

// coreHeadingLabel is the core heading: the phase count, then the core hours when the courses carry estimates.
func coreHeadingLabel(id bool, phases int, hours float64) string {
	var heading string
	switch {
	case id && phases == 1:
		heading = "Jalur inti · 1 fase"
	case id:
		heading = fmt.Sprintf("Jalur inti · %d fase", phases)
	case phases == 1:
		heading = "Core path · 1 phase"
	default:
		heading = fmt.Sprintf("Core path · %d phases", phases)
	}
	if hours > 0 {
		heading += " · " + learnAbout(id, formatHours(hours))
	}
	return heading
}
