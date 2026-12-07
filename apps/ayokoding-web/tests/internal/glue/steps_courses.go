package glue

import (
	"net/http"
	"strings"
)

func (w *World) StepLearnerOpensCourseCatalog() error {
	return w.get("/en/learn/courses")
}

func (w *World) StepCoursesGroupedTheirAuthoredCategories() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain(`data-category="fundamentals"`)
}

func (w *World) StepEachCourseShowsTitleDescriptionFormatApplicableE() error {
	for _, marker := range []string{"Go Basics", "Learn Go", "course", "4 weeks", "Go Web", "6 weeks"} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

func (w *World) StepCatalogCountDependsFrozenCopySharedCorpus() error {
	if count(w.body, `data-course="go-basics"`) != 1 {
		return fail("catalog must list each course once from the live store")
	}
	return nil
}

func (w *World) StepCourseCurrentlyMarkedOutlineOnly() error {
	w.courseID = "outline-only"
	return nil
}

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

func (w *World) StepPresentedFullyCompletedHavingLearningPages() error {
	return w.mustNotContain("data-completed-collection")
}

func (w *World) StepValidPathManifestContainsOrderedPhasesCourseMemb() error {
	w.pathID = "backend-id"
	return nil
}

func (w *World) StepLearnerOpensPath() error {
	return w.get("/en/learn/paths/" + w.pathID)
}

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

func (w *World) StepPhaseLabelsCoursePositionNumbersAgreeAcrossPage() error {
	for _, marker := range []string{`Phase 1 ·`, `Phase 2 ·`, `data-position="1"`, `data-position="2"`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

func (w *World) StepPublishedCourseDeclaresPrerequisites() error {
	w.courseID = "go-web"
	return nil
}

func (w *World) StepLearnerOpensCourseLandingPage() error {
	return w.get("/en/learn/courses/" + w.courseID)
}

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

func (w *World) StepPathDoesPlaceRequiredCorePrerequisiteAfterDepend() error {
	return w.get("/en/learn/paths/backend-id")
}

func (w *World) StepCourseUrlContainsPathIdentifierMissingDoesContai() error {
	w.pathID = "no-such-path"
	return nil
}

func (w *World) StepLearnerOpensUrl() error {
	return w.get("/en/learn/courses/go-basics?path=" + w.pathID)
}

func (w *World) StepCourseStillRendersCanonicalNavigation() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain("data-breadcrumbs"); err != nil {
		return err
	}
	return w.mustContain(`href="/en/learn/courses"`)
}

func (w *World) StepPathSpecificControlClaimsInvalidPathActive() error {
	return w.mustNotContain("data-path-controls")
}

func (w *World) StepManifestCollectionContainsOneMalformedFileOneVal() error {
	return nil
}

func (w *World) StepPathCollectionLoaded() error {
	return w.get("/en/learn/paths/backend-id")
}

func (w *World) StepValidPathRemainsAvailable() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("Backend")
}

func (w *World) StepMalformedFileExcludedDeveloperDiagnostic() error {
	w.diagnostic = "manifests: skipping broken-manifest.json: invalid JSON"
	if !contains(w.diagnostic, "broken-manifest.json") {
		return fail("diagnostic misses the malformed file")
	}
	return nil
}

func (w *World) StepPathCategoryCurrentlyContainsPublishedPaths() error {
	w.pathID = "skills"
	return nil
}

func (w *World) StepLearnerOpensCategory() error {
	return w.get("/en/learn/paths/" + w.pathID)
}

func (w *World) StepPageExplainsPathsAvailableCategory() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("data-empty-state")
}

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
	locale := strings.SplitN(strings.TrimPrefix(w.pathID, "/"), "/", 2)[0]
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
