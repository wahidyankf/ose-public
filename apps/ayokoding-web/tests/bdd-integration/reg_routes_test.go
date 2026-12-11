package bddintegration_test

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

func registerRoutesSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.When(`^a visitor requests the root URL$`, world.StepVisitorRequestsRootURL)
	ctx.Then(`^the visitor is redirected to "/en"$`, world.StepVisitorRedirectedEn)
	ctx.Step(`^the redirect does not loop$`, world.StepRedirectDoesLoop)
	ctx.When(`^a visitor requests "([^"]*)"$`, world.StepVisitorRequests)
	ctx.Then(`^the response permanently redirects with status 308 to "([^"]*)"$`, world.StepResponsePermanentlyRedirectsStatus308)
	ctx.Step(`^the query string is preserved$`, world.StepQueryStringPreserved)
	ctx.Step(`^the redirect does not depend on the old page still existing$`, world.StepRedirectDoesDependOldPageStillExisting)
	ctx.When(`^a reader opens a nested published lesson$`, world.StepReaderOpensNestedPublishedLesson)
	ctx.Then(`^the sidebar expands its ancestors and identifies the active page$`, world.StepSidebarExpandsAncestorsIdentifiesActivePage)
	ctx.Then(`^every sidebar link shows its full label as its tooltip$`, world.StepEverySidebarLinkShowsFullLabelAsTooltip)
	ctx.Then(`^the accessible name of each sidebar link is its label alone$`, world.StepSidebarLinkAccessibleNameIsLabelAlone)
	ctx.Step(`^the breadcrumbs link to its current section and course ancestors$`, world.StepBreadcrumbsLinkCurrentSectionCourseAncestors)
	ctx.Step(`^every link stays within the selected locale$`, world.StepEveryLinkStaysWithinSelectedLocale)
	ctx.Given(`^a reader opened a lesson through a valid learning path$`, world.StepReaderOpenedLessonThroughValidLearningPath)
	ctx.When(`^the reader follows the next or previous lesson control$`, world.StepReaderFollowsNextPreviousLessonControl)
	ctx.Then(`^the destination follows the path's current phase and course order$`, world.StepDestinationFollowsPathSCurrentPhaseCourseOrder)
	ctx.Step(`^the path context remains in the destination URL$`, world.StepPathContextRemainsDestinationURL)
	ctx.Given(`^a reader has followed an internal link to another content page$`, world.StepReaderHasFollowedInternalLinkAnotherContentPage)
	ctx.When(`^the reader navigates back$`, world.StepReaderNavigatesBack)
	ctx.Then(`^the previous content route and its URL state are restored$`, world.StepPreviousContentRouteURLStateRestored)
	ctx.Step(`^navigation controls reflect the restored location$`, world.StepNavigationControlsReflectRestoredLocation)
	ctx.When(`^a reader opens a legacy archived page$`, world.StepReaderOpensLegacyArchivedPage)
	ctx.Then(`^the archived page shows its title and canonical body$`, world.StepLegacyPageServesCanonicalContent)
	ctx.Then(`^the archived page shows no course progress card$`, world.StepArchivedPageShowsNoCourseProgressCard)
	ctx.When(`^a reader opens the "([^"]*)" page in the "([^"]*)" locale$`, world.StepReaderOpensPageInLocale)
	ctx.Then(`^the page lists its entries in the "([^"]*)" locale$`, world.StepPageListsEntriesInLocale)
	ctx.Then(`^the response shows a retry page with its heading, text, and Try again control$`, world.StepResponseIsRetryPage)
	ctx.Then(`^the paths hub links to the course library with the label "([^"]*)"$`, world.StepPathsHubLinksToCourseLibrary)
	ctx.Then(`^the page offers a "Go Home" link to the English home page$`, world.StepPageOffersGoHomeLinkToEnglishHome)
}
