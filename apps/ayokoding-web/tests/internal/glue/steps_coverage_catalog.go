package glue

import (
	"net/http"
	"regexp"
	"strings"
)

var (
	htmlLangPattern  = regexp.MustCompile(`<html lang="([a-z]+)"`)
	careerArcPattern = regexp.MustCompile(`data-learn-arc="([^"]+)"`)
	pathCardTitle    = regexp.MustCompile(`class="path-card-title" href="[^"]+">[^<]+</a>`)
)

const pathCardOpen = `<div class="path-card">`

// checkRoleCard checks one path card carries the facts a card shows: its title, its size, its progress, and its action.
func checkRoleCard(card string) error {
	if !pathCardTitle.MatchString(card) {
		return fail("path card has no title link: %.200q", card)
	}
	if !strings.Contains(card, "core phase") && !strings.Contains(card, "courses") {
		return fail("path card does not state its size: %.200q", card)
	}
	if !strings.Contains(card, "data-path-status") || !strings.Contains(card, "data-path-count") {
		return fail("path card does not state its progress: %.200q", card)
	}
	if !strings.Contains(card, "path-card-action") {
		return fail("path card has no action link: %.200q", card)
	}
	return nil
}

// StepRealCorpusHasCareerArcWithPaths points the arc steps at the first career arc the paths hub lists.
func (w *World) StepRealCorpusHasCareerArcWithPaths() error {
	if err := w.StepNoFixtureIsSelected(); err != nil {
		return err
	}
	if err := w.launch(); err != nil {
		return err
	}
	if err := w.get("/en/learn/paths"); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	start := strings.Index(w.body, `data-category="careers"`)
	if start < 0 {
		return fail("the paths hub has no careers category")
	}
	match := careerArcPattern.FindStringSubmatch(w.body[start:])
	if match == nil {
		return fail("the careers category lists no arc")
	}
	w.pathID = "careers/" + match[1]
	return nil
}

// StepEachRoleCardShowsOwnFacts checks every path card on the arc landing carries its own title, size, and progress.
func (w *World) StepEachRoleCardShowsOwnFacts() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	rest := w.body
	cards := 0
	for {
		start := strings.Index(rest, pathCardOpen)
		if start < 0 {
			break
		}
		rest = rest[start:]
		end := strings.Index(rest, "</div>")
		if end < 0 {
			return fail("a role card is not closed")
		}
		if err := checkRoleCard(rest[:end]); err != nil {
			return err
		}
		cards++
		rest = rest[end:]
	}
	if cards == 0 {
		return fail("the arc renders no role card")
	}
	return nil
}

// StepPublishedCourseDeclaresNoPrerequisites points the course steps at a course that declares none.
func (w *World) StepPublishedCourseDeclaresNoPrerequisites() error {
	w.courseID = "go-basics"
	return nil
}

// StepLearnerOpensLandingOfThatCourse opens the English landing of the course the Given named.
func (w *World) StepLearnerOpensLandingOfThatCourse() error {
	return w.get("/en/learn/courses/" + w.courseID)
}

// StepPageHasNoPrerequisitesHeadingOrList checks a course with no declared prerequisites renders neither the section nor its heading.
func (w *World) StepPageHasNoPrerequisitesHeadingOrList() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if err := w.mustNotContain("data-prerequisites"); err != nil {
		return err
	}
	return w.mustNotContain("<h2>Prerequisites</h2>")
}

// StepPageHasExactlyOnePrerequisitesList checks the course page renders its prerequisites section once.
func (w *World) StepPageHasExactlyOnePrerequisitesList() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if n := count(w.body, "data-prerequisites"); n != 1 {
		return fail("course page renders %d prerequisites lists, want exactly 1", n)
	}
	return nil
}

// StepPageHasAtMostOneCoursePathsList checks the course page renders its "This course is part of" list at most once.
func (w *World) StepPageHasAtMostOneCoursePathsList() error {
	if n := count(w.body, `class="course-paths"`); n > 1 {
		return fail("course page renders %d paths lists, want at most 1", n)
	}
	return nil
}

// StepPathsHubLinksToCourseLibrary checks the paths hub closes with a link that reads the locale's label and opens the course library.
func (w *World) StepPathsHubLinksToCourseLibrary(label string) error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	lang := htmlLangPattern.FindStringSubmatch(w.body)
	if lang == nil {
		return fail("the paths hub declares no language")
	}
	return w.mustContain(`<a class="paths-browse" href="/` + lang[1] + `/browse">` + label + ` →</a>`)
}

// StepPageOffersGoHomeLinkToEnglishHome checks the not-found page links its Go Home label to the English home page.
func (w *World) StepPageOffersGoHomeLinkToEnglishHome() error {
	return w.mustContain(`<a href="/en">Go Home</a>`)
}

// StepNavigationSheetLabelsPrimaryLinks checks the phone navigation sheet labels its primary links in the page's language.
func (w *World) StepNavigationSheetLabelsPrimaryLinks(learn, tools string) error {
	lang := htmlLangPattern.FindStringSubmatch(w.body)
	if lang == nil {
		return fail("the page declares no language")
	}
	if err := w.mustContain(`<a href="/` + lang[1] + `/browse">` + learn + `</a>`); err != nil {
		return err
	}
	return w.mustContain(`<a href="/` + lang[1] + `/tools">` + tools + `</a>`)
}

// StepEachCourseRowWithNoCompletedLessonReadsNotStarted checks a path landing renders the Not started status on its course rows.
func (w *World) StepEachCourseRowWithNoCompletedLessonReadsNotStarted() error {
	return requireMarkup(w, "course row", `data-course-status`, `data-status-not-started="Not started"`)
}
