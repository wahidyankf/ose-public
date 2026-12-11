package calculatorpage_test

import (
	"net/url"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/calculatorpage"
)

// TestMinRoleTableRendersOnlyOnTheMinRoleTab checks that the minimum-role table is part of
// the fragment only on its own tab.
func TestMinRoleTableRendersOnlyOnTheMinRoleTab(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	on := calculatorpage.DecodeFragment(url.Values{"tab": {"min-role"}}, dataset, matrix, "en")
	if !on.ShowMinRole {
		t.Fatalf("the min-role tab must show its table")
	}
	off := calculatorpage.DecodeFragment(url.Values{"tab": {"cost"}}, dataset, matrix, "en")
	if off.ShowMinRole {
		t.Fatalf("the cost tab must not show the min-role table")
	}
}

// TestMinRoleTableWaitsForASavingsTarget checks the empty state for a blank savings target,
// with no rows and no ranking.
func TestMinRoleTableWaitsForASavingsTarget(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	blank := calculatorpage.DecodeFragment(url.Values{"tab": {"min-role"}, "baseline": {"savings_target"}}, dataset, matrix, "en")
	table := blank.MinRoleTable
	if !table.ShowEmpty || table.Ready || len(table.Rows) != 0 {
		t.Fatalf("a blank target must show only the empty state: %+v", table)
	}
	if table.T["minRoleEmptyStateMessage"] == "" {
		t.Fatalf("the empty state must carry its copy")
	}
}

// TestMinRoleTableListsQualifyingRowsBeforeTheDivider checks that qualifying rows come first,
// the divider sits after them, and the rows below the bar are dimmed.
func TestMinRoleTableListsQualifyingRowsBeforeTheDivider(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(url.Values{
		"tab": {"min-role"}, "baseline": {"savings_target"}, "target": {"1500"},
	}, dataset, matrix, "en")
	table := fragment.MinRoleTable
	if !table.Ready {
		t.Fatalf("a numeric target must engage the baseline")
	}
	if table.DividerAt < 0 || table.DividerAt > len(table.Rows) {
		t.Fatalf("divider index %d outside %d rows", table.DividerAt, len(table.Rows))
	}
	for index, row := range table.Rows {
		if index < table.DividerAt && row.Dimmed {
			t.Fatalf("row %d is above the divider but dimmed", index)
		}
		if index >= table.DividerAt && !row.Dimmed {
			t.Fatalf("row %d is below the divider but not dimmed", index)
		}
	}
	if table.ShowDivider != (table.DividerAt > 0) {
		t.Fatalf("divider flag %v disagrees with the qualifying count %d", table.ShowDivider, table.DividerAt)
	}
}

// TestMinRoleTableCapsTheBelowBarPreview checks that an unreachable bar leaves no qualifiers,
// shows the closest twelve rows, and counts the rest.
func TestMinRoleTableCapsTheBelowBarPreview(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(url.Values{
		"tab": {"min-role"}, "baseline": {"savings_target"}, "target": {"100000000"},
	}, dataset, matrix, "en")
	table := fragment.MinRoleTable
	if !table.NoQualifiers || table.ShowDivider {
		t.Fatalf("an unreachable bar must leave no qualifiers: %+v", table)
	}
	if len(table.Rows) != 12 {
		t.Fatalf("preview rows = %d, want 12", len(table.Rows))
	}
	if table.NonQualifyingHidden <= 0 {
		t.Fatalf("the rows beyond the preview must be counted")
	}
}

// TestMinRoleTableLocalisesLabelsAndCopy checks the Indonesian caption and track labels.
func TestMinRoleTableLocalisesLabelsAndCopy(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	query := url.Values{"tab": {"min-role"}, "baseline": {"savings_target"}, "target": {"1500"}}
	english := calculatorpage.DecodeFragment(query, dataset, matrix, "en").MinRoleTable
	id := calculatorpage.DecodeFragment(query, dataset, matrix, "id").MinRoleTable
	if english.T["seRolesCaption"] == id.T["seRolesCaption"] {
		t.Fatalf("the caption must be localised: %q", id.T["seRolesCaption"])
	}
	if english.T["trackIc"] != "Individual contributor" || id.T["trackIc"] == english.T["trackIc"] {
		t.Fatalf("track copy = %q / %q", english.T["trackIc"], id.T["trackIc"])
	}
}

// TestMinRoleTableFlagsTheMinimumRole checks that the minimum marker lands only on
// qualifying rows at the lowest qualifying rank.
func TestMinRoleTableFlagsTheMinimumRole(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(url.Values{
		"tab": {"min-role"}, "baseline": {"savings_target"}, "target": {"1500"},
	}, dataset, matrix, "en")
	table := fragment.MinRoleTable
	marked := 0
	for index, row := range table.Rows {
		if !row.Min {
			continue
		}
		marked++
		if index >= table.DividerAt || row.Rank != table.MinRank {
			t.Fatalf("row %d is marked minimum but is not a qualifying row at rank %d", index, table.MinRank)
		}
	}
	if table.DividerAt > 0 && marked == 0 {
		t.Fatalf("a qualifying ladder must mark at least one minimum role")
	}
}
