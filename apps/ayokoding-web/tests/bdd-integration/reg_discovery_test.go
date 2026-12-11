package bddintegration_test

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

func registerDiscoverySteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.When(`^a reader requests a published content page$`, world.StepReaderRequestsPublishedContentPage)
	ctx.Then(`^its HTML contains the current title, description, and canonical URL$`, world.StepHTMLContainsCurrentTitleDescriptionCanonicalURL)
	ctx.Step(`^alternate-language links identify only available translations$`, world.StepAlternateLanguageLinksIdentifyOnlyAvailableTrans)
	ctx.Given(`^the corpus contains published pages, draft pages, and a removed page$`, world.StepCorpusContainsPublishedPagesDraftPagesRemovedPag)
	ctx.When(`^a crawler requests the sitemap$`, world.StepCrawlerRequestsSitemap)
	ctx.Then(`^it receives a successful XML sitemap response$`, world.StepReceivesSuccessfulXMLSitemapResponse)
	ctx.Step(`^the sitemap lists canonical published routes$`, world.StepSitemapListsCanonicalPublishedRoutes)
	ctx.Step(`^draft and removed routes are absent$`, world.StepDraftRemovedRoutesAbsent)
	ctx.When(`^a reader requests the RSS feed$`, world.StepReaderRequestsRssFeed)
	ctx.Then(`^it receives a successful XML feed response$`, world.StepReceivesSuccessfulXMLFeedResponse)
	ctx.Step(`^feed entries have the existing ordering, metadata, and canonical destinations$`, world.StepFeedEntriesHaveExistingOrderingMetadataCanonical)
	ctx.Step(`^draft pages are absent$`, world.StepDraftPagesAbsent)
	ctx.When(`^a crawler requests the robots document$`, world.StepCrawlerRequestsRobotsDocument)
	ctx.Then(`^it receives a successful plain-text robots response$`, world.StepReceivesSuccessfulPlainTextRobotsResponse)
	ctx.Step(`^the crawling directives and sitemap reference match the current site contract$`, world.StepCrawlingDirectivesSitemapReferenceMatchCurrentSi)
	ctx.Step(`^its canonical link uses the configured origin$`, world.StepCanonicalLinkUsesConfiguredOrigin)
	ctx.Step(`^the sitemap lists every canonical route class under the configured origin$`, world.StepSitemapListsEveryCanonicalRouteClassUnderConfiguredOrigin)
	ctx.Step(`^the sitemap lists no more than 50000 URLs$`, world.StepSitemapListsNoMoreThan50000Urls)
	ctx.Step(`^the sitemap stays within 50 MB$`, world.StepSitemapStaysWithin50MB)
	ctx.Step(`^each feed entry links under the configured origin$`, world.StepEachFeedEntryLinksUnderConfiguredOrigin)
	ctx.Step(`^each dated feed entry carries its publication date as pubDate$`, world.StepEachDatedFeedEntryCarriesPubDate)
	ctx.Step(`^the sitemap reference is an absolute URL under the configured origin$`, world.StepSitemapReferenceAbsoluteUnderConfiguredOrigin)
}
