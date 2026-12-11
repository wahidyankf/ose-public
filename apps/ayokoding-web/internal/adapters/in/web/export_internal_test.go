package web

import (
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/fixture"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/shareddata"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/tooldata"
)

// SeedFixtureDeps builds the canned fixture Deps for this package's tests from the fixture and shared-data adapters,
// the same parts wiring.SeedFixtureDeps gives the binary. This package's tests cannot import wiring, which imports this
// package; TestTheTestFixtureMatchesTheWiredFixture in wiring keeps the two equal.
func SeedFixtureDeps(fixtureName string, sources Sources) Deps {
	benchmarkData := tooldata.LoadBenchmark(shareddata.Benchmark)
	calculatorData, matrix := tooldata.LoadCalculator(shareddata.CostOfLiving, shareddata.Fx)
	return FixtureDeps(fixtureName, sources, Canned{
		Pages:      fixture.Pages(),
		Paths:      fixture.Paths(),
		Redirects:  fixture.Redirects(fixtureName),
		Benchmark:  benchmarkData,
		Calculator: calculatorData,
		Matrix:     matrix,
	})
}
