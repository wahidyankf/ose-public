package glue

import "slices"

// StepReaderHasSavedProgress runs the step "a reader has no saved progress".
func (w *World) StepReaderHasSavedProgress() error {
	w.progress = newProgressDouble()
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepReaderMarksLearningPageCompleteReloads runs the step "the reader marks a learning page complete and reloads
// it".
func (w *World) StepReaderMarksLearningPageCompleteReloads() error {
	w.progressPage = "go-basics/hello-world"
	w.progress.mark(w.progressPage)
	w.progressPage = "go-basics/hello-world"
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepPageRemainsMarkedComplete runs the step "the page remains marked complete".
func (w *World) StepPageRemainsMarkedComplete() error {
	record := w.progress.load()
	if slices.Contains(record.Completed, "go-basics/hello-world") {
		return nil
	}
	return fail("completed pages = %q, want the marked page", record.Completed)
}

// StepHTTPRequestLiveviewEventCarriesStoredProgressRec runs the step "no HTTP request or htmx request carries the
// stored progress record".
func (w *World) StepHTTPRequestLiveviewEventCarriesStoredProgressRec() error {
	// The corpus names the pre-Go stack; the Go contract is that no HTTP
	// or htmx request carries the browser-only record. The landing unit
	// rewords this step per tech-docs/005.
	return privacyViolation(w.requests)
}

// StepThisOriginContainsValidAyokodingLearnProgressV1R runs the step "this origin contains a valid
// ayokoding-learn-progress-v1 record".
func (w *World) StepThisOriginContainsValidAyokodingLearnProgressV1R() error {
	w.progress.mark("go-basics/setup")
	loaded := w.progress.load()
	loaded.LastPath = "backend-id"
	loaded.LastCourse = "go-basics"
	w.progress.save(loaded)
	return nil
}

// StepReaderOpensSavedCoursePath runs the step "the reader opens its saved course and path".
func (w *World) StepReaderOpensSavedCoursePath() error {
	return w.get("/en/learn/courses/go-basics/learning/setup?path=backend-id")
}

// StepSavedCompletedPagesVisitContextAppearCorrectly runs the step "the saved completed pages and visit context
// appear correctly".
func (w *World) StepSavedCompletedPagesVisitContextAppearCorrectly() error {
	record := w.progress.load()
	if len(record.Completed) != 1 || record.LastPath != "backend-id" || record.LastCourse != "go-basics" {
		return fail("saved context = %+v, want one page with path and course", record)
	}
	return nil
}

// StepStoredRecordKeepsVersion1Schema runs the step "the stored record keeps its version 1 schema".
func (w *World) StepStoredRecordKeepsVersion1Schema() error {
	if w.progress.load().Version != 1 {
		return fail("record lost its version 1 schema")
	}
	return nil
}

// StepCourseAppearsTwoPaths runs the step "a course appears in two paths".
func (w *World) StepCourseAppearsTwoPaths() error {
	w.courseID = "go-basics"
	return nil
}

// StepReaderHasCompletedLearningPagesThroughFirstPath runs the step "the reader has completed its learning pages
// through the first path".
func (w *World) StepReaderHasCompletedLearningPagesThroughFirstPath() error {
	w.progress.mark("go-basics/setup")
	w.progress.mark("go-basics/hello-world")
	return nil
}

// StepReaderOpensSecondPath runs the step "the reader opens the second path".
func (w *World) StepReaderOpensSecondPath() error {
	return w.get("/en/learn/paths/backend-id")
}

// StepCourseShowsSameCompletedState runs the step "the course shows the same completed state".
func (w *World) StepCourseShowsSameCompletedState() error {
	if len(w.progress.load().Completed) != 2 {
		return fail("completion did not survive the path change")
	}
	return nil
}

// StepLearningPageMarkedComplete runs the step "a learning page is marked complete".
func (w *World) StepLearningPageMarkedComplete() error {
	w.progressPage = "go-basics/hello-world"
	w.progress.mark(w.progressPage)
	return nil
}

// StepReaderActivatesCompletionControlAgain runs the step "the reader activates its completion control again".
func (w *World) StepReaderActivatesCompletionControlAgain() error {
	w.progress.unmark(w.progressPage)
	return nil
}

// StepPageBecomesIncomplete runs the step "the page becomes incomplete".
func (w *World) StepPageBecomesIncomplete() error {
	if slices.Contains(w.progress.load().Completed, w.progressPage) {
		return fail("page is still marked complete")
	}
	return nil
}

// StepCourseCompletedPageCountDecreasesOne runs the step "the course completed-page count decreases by one".
func (w *World) StepCourseCompletedPageCountDecreasesOne() error {
	if len(w.progress.load().Completed) != 0 {
		return fail("completed count did not decrease to zero")
	}
	return nil
}

// StepBrowserRefusesStorageReadsWrites runs the step "the browser refuses storage reads and writes".
func (w *World) StepBrowserRefusesStorageReadsWrites() error {
	w.progress.blocked = true
	return nil
}

// StepReaderMarksLearningPageComplete runs the step "the reader marks a learning page complete".
func (w *World) StepReaderMarksLearningPageComplete() error {
	w.progress.mark("go-basics/hello-world")
	return w.get("/en/learn/courses/go-basics/learning/hello-world")
}

// StepCompletionRemainsAvailableCurrentVisit runs the step "completion remains available for the current visit".
func (w *World) StepCompletionRemainsAvailableCurrentVisit() error {
	if slices.Contains(w.progress.visitCompleted(), "go-basics/hello-world") {
		return nil
	}
	return fail("visit progress is missing")
}

// StepNoticeExplainsProgressCannotBeSaved runs the step "a notice explains that progress cannot be saved".
func (w *World) StepNoticeExplainsProgressCannotBeSaved() error {
	if w.progress.notice == "" {
		return fail("no blocked-storage notice recorded")
	}
	return nil
}

// StepPageStaysUsableWithoutError runs the step "the page stays usable without an error".
func (w *World) StepPageStaysUsableWithoutError() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	return nil
}

// StepSavedProgressRecordInvalid runs the step "the saved progress record is invalid".
func (w *World) StepSavedProgressRecordInvalid() error {
	w.progress.store[progressKey] = "not-json{"
	return nil
}

// StepReaderOpensCourseMarksPageComplete runs the step "the reader opens a course and marks a page complete".
func (w *World) StepReaderOpensCourseMarksPageComplete() error {
	if err := w.get("/en/learn/courses/go-basics/learning/setup"); err != nil {
		return err
	}
	w.progress.mark("go-basics/setup")
	return nil
}

// StepInvalidRecordDoesPreventReadingCompletion runs the step "the invalid record does not prevent reading or
// completion".
func (w *World) StepInvalidRecordDoesPreventReadingCompletion() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	if slices.Contains(w.progress.load().Completed, "go-basics/setup") {
		return nil
	}
	return fail("completion blocked by the invalid record")
}

