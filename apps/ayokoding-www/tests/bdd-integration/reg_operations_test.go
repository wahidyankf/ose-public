package bddintegration_test

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/tests/internal/glue"
)

func registerOperationsSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Then(`^the response status is 200$`, world.StepResponseStatus200)
	ctx.Then(`^the response status is 503$`, world.StepResponseStatus503)
	ctx.Then(`^the response body is "([^"]*)"$`, world.StepResponseBodyIs)
	ctx.Then(`^the response carries the DR-48 security headers$`, world.StepResponseCarriesSecurityHeaders)
	ctx.Then(`^the response names no server software$`, world.StepResponseNamesNoServerSoftware)
	ctx.Given(`^the content catalog is still loading$`, world.StepContentCatalogLoading)
	ctx.Given(`^a visitor has begun a request for a large asset that is still in progress$`, world.StepVisitorBeganLargeRequest)
	ctx.When(`^SIGTERM arrives$`, world.StepSigtermArrives)
	ctx.When(`^the visitor finishes the request$`, world.StepVisitorFinishesRequest)
	ctx.Then(`^a visitor requesting "([^"]*)" does not receive status 200$`, world.StepVisitorDoesNotGetStatus200)
	ctx.Then(`^the app exits with status 0 within (\d+) seconds$`, world.StepAppExitsWithin)
}
