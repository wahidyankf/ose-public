package bddintegration

import (
	"context"
	"testing"

	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

// browserProgressFeature is the one browser-progress scenario the integration driver runs: the path landing's progress
// hooks on the real binary (AYB-064). The rest of the feature is bound by name in the Playwright home, and the feature
// is excluded from the whole-corpus run by IntegrationCorpus.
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
}

// TestBrowserProgressPathLanding runs the @real-corpus scenario of the browser progress feature against a real binary.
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
