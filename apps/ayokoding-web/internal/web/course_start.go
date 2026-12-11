package web

import (
	"sort"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/content"
)

// courseStartPath is the route path of the page a course's Start course link opens, and of the first page its lesson
// sequence counts from. It follows the earlier TypeScript site's rule (resolveCourseStartSlug): the learning overview when it is a real
// page; otherwise the first leaf page of the learning track, walked depth first; otherwise the course's top-level
// overview. It is the empty string when none exists, and the landing then offers no Start link. A folder with no index
// page is never a target, because its pages are not listed under the track.
func (s *Server) courseStartPath(locale, courseID string) string {
	root := "learn/courses/" + courseID
	if overview, ok := s.deps.Content.Lookup(locale, root+"/learning/overview"); ok && !overview.IsSection {
		return overview.Path
	}
	if leaf := s.firstLeafPage(locale, root+"/learning"); leaf != "" {
		return leaf
	}
	if overview, ok := s.deps.Content.Lookup(locale, root+"/overview"); ok && !overview.IsSection {
		return overview.Path
	}
	return ""
}

// firstLeafPage is the first non-section page below parent in depth-first order. At each level the children are ordered
// by weight, then by route path, and a section is entered before the siblings after it. It is "" when no page exists.
func (s *Server) firstLeafPage(locale, parent string) string {
	children := s.deps.Content.Children(locale, parent)
	sort.SliceStable(children, func(i, j int) bool {
		if children[i].Weight != children[j].Weight {
			return children[i].Weight < children[j].Weight
		}
		return children[i].Path < children[j].Path
	})
	for _, child := range children {
		if !child.IsSection {
			return child.Path
		}
		if found := s.firstLeafPage(locale, child.Path); found != "" {
			return found
		}
	}
	return ""
}

// publishedCourses is the set of courses that have at least one published page in the locale. A course outside the set
// has no landing in that locale and is not listed for it.
func (s *Server) publishedCourses(locale string) map[string]bool {
	courses := map[string]bool{}
	for _, page := range s.deps.Content.Published(locale) {
		courses[page.Course] = true
	}
	return courses
}

// fallbackLocale is the locale a course link falls back to when the course has no published page in the requested
// locale. The whole catalog is authored in English, so every course the Indonesian section offers has an English
// landing; a course published in neither keeps the requested locale's URL.
const fallbackLocale = "en"

// courseLandingHref points at the course's landing in the requested locale. A course with no published page in the
// locale has no landing there (AYB-075, D48), so the offered link falls back to the fallback locale's landing instead
// of leading to a not-found page (R2-01). here holds the courses published in the requested locale and fallback those
// published in the fallback locale; both are computed once per page render. Pure: the same maps always give the same
// link.
func courseLandingHref(locale string, here, fallback map[string]bool, courseID string) string {
	if here[courseID] {
		return "/" + locale + "/learn/courses/" + courseID
	}
	if locale != fallbackLocale && fallback[courseID] {
		return "/" + fallbackLocale + "/learn/courses/" + courseID
	}
	return "/" + locale + "/learn/courses/" + courseID
}

// lessonSequenceOrFallback is the course's lesson sequence in the requested locale, falling back to the fallback
// locale's sequence when the course has no page in the requested locale. Page keys are shared across surfaces
// (P8T-02), and stored progress is read in the locale the lessons exist in, so the fallback keeps the path rows and
// the Continue card matching real progress instead of an always-empty set (R2-01, UWT-02). A course with no sequence
// in either locale (an outline course) keeps the empty set, so the card still never resumes it.
func (s *Server) lessonSequenceOrFallback(locale, courseID string) []content.Page {
	sequence := s.lessonSequence(locale, courseID)
	if len(sequence) == 0 && locale != fallbackLocale {
		sequence = s.lessonSequence(fallbackLocale, courseID)
	}
	return sequence
}
