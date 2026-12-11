package web

import (
	"fmt"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// statusLabels are a syllabus row's three state labels in the page's locale. The progress script shows the label the
// reader's stored progress earns; the server renders the not-started label, which every reader sees first (AYB-064).
type statusLabels struct {
	NotStarted string
	InProgress string
	Done       string
}

// syllabusCourse is one course row of a path's syllabus. Its estimate and format are already in the page's locale.
// Status is the row's initial progress state, which is not started until the reader has progress to show. Keys is the
// course's page-key list, the same set the course landing lists, which the progress script counts the reader's
// completed pages against.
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
	Keys        string
	Labels      statusLabels
}

// syllabusPhase is one phase of a path's syllabus. Core phases carry a number and a "Phase n · name" title, and their
// two outcome sentences. Progress and Count are the phase's initial progress line and its course count, in the
// page's locale, and Pattern is the progress line's count pattern for the script.
type syllabusPhase struct {
	Number    int
	Name      string
	Title     string
	Can       string
	CannotYet string
	Courses   []syllabusCourse
	Count     string
	Progress  string
	Pattern   string
	Labels    statusLabels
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
	CorePattern  string
}

// syllabusFor builds a path's syllabus. Core phases are numbered from one; course positions run on across core and
// extension phases in path order, as the old roadmap numbers them.
func (s *Server) syllabusFor(locale string, path coursepaths.LearningPath) syllabusView {
	indonesian := locale == "id"
	here := s.publishedCourses(locale)
	fallback := map[string]bool{}
	if locale != fallbackLocale {
		fallback = s.publishedCourses(fallbackLocale)
	}
	var view syllabusView
	position := 0
	coreNumber := 0
	coreCourses := 0
	var coreHours float64
	for _, phase := range path.Phases {
		built := syllabusPhase{Name: phase.Name}
		for _, courseID := range phase.Courses {
			position++
			row, hours := s.syllabusRow(locale, here, fallback, courseID, position)
			if phase.Kind != coursepaths.PhaseKindExtension {
				coreHours += hours
			}
			built.Courses = append(built.Courses, row)
		}
		built.Count = courseCountLabel(indonesian, len(built.Courses))
		built.Progress = progressLabel(indonesian, len(built.Courses), "done", "selesai")
		built.Pattern = progressPattern(indonesian, "done", "selesai")
		built.Labels = progressStatusLabels(indonesian)
		if phase.Kind == coursepaths.PhaseKindExtension {
			view.Extensions = append(view.Extensions, built)
			continue
		}
		coreNumber++
		coreCourses += len(built.Courses)
		built.Number = coreNumber
		built.Title = phaseTitle(indonesian, coreNumber, phase.Name)
		built.Can, built.CannotYet = outcomeSentences(locale, phase.OutcomeCan, phase.OutcomeCannotYet)
		view.Core = append(view.Core, built)
	}
	view.CoreHeading = coreHeadingLabel(indonesian, coreNumber, coreHours)
	view.CoreProgress = progressLabel(indonesian, coreCourses, "core courses done", "kursus inti selesai")
	view.CorePattern = progressPattern(indonesian, "core courses done", "kursus inti selesai")
	if len(view.Core) > 0 && len(view.Core[0].Courses) > 0 {
		view.Start = &view.Core[0].Courses[0]
		view.StartLabel = localisedLabel(locale, "Start: ", "Mulai: ") + view.Start.Title
	}
	return view
}

// syllabusRow builds one course's syllabus row at its position, and gives the hours it adds to the core estimate:
// its declared hours, or none for an outline course or one the catalog lacks.
func (s *Server) syllabusRow(locale string, here, fallback map[string]bool, courseID string, position int) (syllabusCourse, float64) {
	indonesian := locale == "id"
	row := syllabusCourse{
		Position: position,
		ID:       courseID,
		Title:    courseID,
		Href:     courseLandingHref(locale, here, fallback, courseID),
		Status:   localisedLabel(locale, "Not started", "Belum dimulai"),
		Keys:     pageKeysOf(s.lessonSequenceOrFallback(locale, courseID)),
		Labels:   progressStatusLabels(indonesian),
	}
	var hours float64
	if course, ok := s.deps.Paths.Course(courseID); ok {
		row.Title = course.Title
		row.Format = courseFormatLabel(indonesian, course.Format)
		row.Estimate = courseEstimate(indonesian, course)
		row.Outline = course.Outline
		row.OutlineText = outlineBadge(indonesian)
		if !course.Outline {
			hours = course.Hours
		}
	}
	return row, hours
}

// progressStatusLabels are the three row states in the locale, as the progress script reads them from the row.
func progressStatusLabels(id bool) statusLabels {
	if id {
		return statusLabels{NotStarted: "Belum dimulai", InProgress: "Sedang berjalan", Done: "Selesai"}
	}
	return statusLabels{NotStarted: "Not started", InProgress: "In progress", Done: "Done"}
}

// progressPattern is the count pattern the progress script fills: "{done} of {total} done" in the locale's words.
func progressPattern(id bool, english, indonesian string) string {
	if id {
		return "{done} dari {total} " + indonesian
	}
	return "{done} of {total} " + english
}

// phaseTitle is a core phase's heading: "Phase n · name", with the locale's word for phase.
func phaseTitle(id bool, number int, name string) string {
	if id {
		return fmt.Sprintf("Fase %d · %s", number, name)
	}
	return fmt.Sprintf("Phase %d · %s", number, name)
}

// outcomeSentences are a core phase's two outcome lines in the locale: what the reader can do after the phase, and
// what the reader cannot do yet. The second is empty when the manifest states none.
func outcomeSentences(locale, can, cannotYet string) (string, string) {
	var canLine, cannotLine string
	if can != "" {
		canLine = localisedLabel(locale, "After this phase you can ", "Setelah fase ini Anda bisa ") + can
	}
	if cannotYet != "" {
		cannotLine = localisedLabel(locale, "You cannot yet ", "Anda belum bisa ") + cannotYet
	}
	return canLine, cannotLine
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
func coreHeadingLabel(indonesian bool, phases int, hours float64) string {
	var heading string
	switch {
	case indonesian && phases == 1:
		heading = "Jalur inti · 1 fase"
	case indonesian:
		heading = fmt.Sprintf("Jalur inti · %d fase", phases)
	case phases == 1:
		heading = "Core path · 1 phase"
	default:
		heading = fmt.Sprintf("Core path · %d phases", phases)
	}
	if hours > 0 {
		heading += " · " + learnAbout(indonesian, formatHours(hours))
	}
	return heading
}
