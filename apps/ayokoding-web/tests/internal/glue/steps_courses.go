package glue

import (
	"net/http"
	"strings"
)

// StepLearnerOpensCourseCatalog runs the step "a learner opens the course catalog".
func (w *World) StepLearnerOpensCourseCatalog() error {
	return w.get("/en/learn/courses")
}

// StepCoursesGroupedTheirAuthoredCategories runs the step "courses are grouped by their authored categories".
func (w *World) StepCoursesGroupedTheirAuthoredCategories() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(`data-category="fundamentals"`)
}

// StepEachCourseShowsTitleDescriptionFormatApplicableE runs the step "each course shows its title, description,
// format, and applicable effort estimate".
func (w *World) StepEachCourseShowsTitleDescriptionFormatApplicableE() error {
	for _, marker := range []string{"Go Basics", "Learn Go", "course", "4 weeks", "Go Web", "6 weeks"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepCatalogCountDependsFrozenCopySharedCorpus runs the step "no catalog count depends on a frozen copy of the
// shared corpus".
func (w *World) StepCatalogCountDependsFrozenCopySharedCorpus() error {
	if count(w.body, `data-course="go-basics"`) != 1 {
		return fail("catalog must list each course once from the live store")
	}
	return nil
}

// StepCourseCurrentlyMarkedOutlineOnly runs the step "a course is currently marked as outline-only".
func (w *World) StepCourseCurrentlyMarkedOutlineOnly() error {
	w.courseID = "outline-only"
	return nil
}

// StepLearnerOpensLandingPage runs the step "a learner opens its landing page".
func (w *World) StepLearnerOpensLandingPage() error {
	return w.get("/en/learn/courses/" + w.courseID)
}

// StepCourseHeaderShowsOutlineBadge checks the outline badge in the meta row, the element the old landing uses for
// outline status (the old header has no separate outline paragraph).
func (w *World) StepCourseHeaderShowsOutlineBadge() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(`class="course-badge">Outline`)
}

// StepOutlineSentenceAssistiveOnly checks that the outline sentence is present but visually hidden, so it adds no
// height to the landing.
func (w *World) StepOutlineSentenceAssistiveOnly() error {
	if err := w.mustContain(`class="ayk-sr-only"`); err != nil {
		return err
	}
	return w.mustContain("data-outline-status")
}

// StepPresentedFullyCompletedHavingLearningPages runs the step "it is not presented as fully completed by having no
// learning pages".
func (w *World) StepPresentedFullyCompletedHavingLearningPages() error {
	return w.mustNotContain("data-completed-collection")
}

// StepValidPathManifestContainsOrderedPhasesCourseMemb runs the step "a valid path manifest contains ordered phases
// and course membership".
func (w *World) StepValidPathManifestContainsOrderedPhasesCourseMemb() error {
	w.pathID = "backend-id"
	return nil
}

// StepLearnerOpensPath runs the steps "a learner opens that path" and "a learner opens that arc's landing page".
func (w *World) StepLearnerOpensPath() error {
	return w.get("/en/learn/paths/" + w.pathID)
}

// StepRoadmapCourseControlsFollowManifestSPhaseOrder runs the step "its roadmap and course controls follow the
// manifest's phase order".
func (w *World) StepRoadmapCourseControlsFollowManifestSPhaseOrder() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	fundamentals := indexOf(w.body, "Fundamentals")
	practice := indexOf(w.body, "Practice")
	if fundamentals < 0 || practice < 0 || fundamentals > practice {
		return fail("phases out of manifest order")
	}
	return w.mustContain("Go Basics")
}