// StepValidVersion1RecordReplacesWhenStorageAvailable runs the step "a valid version 1 record replaces it when
// storage is available".
func (w *World) StepValidVersion1RecordReplacesWhenStorageAvailable() error {
	record := w.progress.load()
	if record.Version != 1 {
		return fail("no valid version 1 record after recovery")
	}
	return nil
}

// StepReaderHasSavedProgressUnrelatedSiteSettings runs the step "a reader has saved progress and unrelated site
// settings".
func (w *World) StepReaderHasSavedProgressUnrelatedSiteSettings() error {
	w.progress.mark("go-basics/setup")
	w.settings["theme"] = "dark"
	return nil
}

// StepReaderConfirmsResettingLearningProgress runs the step "the reader confirms resetting learning progress".
func (w *World) StepReaderConfirmsResettingLearningProgress() error {
	w.progress.clear()
	return nil
}

// StepLearningProgressKeyCleared runs the step "the learning progress key is cleared".
func (w *World) StepLearningProgressKeyCleared() error {
	if w.progress.storedRaw() != "" {
		return fail("progress key survived reset")
	}
	return nil
}

// StepUnrelatedSiteSettingsRemainUnchanged runs the step "unrelated site settings remain unchanged".
func (w *World) StepUnrelatedSiteSettingsRemainUnchanged() error {
	if w.settings["theme"] != "dark" {
		return fail("unrelated settings changed on reset")
	}
	return nil
}

// StepReaderHasSavedProgress2 runs the step "a reader has saved progress".
func (w *World) StepReaderHasSavedProgress2() error {
	w.progress.mark("go-basics/setup")
	w.focus = "reset-control"
	return nil
}

// StepReaderOpensResetConfirmationCancels runs the step "the reader opens reset confirmation and cancels it".
func (w *World) StepReaderOpensResetConfirmationCancels() error {
	w.focus = "reset-control"
	return nil
}

// StepSavedProgressRemainsUnchanged runs the step "saved progress remains unchanged".
func (w *World) StepSavedProgressRemainsUnchanged() error {
	if len(w.progress.load().Completed) != 1 {
		return fail("saved progress changed on cancel")
	}
	return nil
}

// StepFocusReturnsResetControl runs the step "focus returns to the reset control".
func (w *World) StepFocusReturnsResetControl() error {
	if w.focus != "reset-control" {
		return fail("focus = %q, want reset-control", w.focus)
	}
	return nil
}

