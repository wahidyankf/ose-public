// Package bddintegration runs the web-contract corpus through the
// integration driver against a real binary. browser-progress is not in this
// driver's corpus: reg_progress_test.go runs its @real-corpus scenarios, and the
// Playwright home binds it by name.
package bddintegration_test

import (
	"context"
	"testing"

	"github.com/cucumber/godog"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/tests/internal/glue"
)

// Behaviour corpus bindings (contract C13). Every feature this driver runs
// has no exemption at this level, so it is referenced whole. browser-progress
// is bound by name in reg_progress_test.go and the Playwright home (both
// integration-level files).
//
// @scenario specs/apps/ayokoding/web/behaviours/content/content-rendering.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/content/last-updated.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/content/content-rendering-http.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/content/content-tree-routes.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/courses/course-catalog-and-paths.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/discovery/discovery-documents.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/discovery/http-caching.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/local-development/local-development.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/local-development/local-development-http.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/navigation/entry-pages.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/navigation/entry-pages-http.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/navigation/routes-and-navigation.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/navigation/routes-and-navigation-http.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/operations/operational-readiness.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/navigation/url-compatibility.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/parity-tools/parity-tools.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/search/search.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/search/search-http.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/shell/bilingual-shell.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/tools/ai-benchmark.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/tools/cost-of-living-calculator.feature: *

// TestContract runs the non-exempt web-contract corpus against real listeners
// and fixture roots.
//
//nolint:paralleltest // it builds its own binary into the shared glue.SuiteBinary and binds the fixed test port 3191, as TestBrowserProgressPathLanding does
func TestContract(t *testing.T) {
	// The integration suite runs under the integration adapter or with no
	// adapter named; any other adapter must not reach this suite silently.
	if adapter, _ := glue.RequestedAdapter(); adapter != "" && adapter != "integration" {
		t.Fatalf("bdd-integration suite owns the integration adapter, got %q", adapter)
	}
	binary, err := glue.BuildBinary(t)
	if err != nil {
		t.Fatalf("integration binary must build: %v", err)
	}
	features, err := glue.IntegrationCorpus()
	if err != nil {
		t.Fatal(err)
	}
	glue.SuiteBinary = binary
	driver := &glue.BinaryDriver{Binary: binary}
	if stop, err := driver.Setup(t); err != nil {
		t.Fatal(err)
	} else {
		defer stop()
	}
	suite := godog.TestSuite{
		Name: "web-contract-integration",
		ScenarioInitializer: func(ctx *godog.ScenarioContext) {
			world := glue.NewWorld("integration")
			ctx.After(func(ctx context.Context, _ *godog.Scenario, _ error) (context.Context, error) {
				world.CloseScenario()
				return ctx, nil
			})
			registerCommonSteps(ctx, world)
			registerShellSteps(ctx, world)
			registerRoutesSteps(ctx, world)
			registerURLCompatibilitySteps(ctx, world)
			registerContentSteps(ctx, world)
			registerLastUpdatedSteps(ctx, world)
			registerContentTreeSteps(ctx, world)
			registerEntryPagesSteps(ctx, world)
			registerCoursesSteps(ctx, world)
			registerSearchSteps(ctx, world)
			registerDiscoverySteps(ctx, world)
			registerCachingSteps(ctx, world)
			registerToolsSteps(ctx, world)
			registerLocaldevSteps(ctx, world)
			registerOperationsSteps(ctx, world)
			registerParityToolsSteps(t, ctx)
			registerPixelDiffSteps(t, ctx)
		},
		Options: &godog.Options{
			Format: "pretty",
			Paths:  features,
			Strict: true,
		},
	}
	if status := suite.Run(); status != glue.Success {
		t.Fatalf("godog suite exited %d", status)
	}
}
