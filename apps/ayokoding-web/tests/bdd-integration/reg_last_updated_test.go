package bddintegration

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

// registerLastUpdatedSteps binds the server-contract scenario only. The browser-zone and no-JavaScript scenarios are
// exempt at this level, so their steps are not bound here.
func registerLastUpdatedSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Given(`^a published (lesson|section) has a publication instant$`, world.StepPublishedPageHasPublicationInstant)
	ctx.When(`^the reader opens the dated (lesson|section) with its browser scripts unavailable$`, world.StepReaderOpensDatedPage)
	ctx.Then(`^the last-updated time element carries that instant in RFC 3339 UTC$`, world.StepLastUpdatedCarriesUTCInstant)
	ctx.Then(`^the visible last-updated date is the UTC calendar date$`, world.StepVisibleLastUpdatedIsUTCDate)
}