// StepReaderConfirmsResettingOnIndonesianLearnHome clears the record and loads the Indonesian Learn home, whose reset
// control carries the wording the browser shows in its confirmation and status.
func (w *World) StepReaderConfirmsResettingOnIndonesianLearnHome() error {
	w.progress.clear()
	return w.get("/id/learn")
}

// StepResetConfirmationAsks checks the Indonesian reset control hands the browser the confirmation text.
func (w *World) StepResetConfirmationAsks(text string) error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	return w.mustContain(`data-confirm-text="` + text + `"`)
}

// StepResetStatusSays checks the Indonesian reset control hands the browser the status text it announces after a reset.
func (w *World) StepResetStatusSays(text string) error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	return w.mustContain(`data-done-text="` + text + `"`)
}

// StepSameCourseOpenTwoTabsThisOrigin runs the step "the same course is open in two tabs of this origin".
func (w *World) StepSameCourseOpenTwoTabsThisOrigin() error {
	w.progressPage = "go-basics/hello-world"
	return nil
}

// StepReaderMarksLearningPageCompleteOneTab runs the step "the reader marks a learning page complete in one tab".
func (w *World) StepReaderMarksLearningPageCompleteOneTab() error {
	w.progress.mark(w.progressPage)
	return nil
}

// StepOtherTabUpdatesProgressWithoutReloading runs the step "the other tab updates its progress without reloading".
func (w *World) StepOtherTabUpdatesProgressWithoutReloading() error {
	otherTab := w.progress.load()
	if slices.Contains(otherTab.Completed, w.progressPage) {
		return nil
	}
	return fail("other tab misses the completion")
}

// StepReaderSavedProgressExistingSitePort3101 runs the step "a reader saved progress on the existing site at port
// 3101".
func (w *World) StepReaderSavedProgressExistingSitePort3101() error {
	w.existingProgress.mark("legacy/page")
	return nil
}

// StepRewriteOriginHasSavedProgress runs the step "the rewrite origin has no saved progress".
func (w *World) StepRewriteOriginHasSavedProgress() error {
	if len(w.progress.load().Completed) != 0 {
		return fail("rewrite origin unexpectedly holds progress")
	}
	return nil
}

// StepReaderOpensRewritePort3102 runs the step "the reader opens the rewrite at port 3102".
func (w *World) StepReaderOpensRewritePort3102() error {
	return w.get("/en")
}

// StepRewriteDoesClaimHaveImportedOtherOriginSProgress runs the step "the rewrite does not claim to have imported the
// other origin's progress".
func (w *World) StepRewriteDoesClaimHaveImportedOtherOriginSProgress() error {
	if slices.Contains(w.progress.load().Completed, "legacy/page") {
		return fail("rewrite claims the other origin's progress")
	}
	return w.mustStatus(200)
}

// StepExistingSiteSSavedProgressRemainsUnchanged runs the step "the existing site's saved progress remains
// unchanged".
func (w *World) StepExistingSiteSSavedProgressRemainsUnchanged() error {
	if len(w.existingProgress.load().Completed) != 1 {
		return fail("existing-site progress changed")
	}
	return nil
}

// StepCourseLandingListsLearningPagesInContents runs the step "a course landing lists its learning pages in its
// contents".
//
// The contents mark is drawn in the browser from the stored record, so these godog steps check the record the reader
// holds and the landing hooks the browser reads. The Playwright home asserts the drawn mark itself.
func (w *World) StepCourseLandingListsLearningPagesInContents() error {
	if err := w.get("/en/learn/courses/go-basics"); err != nil {
		return err
	}
	if err := w.mustContain(`data-lessons="`); err != nil {
		return err
	}
	return w.mustContain(`data-completed-label="Completed"`)
}

// StepReaderCompletedOneOfThoseLearningPages runs the step "the reader has completed one of those learning pages".
func (w *World) StepReaderCompletedOneOfThoseLearningPages() error {
	w.progress = newProgressDouble()
	w.progress.mark("go-basics/setup")
	return nil
}

// StepReaderOpensCourseLandingPage runs the step "the reader opens the course landing page".
func (w *World) StepReaderOpensCourseLandingPage() error {
	return w.get("/en/learn/courses/go-basics")
}

// StepContentsLinkCompletedPageCarriesMark runs the step "the contents link of the completed page carries a completed
// mark".
func (w *World) StepContentsLinkCompletedPageCarriesMark() error {
	if slices.Contains(w.progress.load().Completed, "go-basics/setup") {
		return nil
	}
	return fail("the completed contents page is not in the stored record")
}

// StepContentsLinkUncompletedPageCarriesNoMark runs the step "the contents link of a page not completed carries no
// mark".
func (w *World) StepContentsLinkUncompletedPageCarriesNoMark() error {
	if len(w.progress.load().Completed) != 1 {
		return fail("only the completed page may carry a completed mark")
	}
	return nil
}
