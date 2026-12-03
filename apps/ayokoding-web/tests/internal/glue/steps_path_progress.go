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

func (w *World) StepReaderCompletedLessonsOfCoreCourseInBrowser() error {
	w.progress = newProgressDouble()
	w.progress.mark("go-basics/setup")
	w.courseID = "go-basics"
	return nil
}

func (w *World) StepReaderOpensPathLandingContainingCourse() error {
	return w.get("/en/learn/paths/backend-id")
}

func (w *World) StepStartCardCountsCoreCoursesFinished() error {
	return requireMarkup(w, "start card", `data-path-progress`, `data-count-pattern="{done} of {total} core courses done"`)
}

func (w *World) StepEachPhaseCountsCoursesFinished() error {
	return requireMarkup(w, "phase line", `data-phase-progress`, `data-count-pattern="{done} of {total} done"`)
}

func (w *World) StepEachCourseRowReadsInProgressOrDone() error {
	return requireMarkup(w, "course row", `data-course-status`, `data-status-in-progress="In progress"`, `data-status-done="Done"`)
}

func (w *World) StepEachExtensionSummaryCountsCoursesFinished() error {
	return requireMarkup(w, "extension summary", `data-extension`, `data-phase-progress`, `data-count-pattern="{done} of {total} done"`)
}

func (w *World) StepEachPhaseLineReadsStatusIconMeter() error {
	return requireMarkup(w, "phase line", `data-phase-line`, `data-phase-status`, `data-status-not-started="Not started"`,
		`data-status-in-progress="In progress"`, `data-status-done="Done"`, `data-phase-icon="in-progress"`, `data-phase-fill`)
}
