package bddintegration_test

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

func registerOperationsSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Then(`^the response status is 200$`, world.StepResponseStatus200)
	ctx.Then(`^the response body is "([^"]*)"$`, world.StepResponseBodyIs)
	ctx.Then(`^the response carries the DR-48 security headers$`, world.StepResponseCarriesSecurityHeaders)
}
