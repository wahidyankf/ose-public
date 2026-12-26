package redirect

import (
	_ "embed"
	"encoding/json"
	"net/http"
	"slices"
	"testing"
)

// driftExport is the redirect table of the www modules, written once by the
// recorded Node command in the P3-Inventory unit. The drift test below compares
// the ordered Go table with it rule by rule, so a change to either side fails.
//
//go:embed testdata/www-redirects.json
var driftExport []byte

// driftAllowlist names the only rules whose status may differ from the export.
// The export keeps the three by-example parents temporary (307); the owner's
// rule D14 requires the new app to answer them 308.
func driftAllowlist() []string {
	return []string{
		"/en/learn/software-engineering/software-architecture/by-example",
		"/en/learn/software-engineering/system-design/by-example",
		"/en/learn/information-security/by-example",
	}
}

// statusOfPermanence maps a permanent flag to the status the redirect answers.
func statusOfPermanence(permanent bool) int {
	if permanent {
		return http.StatusPermanentRedirect
	}
	return http.StatusTemporaryRedirect
}

// ruleDiffersAllowed compares one Go rule with its export rule. Source and destination must match; it reports whether
// the status differs, which only an allowlisted by-example parent may, from the export's 307 to the table's 308.
func ruleDiffersAllowed(t *testing.T, index int, got redirectRule, want committedRedirect) bool {
	t.Helper()
	if got.source != want.Source {
		t.Fatalf("rule %d source = %q, export has %q", index, got.source, want.Source)
	}
	if got.destination != want.Destination {
		t.Fatalf("rule %q destination = %q, export has %q", want.Source, got.destination, want.Destination)
	}
	gotStatus, wantStatus := statusOfPermanence(got.permanent), statusOfPermanence(want.Permanent)
	if gotStatus == wantStatus {
		return false
	}
	if !slices.Contains(driftAllowlist(), want.Source) || wantStatus != http.StatusTemporaryRedirect || gotStatus != http.StatusPermanentRedirect {
		t.Fatalf("rule %q status = %d, export has %d, and it is not an allowlisted by-example parent", want.Source, gotStatus, wantStatus)
	}
	return true
}

func TestRedirectTableMatchesWwwExportRuleByRule(t *testing.T) {
	t.Parallel()
	var export []committedRedirect
	if err := json.Unmarshal(driftExport, &export); err != nil {
		t.Fatalf("export is not a JSON rule list: %v", err)
	}
	table := orderedRules()
	if len(table) != len(export) {
		t.Fatalf("Go table holds %d rules, export holds %d", len(table), len(export))
	}
	differing := map[string]bool{}
	for index, want := range export {
		if ruleDiffersAllowed(t, index, table[index], want) {
			differing[want.Source] = true
		}
	}
	for _, source := range driftAllowlist() {
		if !differing[source] {
			t.Fatalf("allowlisted rule %q no longer differs from the export; remove it from the allowlist", source)
		}
	}
}
