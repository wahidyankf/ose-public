package web

import (
	"strconv"
	"strings"
)

// courseStatusLabels are the course status words the progress block shows: not started, in progress, and done, as the
// old course progress summary does. The progress script sets the status from the reader's stored pages.
type courseStatusLabels struct {
	NotStarted string
	InProgress string
	Done       string
}

func courseStatusLabelsFor(locale string) courseStatusLabels {
	return courseStatusLabels{
		NotStarted: localisedLabel(locale, "Not started", "Belum dimulai"),
		InProgress: localisedLabel(locale, "In progress", "Sedang berjalan"),
		Done:       localisedLabel(locale, "Done", "Selesai"),
	}
}

// progressCountLabel fills a count pattern for a course with no completed pages yet: "0 of 2 pages done". The progress
// script replaces it with the reader's count once the stored pages load.
func progressCountLabel(pattern string, total int) string {
	return strings.NewReplacer("{done}", "0", "{total}", strconv.Itoa(total)).Replace(pattern)
}
