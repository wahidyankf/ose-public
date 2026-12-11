package web

import (
	"strconv"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// learnCard is one path as the Learn pages show it. The template prints each field as text; the progress line is a
// client slot the template keeps.
type learnCard struct {
	Href        string
	Title       string
	Description string
	Goal        string
	Size        string
	Hours       string
	Action      string
	// Milestones is the skills card's ramp strip, the three milestones in order; a careers card has none.
	Milestones []string
	// Progress is the card's progress line: the initial status word, the count of counted courses done, the count pattern
	// the script fills, the status labels, and the hooks for each counted course (P6L-01).
	Progress learnProgress
}

// learnProgress is a card's progress line before the browser script fills it from the reader's stored progress. The
// courses are the counted ones; the script compares each one's completed lessons with its lesson count.
type learnProgress struct {
	Status  string
	Count   string
	Pattern string
	Labels  statusLabels
	Courses []learnCourseHook
}

// learnCourseHook is one counted course of a card: its ID and its page-key list, the course's own sequence.
type learnCourseHook struct {
	ID   string
	Keys string
}

// learnArc is one careers arc on the Learn home: its title and the cards of its roles, in path order.
type learnArc struct {
	Arc   string
	Title string
	Cards []learnCard
}

// phaseCounts counts a path's core and extension phases.
func phaseCounts(path coursepaths.LearningPath) (int, int) {
	var cores, extensions int
	for _, phase := range path.Phases {
		switch phase.Kind {
		case coursepaths.PhaseKindCore:
			cores++
		case coursepaths.PhaseKindExtension:
			extensions++
		}
	}
	return cores, extensions
}

// learnHoursText totals the hours of the counted courses that declare an estimate, and names how many are outline
// courses without one. It is empty when no course declares hours.
func (s *Server) learnHoursText(inIndonesian bool, counted []string) string {
	var hours float64
	withoutEstimate := 0
	for _, courseID := range counted {
		course, ok := s.deps.Paths.Course(courseID)
		if !ok || course.Hours == 0 {
			withoutEstimate++
			continue
		}
		hours += course.Hours
	}
	hoursText := ""
	if hours > 0 {
		hoursText = learnAbout(inIndonesian, strconv.FormatFloat(hours, 'f', -1, 64))
		if withoutEstimate > 0 {
			hoursText += learnOutlineNote(inIndonesian, withoutEstimate)
		}
	}
	return hoursText
}

// learnCardFor builds one path's card. A skills path that has no phase split lists its courses instead of its phases,
// which is the flat rule the earlier TypeScript site applies to the skills paths still waiting for their restructure. Hours total the
// counted courses that declare an estimate; the others are named as outline courses.
func (s *Server) learnCardFor(locale string, path coursepaths.LearningPath) learnCard {
	flat := path.Category == coursepaths.CategorySkills && len(path.Phases) == 1
	cores, extensions := phaseCounts(path)
	everyCourse, counted := pathCourseIDs(path)
	inIndonesian := locale == "id"
	size := learnSize(inIndonesian, flat, cores, extensions, len(everyCourse))
	hoursText := s.learnHoursText(inIndonesian, counted)
	action := "View path"
	if inIndonesian {
		action = "Lihat jalur"
	}
	hooks := make([]learnCourseHook, 0, len(counted))
	for _, courseID := range counted {
		hooks = append(hooks, learnCourseHook{ID: courseID, Keys: pageKeysOf(s.lessonSequence(locale, courseID))})
	}
	english, indonesian := "core courses done", "kursus inti selesai"
	if flat {
		english, indonesian = "courses done", "kursus selesai"
	}
	return learnCard{
		Milestones:  rampMilestones(path.Category),
		Href:        "/" + locale + "/learn/paths/" + path.ID,
		Title:       path.Title,
		Description: path.Description,
		Goal:        s.learnGoal(inIndonesian, path.Goals),
		Size:        size,
		Hours:       hoursText,
		Action:      action,
		Progress: learnProgress{
			Status:  progressStatusLabels(inIndonesian).NotStarted,
			Count:   progressLabel(inIndonesian, len(counted), english, indonesian),
			Pattern: progressPattern(inIndonesian, english, indonesian),
			Labels:  progressStatusLabels(inIndonesian),
			Courses: hooks,
		},
	}
}

// pathCourseIDs lists a path's courses in phase order, and the courses the path counts: its core courses, or every course
// when the path is a flat skills path. The Learn home's cards and the Continue card both count from this list.
func pathCourseIDs(path coursepaths.LearningPath) ([]string, []string) {
	var everyCourse []string
	var coreCourses []string
	for _, phase := range path.Phases {
		everyCourse = append(everyCourse, phase.Courses...)
		if phase.Kind == coursepaths.PhaseKindCore {
			coreCourses = append(coreCourses, phase.Courses...)
		}
	}
	if path.Category == coursepaths.CategorySkills && len(path.Phases) == 1 {
		return everyCourse, everyCourse
	}
	return everyCourse, coreCourses
}

// learnSize states a path's size: its core and optional phases, or its course count when it is flat.
func learnSize(indonesian, flat bool, cores, extensions, courses int) string {
	if flat {
		if indonesian {
			return strconv.Itoa(courses) + " kursus"
		}
		return strconv.Itoa(courses) + " courses"
	}
	if indonesian {
		return learnCount(cores, "fase inti", "1 fase inti") + " · " + learnCount(extensions, "opsional", "1 opsional")
	}
	return learnCount(cores, "core phases", "1 core phase") + " · " + learnCount(extensions, "optional", "1 optional")
}

// learnCount words a count with its singular or plural label.
func learnCount(count int, plural, singular string) string {
	if count == 1 {
		return singular
	}
	return strconv.Itoa(count) + " " + plural
}

// learnAbout states a path's total estimated hours.
func learnAbout(id bool, hours string) string {
	if id {
		return "Sekitar " + hours + " jam"
	}
	return "About " + hours + " h"
}

// learnOutlineNote names the counted courses that have no estimate, which the total leaves out.
func learnOutlineNote(id bool, count int) string {
	if id {
		return " · ditambah " + strconv.Itoa(count) + " kursus kerangka"
	}
	return " · plus " + strconv.Itoa(count) + " outline courses"
}

// learnGoal names a path's goal courses by title, or returns the empty string when the path names none.
func (s *Server) learnGoal(indonesian bool, goals []string) string {
	if len(goals) == 0 {
		return ""
	}
	titles := make([]string, 0, len(goals))
	for _, goal := range goals {
		if course, ok := s.deps.Paths.Course(goal); ok {
			titles = append(titles, course.Title)
			continue
		}
		titles = append(titles, humanizeSlug(goal))
	}
	label := "Goal:"
	if indonesian {
		label = "Tujuan:"
	}
	return label + " " + strings.Join(titles, ", ")
}

// learnArcs groups the careers paths by arc, in path order, and titles each arc from its content page. A careers
// path whose ID names no arc still lists, in a group with no heading, so no careers path disappears from the Learn home.
func (s *Server) learnArcs(locale string) []learnArc {
	arcs := []learnArc{}
	position := map[string]int{}
	for _, path := range s.deps.Paths.Paths() {
		if path.Category != coursepaths.CategoryCareers {
			continue
		}
		index, seen := position[path.Arc]
		if !seen {
			index = len(arcs)
			position[path.Arc] = index
			arcs = append(arcs, learnArc{Arc: path.Arc, Title: s.arcTitle(locale, path.Arc)})
		}
		arcs[index].Cards = append(arcs[index].Cards, s.learnCardFor(locale, path))
	}
	return arcs
}

// arcTitle is the arc's content title, or its humanized slug when the content has none.
func (s *Server) arcTitle(locale, arc string) string {
	if arc == "" {
		return ""
	}
	if node, ok := s.deps.Content.Lookup(locale, "learn/paths/careers/"+arc); ok && node.Title != "" {
		return node.Title
	}
	return humanizeSlug(arc)
}

// learnSkills lists the skills paths as cards, in path order.
func (s *Server) learnSkills(locale string) []learnCard {
	var cards []learnCard
	for _, path := range s.deps.Paths.Paths() {
		if path.Category == coursepaths.CategorySkills {
			cards = append(cards, s.learnCardFor(locale, path))
		}
	}
	return cards
}

// humanizeSlug turns a kebab-case slug into words with capital initials, for a label the content does not supply.
func humanizeSlug(slug string) string {
	words := strings.Split(slug, "-")
	for index, word := range words {
		if word != "" {
			words[index] = strings.ToUpper(word[:1]) + word[1:]
		}
	}
	return strings.Join(words, " ")
}
