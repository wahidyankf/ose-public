package wiring

import (
	"reflect"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestTheTestFixtureMatchesTheWiredFixture proves the canned Deps the web package's tests build for themselves equal the
// Deps SeedFixtureDeps wires for the binary, for every fixture, so the handler tests serve what a selected fixture serves.
func TestTheTestFixtureMatchesTheWiredFixture(t *testing.T) {
	t.Parallel()
	for _, name := range []string{"", web.FixtureParity, web.FixtureUnavailableCatalog} {
		wired := SeedFixtureDeps(name, web.CannedSources())
		canned := web.FixtureDeps(name, web.CannedSources(), cannedData(name))
		if !reflect.DeepEqual(wired, canned) { //nolint:govet // both sides come from the same constructors, so equal errors are the same values
			t.Fatalf("fixture %q: the wired Deps differ from the canned Deps", name)
		}
	}
}
