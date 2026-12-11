package bddintegration_test

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

// registerLastUpdatedSteps binds every last-updated step at the integration level. The zone is a browser precondition,
// so its Given records nothing here, and the server's share of the zone behaviour is the hook the browser rewrites.
func registerLastUpdatedSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Given(`^a published (lesson|section) has a publication instant$`, world.StepPublishedPageHasPublicationInstant)
	ctx.Given(`^the reader's browser time zone has a different calendar date from that instant's UTC date$`, world.StepReaderBrowserZoneDiffers)
	ctx.When(`^the reader opens the dated (lesson|section)$`, world.StepReaderOpensDatedPage)
	ctx.When(`^the reader opens the dated (lesson|section) with its browser scripts unavailable$`, world.StepReaderOpensDatedPage)
	ctx.Then(`^the last-updated time element carries that instant in RFC 3339 UTC$`, world.StepLastUpdatedCarriesUTCInstant)
	ctx.Then(`^the visible last-updated date is the UTC calendar date$`, world.StepVisibleLastUpdatedIsUTCDate)
	ctx.Then(`^the visible last-updated date is the calendar date in the reader's browser time zone$`, world.StepVisibleLastUpdatedIsReaderZoneDate)
}
