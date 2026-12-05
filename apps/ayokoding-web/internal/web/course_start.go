package web

import "sort"

// courseStartPath is the route path of the page a course's Start course link opens, and of the first page its lesson
// sequence counts from. It follows the old app's rule (resolveCourseStartSlug): the learning overview when it is a real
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
