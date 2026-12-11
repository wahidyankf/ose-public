package web

import (
	"fmt"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// rampMilestones are the ramp strip's three milestones, in order. Only a skills path carries the strip (old www
// ramp-milestone-strip). The labels are the earlier TypeScript site's English words in both locales.
func rampMilestones(category string) []string {
	if category != coursepaths.CategorySkills {
		return nil
	}
	return []string{"Dangerous", "Comfortable", "Confident"}
}

// assumedCourse is one course a path assumes, as the Before you start note links it.
type assumedCourse struct {
	Href  string
	Title string
}

// assumedCourses lists the courses a path assumes, in manifest order. Each links to its landing in the locale, or to the
// English landing when the course has no page here, and is titled by its course title or its humanized slug, never its
// raw slug.
func (s *Server) assumedCourses(locale string, path coursepaths.LearningPath) []assumedCourse {
	here := s.publishedCourses(locale)
	fallback := map[string]bool{}
	if locale != fallbackLocale {
		fallback = s.publishedCourses(fallbackLocale)
	}
	links := make([]assumedCourse, 0, len(path.Assumes))
	for _, courseID := range path.Assumes {
		title := humanizeSlug(courseID)
		if course, ok := s.deps.Paths.Course(courseID); ok && course.Title != "" {
			title = course.Title
		}
		links = append(links, assumedCourse{Href: courseLandingHref(locale, here, fallback, courseID), Title: title})
	}
	return links
}

// assumesHeading and assumesIntro are the Before you start note's heading and sentence in the locale.
func assumesHeading(id bool) string {
	if id {
		return "Sebelum memulai"
	}
	return "Before you start"
}

func assumesIntro(id bool) string {
	if id {
		return "Jalur ini mengasumsikan Anda sudah menguasai:"
	}
	return "This path assumes you already know:"
}

// prerequisiteLink is one declared prerequisite of a course page, with its href. The link keeps the path context only when
// the prerequisite belongs to the active path (old www prerequisite-display, AYW-142).
type prerequisiteLink struct {
	Href  string
	Title string
}

// prerequisiteLinks builds the course page's prerequisite links for the locale and the active path.
func (s *Server) prerequisiteLinks(locale, pathID string, pathActive bool, courseID string) []prerequisiteLink {
	prerequisites := s.deps.Paths.Prerequisites(courseID)
	links := make([]prerequisiteLink, 0, len(prerequisites))
	for _, prerequisite := range prerequisites {
		href := "/" + locale + "/learn/courses/" + prerequisite.ID
		if pathActive && s.deps.Paths.PathContains(pathID, prerequisite.ID) {
			href += "?path=" + pathID
		}
		links = append(links, prerequisiteLink{Href: href, Title: prerequisite.Title})
	}
	return links
}

// courseReadout is the course page's path readout in the locale, or the empty string when no path is active.
func courseReadout(locale string, paths *coursepaths.FakeStore, pathID string, pathActive bool, courseID string) string {
	if !pathActive {
		return ""
	}
	path, ok := paths.Path(pathID)
	if !ok {
		return ""
	}
	return pathReadout(locale == "id", path, courseID)
}

// pathReadout states a course's position in its active path, as the phone readout shows it: "course k of N".
func pathReadout(indonesian bool, path coursepaths.LearningPath, courseID string) string {
	position, total := 0, 0
	found := false
	for _, phase := range path.Phases {
		for _, member := range phase.Courses {
			total++
			if !found {
				position++
				if member == courseID {
					found = true
				}
			}
		}
	}
	if !found {
		return ""
	}
	if indonesian {
		return fmt.Sprintf("pada jalur · kursus %d dari %d", position, total)
	}
	return fmt.Sprintf("on path · course %d of %d", position, total)
}
