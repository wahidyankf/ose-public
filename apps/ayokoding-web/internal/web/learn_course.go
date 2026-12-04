package web

import (
	"strconv"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/content"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/coursepaths"
)

// coursePathLink is one path that includes the course, as the course header links it.
type coursePathLink struct {
	Href  string
	Title string
}

// courseHeaderView is the course landing header: its description, meta row, start link, and the paths that include
// the course. Every label is already in the page's locale.
type courseHeaderView struct {
	Label         string
	Description   string
	Format        string
	Estimate      string
	Outline       bool
	OutlineText   string
	CategoryLabel string
	StartHref     string
	StartLabel    string
	PathsLabel    string
	Paths         []coursePathLink
}

// courseHeaderFor builds the course landing header. The start link opens the course's first lesson and keeps the
// reader's path as ?path= when a path is active.
func (s *Server) courseHeaderFor(locale string, course coursepaths.Course, lessons []content.Page, pathID string, pathActive bool) courseHeaderView {
	id := locale == "id"
	view := courseHeaderView{
		Label:         localisedLabel(locale, "Course summary", "Ringkasan kursus"),
		Description:   course.Description,
		Format:        courseFormatLabel(id, course.Format),
		Estimate:      courseEstimate(id, course),
		Outline:       course.Outline,
		OutlineText:   outlineBadge(id),
		CategoryLabel: categoryLabel(id, course.Category),
		StartLabel:    localisedLabel(locale, "Start course", "Mulai kursus"),
		// The old course page hard-codes "This course is part of" in both locales (path-course-links.tsx), so the port keeps that text.
		PathsLabel: "This course is part of",
	}
	if len(lessons) > 0 {
		view.StartHref = "/" + locale + "/learn/courses/" + course.ID + "/learning/" + lessons[0].Slug
		if pathActive {
			view.StartHref += "?path=" + pathID
		}
	}
	for _, path := range s.deps.Paths.Paths() {
		if pathHoldsCourse(path, course.ID) {
			view.Paths = append(view.Paths, coursePathLink{Href: "/" + locale + "/learn/paths/" + path.ID, Title: path.Title})
		}
	}
	return view
}

// courseFormatLabel is the course's format in the locale, or the empty string for a format the old app does not label.
func courseFormatLabel(id bool, format string) string {
	label, ok := catalogFormats[format]
	if !ok {
		return ""
	}
	if id {
		return label[1]
	}
	return label[0]
}

// courseEstimate is the course's hours estimate, or its stated effort when it has no hours estimate. It is empty when
// the course states neither.
func courseEstimate(id bool, course coursepaths.Course) string {
	if !course.Outline && course.Hours > 0 {
		return learnAbout(id, formatHours(course.Hours))
	}
	return course.Effort
}

// categoryLabel is the taxonomy label of the category in the locale, or the empty string when the taxonomy lists no
// such category.
func categoryLabel(id bool, category string) string {
	for _, known := range courseCategories {
		if known.ID == category {
			if id {
				return known.LabelID
			}
			return known.LabelEN
		}
	}
	return ""
}

// outlineBadge is the label of the outline badge in the locale.
func outlineBadge(id bool) string {
	if id {
		return "Kerangka"
	}
	return "Outline"
}

// formatHours states an hours estimate without a trailing zero, as the old meta row does.
func formatHours(hours float64) string {
	return strconv.FormatFloat(hours, 'f', -1, 64)
}
