package bddintegration_test

import (
	"context"
	"testing"

	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

// browserProgressFeature is the browser-progress feature the integration driver runs against a real binary, limited to
// its @real-corpus scenarios by the Tags option below (AYB-064). The whole-corpus run leaves the feature out
// (IntegrationCorpus), and the Playwright home binds its scenarios by name too.
const browserProgressFeature = "../../../../specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature"

// registerPathProgressSteps binds the path landing progress steps to the integration world.
func registerPathProgressSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Given(`^the reader has completed lessons of a core course in this browser$`, world.StepReaderCompletedLessonsOfCoreCourseInBrowser)
	ctx.When(`^the reader opens the landing page of a path that contains the course$`, world.StepReaderOpensPathLandingContainingCourse)
	ctx.Then(`^the start card counts the core courses the reader has finished$`, world.StepStartCardCountsCoreCoursesFinished)
	ctx.Then(`^each phase counts the courses the reader has finished$`, world.StepEachPhaseCountsCoursesFinished)
	ctx.Then(`^each course row reads "In progress" or "Done" from its completed lessons$`, world.StepEachCourseRowReadsInProgressOrDone)
	ctx.Then(`^each extension summary counts the courses the reader has finished$`, world.StepEachExtensionSummaryCountsCoursesFinished)
	ctx.Then(`^each phase line reads "Not started", "In progress", or "Done" from its completed courses$`, world.StepEachPhaseLineReadsStatusIconMeter)
	ctx.Given(`^a reader has no saved progress$`, world.StepReaderHasSavedProgress)
	ctx.Given(`^the real corpus has a published learning lesson$`, world.StepRealCorpusHasPublishedLearningLesson)
	ctx.When(`^the reader marks that lesson complete and reloads it$`, world.StepReaderMarksThatLessonCompleteReloadsIt)
	ctx.Then(`^that lesson remains marked complete$`, world.StepThatLessonRemainsMarkedComplete)
	ctx.Then(`^each course row with no completed lesson reads "Not started"$`, world.StepEachCourseRowWithNoCompletedLessonReadsNotStarted)
}

// registerContinueSteps binds the Continue card, the course start control, and the visit record steps (AYB-096 to AYB-100)
// to the integration world. The steps read the server markup, so they bind the same glue as the unit adapter.
func registerContinueSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Given(`^a reader has completed the first page of a course in this browser$`, world.StepReaderCompletedFirstPageOfCourse)
	ctx.Given(`^a reader has completed the first page of a course opened with its path in this browser$`, world.StepReaderCompletedFirstPageOfCourseOpenedWithPath)
	ctx.Given(`^a reader has completed every core course of a path opened in this browser$`, world.StepReaderCompletedEveryCoreCourseOfPath)
	ctx.Given(`^a reader has completed every page of a course in this browser$`, world.StepReaderCompletedEveryPageOfCourse)
	ctx.When(`^the reader opens the Learn home$`, world.StepReaderOpensLearnHome)
	ctx.When(`^the reader opens the course landing page$`, world.StepReaderOpensCourseLandingPage)
	ctx.When(`^the reader opens the course landing page with its path$`, world.StepReaderOpensCourseLandingWithPath)
	ctx.When(`^the reader opens a lesson of a course without its path$`, world.StepReaderOpensLessonOfCourse)
	ctx.Then(`^the Continue card names that course$`, world.StepContinueCardNamesCourse)
	ctx.Then(`^the card's primary control links to the course's next unfinished page$`, world.StepContinueCardLinksNextUnfinishedPage)
	ctx.Then(`^the Continue card reads "([^"]*)" and names that path$`, world.StepContinueCardReadsAndNamesPath)
	ctx.Then(`^the card's primary control links to the course's next unfinished page with the path kept in the link$`, world.StepContinueCardLinksNextUnfinishedPageWithPath)
	ctx.Then(`^the Continue card says the reader finished the core of that path$`, world.StepContinueCardSaysCoreFinished)
	ctx.Then(`^the card's primary control links to the path page$`, world.StepContinueCardPrimaryLinksPathPage)
	ctx.Then(`^the Continue card reads "([^"]*)"$`, world.StepContinueCardReads)
	ctx.Then(`^the card's primary control links to the career paths$`, world.StepContinueCardPrimaryLinksCareerPaths)
	ctx.Then(`^the course status reads "([^"]*)" and shows the (circle|dashed circle|check circle) icon$`, world.StepCourseStatusShowsIcon)
	ctx.Then(`^the stored record names that course as the last course and that path as the last path$`, world.StepVisitRecordNamesCourseAndPath)
	ctx.Then(`^the stored record names that course as the last course and no path$`, world.StepVisitRecordNamesCourseWithoutPath)
	ctx.Then(`^the start control reads "([^"]*)" and names the next unfinished page$`, world.StepCourseStartNamesNextUnfinishedPage)
	ctx.Then(`^the start control links to that page$`, world.StepCourseStartLinksNextPage)
	ctx.Then(`^the start control reads "([^"]*)"$`, world.StepCourseStartReads)
	ctx.Then(`^the start control links to the first page of the course$`, world.StepCourseStartLinksFirstPage)
	ctx.Given(`^a reader has completed the first page of the English-only course in this browser$`, world.StepReaderCompletedFirstPageOfEnglishOnlyCourse)
	ctx.When(`^the reader opens the Indonesian Learn home$`, world.StepReaderOpensIndonesianLearnHome)
	ctx.Then(`^the Continue card names the English-only course$`, world.StepContinueCardNamesEnglishOnlyCourse)
	ctx.Then(`^the card's primary control links to the English-only course's next unfinished page$`, world.StepContinueCardLinksEnglishOnlyNextPage)
}

// TestBrowserProgressPathLanding runs the @real-corpus scenarios of the browser progress feature against a real binary.
// The path landing scenario's by-name reference sits in the Playwright home.
//
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: An extension summary counts the courses the reader has finished
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: A phase line reads its status word, icon, and meter from its count
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: The course landing status shows the icon of its state
// @scenario specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature: Completion on a real lesson survives a reload
//
//nolint:paralleltest // it builds its own binary into the shared glue.SuiteBinary and binds the fixed test port 3191, as TestContract does
func TestBrowserProgressPathLanding(t *testing.T) {
	binary, err := glue.BuildBinary(t)
	if err != nil {
		t.Fatalf("integration binary must build: %v", err)
	}
	glue.SuiteBinary = binary
	driver := &glue.BinaryDriver{Binary: binary}
	if stop, err := driver.Setup(t); err != nil {
		t.Fatal(err)
	} else {
		defer stop()
	}
	suite := godog.TestSuite{
		Name: "browser-progress-path-landing",
		ScenarioInitializer: func(ctx *godog.ScenarioContext) {
			world := glue.NewWorld("integration")
			ctx.After(func(ctx context.Context, _ *godog.Scenario, _ error) (context.Context, error) {
				world.CloseScenario()
				return ctx, nil
			})
			registerCommonSteps(ctx, world)
			registerPathProgressSteps(ctx, world)
			registerContinueSteps(ctx, world)
			// AYB-119's @real-corpus scenario starts with no fixture selected.
			registerLocaldevSteps(ctx, world)
		},
		Options: &godog.Options{
			Format: "pretty",
			Paths:  []string{browserProgressFeature},
			Tags:   "@real-corpus",
			Strict: true,
		},
	}
	if status := suite.Run(); status != glue.Success {
		t.Fatalf("godog suite exited %d", status)
	}
}