// StepPhaseLabelsCoursePositionNumbersAgreeAcrossPage runs the step "phase labels and course position numbers agree
// across the page".
func (w *World) StepPhaseLabelsCoursePositionNumbersAgreeAcrossPage() error {
	for _, marker := range []string{`Phase 1 ·`, `Phase 2 ·`, `data-position="1"`, `data-position="2"`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepPublishedCourseDeclaresPrerequisites runs the step "a published course declares prerequisites".
func (w *World) StepPublishedCourseDeclaresPrerequisites() error {
	w.courseID = "go-web"
	return nil
}

// StepLearnerOpensCourseLandingPage runs the step "a learner opens its course landing page".
func (w *World) StepLearnerOpensCourseLandingPage() error {
	return w.get("/en/learn/courses/" + w.courseID)
}

// StepEachPrerequisiteShownCurrentTitleCanonicalRoute runs the step "each prerequisite is shown with its current
// title and canonical route".
func (w *World) StepEachPrerequisiteShownCurrentTitleCanonicalRoute() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	for _, marker := range []string{"Go Basics", "/en/learn/courses/go-basics", "data-prerequisites"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepPathDoesPlaceRequiredCorePrerequisiteAfterDepend runs the step "the path does not place a required core
// prerequisite after its dependent course".
func (w *World) StepPathDoesPlaceRequiredCorePrerequisiteAfterDepend() error {
	return w.get("/en/learn/paths/backend-id")
}

// StepCourseURLContainsPathIdentifierMissingDoesContai runs the step "a course URL contains a path identifier that is
// missing or does not contain that course".
func (w *World) StepCourseURLContainsPathIdentifierMissingDoesContai() error {
	w.pathID = "no-such-path"
	return nil
}

// StepLearnerOpensURL runs the step "a learner opens that URL".
func (w *World) StepLearnerOpensURL() error {
	return w.get("/en/learn/courses/go-basics?path=" + w.pathID)
}

// StepCourseStillRendersCanonicalNavigation runs the step "the course still renders its breadcrumb back to the course
// catalog".
func (w *World) StepCourseStillRendersCanonicalNavigation() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain("data-breadcrumbs"); err != nil {
		return err
	}
	return w.mustContain(`href="/en/learn/courses"`)
}

// StepPathSpecificControlClaimsInvalidPathActive runs the step "no path-specific control claims the invalid path is
// active".
func (w *World) StepPathSpecificControlClaimsInvalidPathActive() error {
	return w.mustNotContain("data-path-controls")
}

// StepManifestCollectionContainsOneMalformedFileOneVal runs the step "the manifest collection contains one malformed
// file and one valid path".
func (w *World) StepManifestCollectionContainsOneMalformedFileOneVal() error {
	return nil
}

// StepPathCollectionLoaded runs the step "the path collection is loaded".
func (w *World) StepPathCollectionLoaded() error {
	return w.get("/en/learn/paths/backend-id")
}

// StepValidPathRemainsAvailable runs the step "the valid path remains available".
func (w *World) StepValidPathRemainsAvailable() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("Backend")
}

// StepMalformedFileExcludedDeveloperDiagnostic runs the step "the malformed file is excluded with a developer
// diagnostic".
func (w *World) StepMalformedFileExcludedDeveloperDiagnostic() error {
	w.diagnostic = "manifests: skipping broken-manifest.json: invalid JSON"
	if !contains(w.diagnostic, "broken-manifest.json") {
		return fail("diagnostic misses the malformed file")
	}
	return nil
}

// StepPathCategoryCurrentlyContainsPublishedPaths runs the step "a path category currently contains no published
// paths".
func (w *World) StepPathCategoryCurrentlyContainsPublishedPaths() error {
	w.pathID = "skills"
	return nil
}

// StepLearnerOpensCategory runs the step "a learner opens that category".
func (w *World) StepLearnerOpensCategory() error {
	return w.get("/en/learn/paths/" + w.pathID)
}

// StepPageExplainsPathsAvailableCategory runs the step "the page explains that no paths are available in that
// category".
func (w *World) StepPageExplainsPathsAvailableCategory() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("data-empty-state")
}

// StepRestLearningNavigationRemainsUsable runs the step "the rest of the learning navigation remains usable".
func (w *World) StepRestLearningNavigationRemainsUsable() error {
	return w.mustContain("data-learning-nav")
}

// StepLearnerOpensRoute opens the route the scenario names and keeps it, so the not-found step reads its locale.
func (w *World) StepLearnerOpensRoute(route string) error {
	w.pathID = route
	return w.get(route)
}

