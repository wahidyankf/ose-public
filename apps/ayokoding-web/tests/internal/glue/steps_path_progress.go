package glue

import "strings"

// requireMarkup fails the step unless the last response body carries every marker the path landing progress hooks
// need. The browser fills the hooks from stored progress; the Go side proves the hooks are on the page (AYB-064).
func requireMarkup(w *World, where string, markers ...string) error {
	for _, marker := range markers {
		if !strings.Contains(w.body, marker) {
			return fail("%s: the path landing has no %q", where, marker)
		}
	}
	return nil
}

// StepReaderCompletedLessonsOfCoreCourseInBrowser runs the step "the reader has completed lessons of a core course in
// this browser".
func (w *World) StepReaderCompletedLessonsOfCoreCourseInBrowser() error {
	w.progress = newProgressDouble()
	w.progress.mark("go-basics/setup")
	w.courseID = "go-basics"
	return nil
}

// StepReaderOpensPathLandingContainingCourse runs the step "the reader opens the landing page of a path that contains
// the course".
func (w *World) StepReaderOpensPathLandingContainingCourse() error {
	return w.get("/en/learn/paths/backend-id")
}

// StepStartCardCountsCoreCoursesFinished runs the step "the start card counts the core courses the reader has
// finished".
func (w *World) StepStartCardCountsCoreCoursesFinished() error {
	return requireMarkup(w, "start card", `data-path-progress`, `data-count-pattern="{done} of {total} core courses done"`)
}

// StepEachPhaseCountsCoursesFinished runs the step "each phase counts the courses the reader has finished".
func (w *World) StepEachPhaseCountsCoursesFinished() error {
	return requireMarkup(w, "phase line", `data-phase-progress`, `data-count-pattern="{done} of {total} done"`)
}

// StepEachCourseRowReadsInProgressOrDone runs the step "each course row reads "In progress" or "Done" from its
// completed lessons".
func (w *World) StepEachCourseRowReadsInProgressOrDone() error {
	return requireMarkup(w, "course row", `data-course-status`, `data-status-in-progress="In progress"`, `data-status-done="Done"`)
}

// StepEachExtensionSummaryCountsCoursesFinished runs the step "each extension summary counts the courses the reader
// has finished".
func (w *World) StepEachExtensionSummaryCountsCoursesFinished() error {
	return requireMarkup(w, "extension summary", `data-extension`, `data-phase-progress`, `data-count-pattern="{done} of {total} done"`)
}

// StepEachPhaseLineReadsStatusIconMeter runs the step "each phase line reads "Not started", "In progress", or "Done"
// from its completed courses".
func (w *World) StepEachPhaseLineReadsStatusIconMeter() error {
	return requireMarkup(w, "phase line", `data-phase-line`, `data-phase-status`, `data-status-not-started="Not started"`,
		`data-status-in-progress="In progress"`, `data-status-done="Done"`, `data-phase-icon="in-progress"`, `data-phase-fill`)
}
