package bddintegration_test

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

func registerURLCompatibilitySteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Given(`^an old address of the previous site leads through a chain of redirects$`, world.StepChainGivenOldAddress)
	ctx.When(`^a reader follows that chain from the old address$`, world.StepChainWhenFollowed)
	ctx.Then(`^the reader reaches a page that answers 200$`, world.StepChainThenPageAnswers200)
	ctx.Then(`^the chain takes no more than five hops$`, world.StepChainThenFiveHopsAtMost)
	ctx.Given(`^the inventory of the previous site's URLs and redirect sources$`, world.StepInventoryOfPreviousSite)
	ctx.When(`^a crawler requests each one$`, world.StepCrawlerRequestsEachOne)
	ctx.Then(`^each answers 200, or a chain of at most five permanent 308 responses that ends in 200$`, world.StepEachAnswersOrChain)
	ctx.Then(`^none answers 404$`, world.StepNoneAnswersNotFound)
	ctx.Given(`^the new site's sitemap lists its canonical URLs$`, world.StepSitemapListsCanonicalURLs)
	ctx.When(`^a crawler requests each listed URL$`, world.StepCrawlerRequestsEachListedURL)
	ctx.Then(`^each answers 200 without a redirect$`, world.StepEachAnswers200WithoutRedirect)
	ctx.Then(`^the response is the ordinary not-found page without internals$`, world.StepResponseOrdinaryNotFoundWithoutInternals)
}
