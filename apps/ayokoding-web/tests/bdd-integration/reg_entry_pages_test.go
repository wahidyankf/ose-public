package bddintegration_test

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

func registerEntryPagesSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Given(`^the corpus has sections and the manifests define paths$`, world.StepEntryGivenSectionsAndPaths)
	ctx.When(`^a reader requests a locale landing page$`, world.StepEntryWhenLandingRequested)
	ctx.Then(`^the page shows a card for each top-level section and for each landing path$`, world.StepEntryThenCardForEachSectionAndPath)
	ctx.Then(`^no card names an item that the corpus or manifests do not contain$`, world.StepEntryThenNoCardForMissingItem)
	ctx.Then(`^each landing path card shows its course count as a tinted uppercase badge$`, world.StepEachLandingBadgeIsHued)
	ctx.Then(`^each landing path card takes the accent fill and the medium shadow on hover$`, world.StepLandingPathCardsHoverAccentAndShadow)
	ctx.Then(`^each Explore card takes the accent fill on hover without a shadow$`, world.StepExploreCardsHoverAccentNoShadow)
	ctx.Then(`^each Explore card sets its description directly under its title$`, world.StepExploreCardsDescriptionUnderTitle)
	ctx.Given(`^the English tree has two top-level sections and the Indonesian tree has three$`, world.StepEntryGivenTwoAndThreeSections)
	ctx.When(`^a reader requests the browse page of each locale$`, world.StepEntryWhenBrowseRequested)
	ctx.Then(`^each page lists exactly its locale's sections with links in that locale$`, world.StepEntryThenBrowseListsSections)
	ctx.When(`^a reader requests the tools index in a locale$`, world.StepEntryWhenToolsRequested)
	ctx.Then(`^both tools appear with that locale's link text and description$`, world.StepEntryThenBothToolsAppear)
	ctx.Then(`^each link opens its tool page$`, world.StepEntryThenEachToolLinkOpens)
	ctx.Then(`^each landing path pill keeps the card's side rhythm$`, world.StepLandingPathPillKeepsSideRhythm)
}
