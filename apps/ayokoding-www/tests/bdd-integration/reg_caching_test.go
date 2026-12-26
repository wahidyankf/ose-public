package bddintegration_test

import (
	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-www/tests/internal/glue"
)

func registerCachingSteps(ctx *godog.ScenarioContext, world *glue.World) {
	ctx.Given(`^a reader holds a page response and its validator$`, world.StepReaderHoldsPageResponseAndValidator)
	ctx.When(`^the reader requests the same page with that validator$`, world.StepReaderRequestsSamePageWithValidator)
	ctx.Then(`^the response is 304 with no body$`, world.StepResponseIs304WithNoBody)
	ctx.Then(`^its cache headers equal the original response's$`, world.StepCacheHeadersEqualOriginal)
	ctx.When(`^a reader requests a (search fragment|missing page)$`, world.StepReaderRequestsUncachedCase)
	ctx.Then(`^the response carries Cache-Control no-store$`, world.StepResponseCarriesNoStore)
	ctx.Given(`^the catalog is unavailable$`, world.StepCatalogIsUnavailable)
	ctx.When(`^a reader requests a page$`, world.StepReaderRequestsCatalogPage)
	ctx.Given(`^two different pages with the same locale$`, world.StepTwoDifferentPagesSameLocale)
	ctx.When(`^a reader requests each page$`, world.StepReaderRequestsEachPage)
	ctx.Then(`^the two ETag values differ$`, world.StepTwoEtagValuesDiffer)
	ctx.Given(`^a fingerprinted asset$`, world.StepFingerprintedAsset)
	ctx.Given(`^the same asset requested without its fingerprint$`, world.StepSameAssetWithoutFingerprint)
	ctx.Given(`^a permanent redirect$`, world.StepPermanentRedirect)
	ctx.When(`^a reader requests it$`, world.StepReaderRequestsCachingTarget)
	ctx.Then(`^the response carries Cache-Control public, max-age=31536000, immutable$`, world.StepResponseCarriesImmutableAssetPolicy)
	ctx.Then(`^the response carries Cache-Control public, max-age=0, must-revalidate and an ETag$`, world.StepResponseRevalidatesWithEtag)
	ctx.Then(`^the response carries Cache-Control public, max-age=3600$`, world.StepResponseCarriesRedirectPolicy)
	ctx.When(`^a reader requests a fingerprinted asset, a missing page and a permanent redirect$`, world.StepReaderRequestsAssetMissingPageRedirect)
	ctx.Then(`^each response carries the DR-48 security headers$`, world.StepEachResponseCarriesSecurityHeaders)
}
