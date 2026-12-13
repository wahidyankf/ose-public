package bddintegration_test

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

func registerContentTreeSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Given(`^the corpus holds the first page of each kind of authored page$`, world.StepTreeGivenFirstPageOfEachKind)
	ctx.When(`^a reader requests the canonical path of each of those pages$`, world.StepTreeWhenEachPageRequested)
	ctx.Then(`^every request answers 200$`, world.StepTreeThenEveryRequestAnswers200)
	ctx.Then(`^each page is served in its own locale$`, world.StepTreeThenEachPageInItsLocale)
	ctx.Given(`^a nested lesson sits in a folder under its learning track$`, world.StepTreeGivenNestedLesson)
	ctx.When(`^a reader requests the lesson with that folder left out$`, world.StepTreeWhenCollapsedRequested)
	ctx.Then(`^the lesson's full path answers 200$`, world.StepTreeThenFullPathAnswers200)
	ctx.Given(`^a section holds child pages with authored weights and titles$`, world.StepTreeGivenSectionChildren)
	ctx.When(`^a reader requests the section's path$`, world.StepTreeWhenSectionRequested)
	ctx.Then(`^the section lists each child in weight order, then by title$`, world.StepTreeThenSectionListsChildren)
	ctx.When(`^a reader requests the path "([^"]*)"$`, world.StepTreeWhenPathRequested)
	ctx.Then(`^no response body names the corpus root$`, world.StepTreeThenNoBodyNamesCorpusRoot)
	ctx.Then(`^the response status is 404 or 400$`, world.StepTreeThenStatusNotFoundOrEdgeRefusal)
	ctx.Given(`^a content page sits at the address of a specific route$`, world.StepTreeGivenSpecificAddress)
	ctx.When(`^a reader requests that address$`, world.StepTreeWhenAddressRequested)
	ctx.Then(`^the specific route's page answers$`, world.StepTreeThenSpecificPageAnswers)
	ctx.Then(`^the content page does not answer$`, world.StepTreeThenContentPageDoesNotAnswer)
	ctx.Given(`^a section links each of its child pages in its authored body$`, world.StepTreeGivenLinkedSection)
	ctx.Then(`^each child of the section is linked once in the page content$`, world.StepTreeThenChildrenLinkedOnce)
}
