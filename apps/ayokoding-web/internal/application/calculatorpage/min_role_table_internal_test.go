package calculatorpage

import (
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

// TestRoleLabelUsesTheEnglishLadderLabelOrTheRoleID checks the ladder label and the fallback
// for a role the ladder does not list.
func TestRoleLabelUsesTheEnglishLadderLabelOrTheRoleID(t *testing.T) {
	t.Parallel()
	matrix := calculator.RoleMatrix{Ladder: []calculator.LadderRung{{Role: "senior_swe", Label: calculator.LocalizedString{En: "Senior software engineer", ID: ""}}}}
	if got := roleLabel(matrix, "senior_swe"); got != "Senior software engineer" {
		t.Fatalf("roleLabel = %q", got)
	}
	if got := roleLabel(matrix, "unknown_role"); got != "unknown_role" {
		t.Fatalf("roleLabel fallback = %q", got)
	}
}

// TestTrackLabelExpandsTheCodesAndKeepsOthers covers both codes and an unknown track.
func TestTrackLabelExpandsTheCodesAndKeepsOthers(t *testing.T) {
	t.Parallel()
	labels := map[string]string{"trackIc": "Individual contributor", "trackMgmt": "Management"}
	if trackLabel("ic", labels) != "Individual contributor" || trackLabel("mgmt", labels) != "Management" {
		t.Fatalf("track codes must expand to their copy")
	}
	if trackLabel("other", labels) != "other" {
		t.Fatalf("an unknown track must stay as written")
	}
}

// TestMoneyCellWithoutARateShowsNoFigure checks the missing-rate path: no display or local
// figure, only the USD raw value.
func TestMoneyCellWithoutARateShowsNoFigure(t *testing.T) {
	t.Parallel()
	cell := moneyCell(100, "XYZ", "USD", calculator.FxTable{RatesUSDPerUnit: map[string]float64{}})
	if !cell.Missing || cell.Display != "" || cell.Local != "" || cell.Raw != "100" {
		t.Fatalf("a missing rate must show no figure: %+v", cell)
	}
}

// TestSplitRoleEntriesSortsEachGroupByEssentialSavings checks the order within each group.
func TestSplitRoleEntriesSortsEachGroupByEssentialSavings(t *testing.T) {
	t.Parallel()
	entries := []calculator.CityRoleEntry{
		{Role: "a", Clears: true, EssentialSavingsUSD: 100},
		{Role: "b", Clears: false, EssentialSavingsUSD: -5},
		{Role: "c", Clears: true, EssentialSavingsUSD: 300},
		{Role: "d", Clears: false, EssentialSavingsUSD: 40},
	}
	qualifying, nonQualifying := splitRoleEntries(entries)
	if len(qualifying) != 2 || qualifying[0].Role != "c" || qualifying[1].Role != "a" {
		t.Fatalf("qualifying order = %+v", qualifying)
	}
	if len(nonQualifying) != 2 || nonQualifying[0].Role != "d" || nonQualifying[1].Role != "b" {
		t.Fatalf("non-qualifying order = %+v", nonQualifying)
	}
}

// TestRoleRowViewFlagsProxyAndModerateConfidence checks the confidence flag and the minimum marker.
func TestRoleRowViewFlagsProxyAndModerateConfidence(t *testing.T) {
	t.Parallel()
	table := MinRoleTable{MinRank: 2, T: map[string]string{}}
	proxy := roleRowView(calculator.CityRoleEntry{Confidence: "proxy", Rank: 2, Clears: true}, calculator.RoleMatrix{}, calculator.FxTable{}, table, "en", false)
	if proxy.ConfidenceFlag != "[proxy]" || !proxy.Min {
		t.Fatalf("proxy row = %+v", proxy)
	}
	moderate := roleRowView(calculator.CityRoleEntry{Confidence: "moderate", Rank: 3, Clears: true}, calculator.RoleMatrix{}, calculator.FxTable{}, table, "en", true)
	if moderate.ConfidenceFlag != "[moderate]" || moderate.Min || !moderate.Dimmed {
		t.Fatalf("moderate row = %+v", moderate)
	}
	high := roleRowView(calculator.CityRoleEntry{Confidence: "high"}, calculator.RoleMatrix{}, calculator.FxTable{}, table, "en", false)
	if high.ConfidenceFlag != "" {
		t.Fatalf("a high-confidence row must carry no flag: %q", high.ConfidenceFlag)
	}
}

// TestBuildMinRoleTableWithoutAReadyBaselineShowsNoRows checks that an unready baseline
// leaves the results hidden.
func TestBuildMinRoleTableWithoutAReadyBaselineShowsNoRows(t *testing.T) {
	t.Parallel()
	state := calculator.CalculatorState{MinRole: calculator.MinRoleInputs{BaselineSource: calculator.BaselineReferenceRole, DisplayCurrency: "USD"}}
	table := BuildMinRoleTable(state, calculator.RoleMatrix{}, calculator.FxTable{}, nil, false, 0, "en")
	if table.Ready || len(table.Rows) != 0 || table.NoQualifiers {
		t.Fatalf("an unready baseline must show no results: %+v", table)
	}
	if table.SavingsDisplay {
		t.Fatalf("a USD display must hide the display-currency savings line")
	}
}
