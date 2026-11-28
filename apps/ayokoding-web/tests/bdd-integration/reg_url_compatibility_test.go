package bddintegration

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

func registerUrlCompatibilitySteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Given(`^an old address of the previous site leads through a chain of redirects$`, world.StepChainGivenOldAddress)
	ctx.When(`^a reader follows that chain from the old address$`, world.StepChainWhenFollowed)
	ctx.Then(`^the reader reaches a page that answers 200$`, world.StepChainThenPageAnswers200)
	ctx.Then(`^the chain takes no more than five hops$`, world.StepChainThenFiveHopsAtMost)
}
