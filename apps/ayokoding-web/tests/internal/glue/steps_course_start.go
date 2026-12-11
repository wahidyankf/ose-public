package glue

// The Start course steps (AYB-074) and the Indonesian course steps (AYB-075). The Start outline names real courses, so
// the unit adapter stages the landing and track pages of each named course in memory, shaped as the real corpus shapes
// them; the integration and e2e adapters read the real corpus on disk. The Indonesian scenario is a fixture scenario.

import (
	"fmt"
	"net/http"
	"path"
	"regexp"
	"strings"
	"testing/fstest"
)

// courseStartState is the Start course journey: the Start target the scenario's landing page links to, and the route the
// scenario followed.
type courseStartState struct {
	target string
}

// courseStartLink is the start link of a course landing page, as the landing template renders it.
var courseStartLink = regexp.MustCompile(`<a class="course-start-link" href="([^"]*)"`)

// unitCourseSource is one markdown page of the unit adapter's in-memory course, keyed by its path under the content root.
func unitCourseSource(title string, weight int) string {
	if weight == 0 {
		return fmt.Sprintf("---\ntitle: %s\n---\n\n# %s\n\nServed from the real corpus.\n", title, title)
	}
	return fmt.Sprintf("---\ntitle: %s\nweight: %d\n---\n\n# %s\n\nServed from the real corpus.\n", title, weight, title)
}

// unitCourseIndex is one course's index page, the page the catalog reads for the course's title and category.
func unitCourseIndex(title string) string {
	return fmt.Sprintf("---\ntitle: %s\ndescription: %s course\ncategory: fundamentals\nformat: course\n---\n\nCourse index.\n", title, title)
}

// unitStartCourses is the unit adapter's in-memory copy of each real course the Start outline names. Every course keeps the
// pages the rule reads: its index, its learning track when the real corpus has one, and its top-level overview when it has
// one. The keys are paths under the content root.
func unitStartCourses() map[string]map[string]string {
	return map[string]map[string]string{
		"sql-essentials": {
			"en/learn/courses/sql-essentials/_index.md":            unitCourseIndex("SQL Essentials"),
			"en/learn/courses/sql-essentials/learning/_index.md":   unitCourseSource("Learning", 0),
			"en/learn/courses/sql-essentials/learning/overview.md": unitCourseSource("Overview", 1),
			"en/learn/courses/sql-essentials/learning/beginner.md": unitCourseSource("Beginner", 2),
		},
		"capstone-data-pipeline": {
			"en/learn/courses/capstone-data-pipeline/_index.md":                     unitCourseIndex("Capstone Data Pipeline"),
			"en/learn/courses/capstone-data-pipeline/overview.md":                   unitCourseSource("Overview", 0),
			"en/learn/courses/capstone-data-pipeline/learning/_index.md":            unitCourseSource("Learning", 0),
			"en/learn/courses/capstone-data-pipeline/learning/capstone/_index.md":   unitCourseSource("Capstone", 0),
			"en/learn/courses/capstone-data-pipeline/learning/capstone/overview.md": unitCourseSource("Capstone Overview", 1),
		},
		"capstone-first-working-software": {
			"en/learn/courses/capstone-first-working-software/_index.md":   unitCourseIndex("Capstone First Working Software"),
			"en/learn/courses/capstone-first-working-software/overview.md": unitCourseSource("Overview", 0),
		},
		"just-enough-python": {
			"en/learn/courses/just-enough-python/learning/_index.md":   unitCourseSource("Learning", 0),
			"en/learn/courses/just-enough-python/learning/overview.md": unitCourseSource("Overview", 0),
		},
	}
}

// StepCourseIsOpenOnItsLandingPage starts the default corpus, stages the named course for the unit adapter, and opens the
// course landing page.
func (w *World) StepCourseIsOpenOnItsLandingPage(course string) error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	if w.adapter == "unit" {
		files, ok := unitStartCourses()[course]
		if !ok {
			return fail("the unit adapter has no double for course %q", course)
		}
		repo := strings.TrimPrefix(unitRepoRoot, "/")
		for rel, body := range files {
			w.unitTree[path.Join(repo, "apps/ayokoding-web/content", rel)] = &fstest.MapFile{Data: []byte(body)}
		}
	}
	if err := w.launch(); err != nil {
		return err
	}
	w.courseStart = courseStartState{}
	return w.get("/en/learn/courses/" + course)
}

// StepLearnerActivatesStartCourse follows the start link of the landing page the scenario opened.
func (w *World) StepLearnerActivatesStartCourse() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	match := courseStartLink.FindStringSubmatch(w.body)
	if match == nil {
		return fail("the course landing lists no Start course link")
	}
	w.courseStart.target = match[1]
	return w.get(match[1])
}

// StepStartCourseOpensThePage checks the start link opened the named page with status 200.
func (w *World) StepStartCourseOpensThePage(page string) error {
	if w.courseStart.target != page {
		return fail("Start course leads to %q, want %q", w.courseStart.target, page)
	}
	return w.mustStatus(http.StatusOK)
}

// StepPageNotInsideFolderWithoutIndex checks the folder that holds the opened page answers with its own index page.
func (w *World) StepPageNotInsideFolderWithoutIndex() error {
	folder := path.Dir(w.courseStart.target)
	if err := w.get(folder); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return fail("the folder %s of the start page has no index page: %v", folder, err)
	}
	return nil
}

// StepCourseHasNoPublishedPageInIndonesianLocale names the fixture course that has English pages and no Indonesian page.
func (w *World) StepCourseHasNoPublishedPageInIndonesianLocale() error {
	w.courseID = "web"
	return nil
}

// StepReaderOpensCourseInIndonesianLocale opens the named course's landing page in the Indonesian locale.
func (w *World) StepReaderOpensCourseInIndonesianLocale() error {
	w.pathID = "/id/learn/courses/" + w.courseID
	return w.get(w.pathID)
}

// StepReaderShownLocalizedNotFound checks the response is the localized not-found page with status 404.
func (w *World) StepReaderShownLocalizedNotFound() error {
	if err := w.mustStatus(http.StatusNotFound); err != nil {
		return err
	}
	return w.StepPageIsLocalizedNotFoundPage()
}

// StepIndonesianSitemapDoesNotListCourse checks the sitemap lists the course's English landing and no Indonesian one.
func (w *World) StepIndonesianSitemapDoesNotListCourse() error {
	if err := w.get("/sitemap.xml"); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustContain("/en/learn/courses/" + w.courseID + "</loc>"); err != nil {
		return err
	}
	return w.mustNotContain("/id/learn/courses/" + w.courseID + "</loc>")
}

// StepArchivedPageShowsNoCourseProgressCard checks a legacy page renders no course progress card or course context bar.
func (w *World) StepArchivedPageShowsNoCourseProgressCard() error {
	if err := w.mustNotContain("data-course-progress"); err != nil {
		return err
	}
	return w.mustNotContain(`class="lesson-context"`)
}