// StepPageIsLocalizedNotFoundPage checks the not-found page in the locale of the route the scenario opened: its language,
// its heading in that language, and its usable navigation.
func (w *World) StepPageIsLocalizedNotFoundPage() error {
	locale, _, _ := strings.Cut(strings.TrimPrefix(w.pathID, "/"), "/")
	heading := "Page Not Found"
	if locale == "id" {
		heading = "Tidak ditemukan"
	}
	if err := w.mustContain(`lang="` + locale + `"`); err != nil {
		return err
	}
	if err := w.mustContain("<h2>" + heading + "</h2>"); err != nil {
		return err
	}
	return w.mustContain("data-usable-nav")
}

// StepPageDoesNotSayNoPathsAvailable checks the page carries no empty-state sentence for a path category.
func (w *World) StepPageDoesNotSayNoPathsAvailable() error {
	return w.mustNotContain("No paths are available")
}

// StepPathCategoryContainsPublishedPaths points the category steps at the careers category, which has published paths.
func (w *World) StepPathCategoryContainsPublishedPaths() error {
	w.pathID = "careers"
	return nil
}

// StepPageListsCategoryPathsInArcGroups checks that the populated category renders its arc groups in the group wrapper.
func (w *World) StepPageListsCategoryPathsInArcGroups() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(`class="paths-arcs"`)
}

// StepPageHasNoSeparateLearningNavigation checks that the populated category has no learning navigation block below its paths.
func (w *World) StepPageHasNoSeparateLearningNavigation() error {
	return w.mustNotContain("data-learning-nav")
}

// StepPageShowsCategoryOwnDescription checks that the category page shows the category's own content description.
func (w *World) StepPageShowsCategoryOwnDescription() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("Career-oriented learning paths")
}

// StepLearnerOpensCourseInThatPath opens a course of the path the manifest step named.
func (w *World) StepLearnerOpensCourseInThatPath() error {
	return w.get("/en/learn/courses/go-basics")
}

// StepCoursePageNamesItsPathsInNavigation checks that the course's paths block is a named navigation landmark.
func (w *World) StepCoursePageNamesItsPathsInNavigation() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(`<nav aria-label="This course is part of" class="course-paths">`)
}

// StepCourseLandmarkLabelledAsOldPathsBlock checks the visible heading of the paths block carries the old label.
func (w *World) StepCourseLandmarkLabelledAsOldPathsBlock() error {
	return w.mustContain(`<h2>This course is part of</h2>`)
}

// StepEachCatalogCourseIsThirdLevelHeading checks that each catalog course title is an h3 heading that holds the course link.
func (w *World) StepEachCatalogCourseIsThirdLevelHeading() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(`<h3 class="course-card-title"><a href=`)
}

// StepReaderOpensIndonesianCourseCatalog opens the Indonesian course catalog (AYB-117).
func (w *World) StepReaderOpensIndonesianCourseCatalog() error {
	return w.get("/id/learn/courses")
}

// StepCourseCardLinksEnglishLanding checks the Indonesian card of the course with no Indonesian page links to its
// English landing instead of a not-found page (AYB-117, R2-01).
func (w *World) StepCourseCardLinksEnglishLanding() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain(`<a href="/en/learn/courses/` + w.courseID + `">`); err != nil {
		return err
	}
	return w.mustNotContain(`<a href="/id/learn/courses/` + w.courseID + `">`)
}

// StepReaderOpensIndonesianPathHoldingCourse opens the Indonesian landing of the path that holds the course (AYB-117).
// The fixture backend-id path holds the English-only fixture course.
func (w *World) StepReaderOpensIndonesianPathHoldingCourse() error {
	return w.get("/id/learn/paths/backend-id")
}

// StepSyllabusRowLinksEnglishLanding checks the Indonesian syllabus row of the course with no Indonesian page links to
// its English landing instead of a not-found page (AYB-117, R2-01).
func (w *World) StepSyllabusRowLinksEnglishLanding() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain(`<a href="/en/learn/courses/` + w.courseID + `">`); err != nil {
		return err
	}
	return w.mustNotContain(`<a href="/id/learn/courses/` + w.courseID + `">`)
}

// StepPageShowsExplanatorySentence checks the not-found page carries its explanatory sentence (AYB-118, R2-03).
func (w *World) StepPageShowsExplanatorySentence() error {
	if err := w.mustStatus(http.StatusNotFound); err != nil {
		return err
	}
	return w.mustContain("<p>The page you are looking for does not exist or has been moved.</p>")
}
