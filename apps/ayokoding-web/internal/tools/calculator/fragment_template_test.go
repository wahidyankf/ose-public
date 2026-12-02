package calculator_test

import (
	"html/template"
	"path/filepath"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/tools/calculator"
)

// fragmentTemplate parses the coordinated htmx fragment template. The
// handler wiring that executes this template in production belongs to the
// bindings packet; this test pins the template name and its data contract.
func fragmentTemplate(t *testing.T) *template.Template {
	t.Helper()
	path := filepath.Join("..", "..", "web", "templates", "calculator-fragment.html")
	costPath := filepath.Join("..", "..", "web", "templates", "calculator-cost.html")
	savingsPath := filepath.Join("..", "..", "web", "templates", "calculator-savings.html")
	minRolePath := filepath.Join("..", "..", "web", "templates", "calculator-minrole.html")
	cityPath := filepath.Join("..", "..", "web", "templates", "calculator-city.html")
	parsed, err := template.ParseFiles(path, costPath, savingsPath, minRolePath, cityPath)
	if err != nil {
		t.Fatalf("ParseFiles: %v", err)
	}
	return parsed
}

func renderFragment(t *testing.T, parsed *template.Template, fragment calculator.FragmentData) string {
	t.Helper()
	var out strings.Builder
	if err := parsed.ExecuteTemplate(&out, "calculator-fragment", fragment); err != nil {
		t.Fatalf("ExecuteTemplate: %v", err)
	}
	return out.String()
}

func TestCalculatorFragmentTemplateRendersEstimate(t *testing.T) {
	dataset, matrix := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "region=asean&country=id&city=jakarta&tab=savings&gross=3000")
	fragment := calculator.BuildFragment(dataset, matrix, state, "en")
	body := renderFragment(t, fragmentTemplate(t), fragment)
	for _, marker := range []string{
		`data-fragment="calculator"`, `data-input-form`, `data-encoded-state="`,
		`data-tool-estimate`, `data-cost`, `data-saving`, `data-min-role`,
		`value="jakarta"`, `value="3000"`, "<dl", "</dl>",
		`<select name="city"`, `<input type="hidden" name="tab"`, `data-filter-reset`,
	} {
		if !strings.Contains(body, marker) {
			t.Fatalf("fragment misses %q", marker)
		}
	}
	if strings.Contains(body, "data-fallback-state") || strings.Contains(body, "data-invalid-filters") {
		t.Fatal("estimate fragment must show neither the fallback nor the invalid state")
	}
}

func TestCalculatorFragmentTemplateRendersFallbackState(t *testing.T) {
	dataset, matrix := loadData(t)
	fragment := calculator.DecodeFragment(mustParseCalculatorQuery(t, "tab=min-role&target=Infinity&city=no-such-city"), dataset, matrix, "en")
	if !fragment.Empty {
		t.Fatal("infinite target must be the empty state")
	}
	if fragment.NeedsCity {
		t.Fatal("a reconciled-away city keeps the fallback behavior, not guidance")
	}
	body := renderFragment(t, fragmentTemplate(t), fragment)
	if !strings.Contains(body, "data-fallback-state") {
		t.Fatal("empty fragment must show the fallback state")
	}
	if strings.Contains(body, "data-tool-estimate") || strings.Contains(body, "data-estimate-guidance") {
		t.Fatal("empty fragment must render no estimate and no guidance")
	}
}

// TestCalculatorFragmentTemplateHidesGuidance checks that a missing city selection renders no estimate, no fallback,
// and no guidance paragraph. The old page shows no such text, so the paragraph is not rendered (P6-Fix-Calc, D36).
// The NeedsCity flag stays in the domain.
func TestCalculatorFragmentTemplateHidesGuidance(t *testing.T) {
	dataset, matrix := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "")
	fragment := calculator.BuildFragment(dataset, matrix, state, "en")
	if !fragment.NeedsCity {
		t.Fatal("a missing city selection must still be reported as NeedsCity")
	}
	body := renderFragment(t, fragmentTemplate(t), fragment)
	if strings.Contains(body, "data-estimate-guidance") {
		t.Fatal("a missing city selection must not render the guidance paragraph")
	}
	if strings.Contains(body, "data-tool-estimate") || strings.Contains(body, "data-fallback-state") {
		t.Fatal("a missing city selection must render neither the estimate nor the fallback state")
	}
}

func TestCalculatorFragmentTemplateRendersInvalidFilters(t *testing.T) {
	dataset, matrix := loadData(t)
	fragment := calculator.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&salary=5000"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), fragment)
	if !strings.Contains(body, "data-invalid-filters") || !strings.Contains(body, "invalid_filters") {
		t.Fatal("invalid fragment must name the invalid_filters state")
	}
}

// The regional filter layout applies only when a region is selected, so the marker follows the region state.
func TestCalculatorFragmentTemplateMarksRegionalFilters(t *testing.T) {
	dataset, matrix := loadData(t)
	regional := calculator.DecodeFragment(mustParseCalculatorQuery(t, "region=asean&country=sg&tab=cost"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), regional)
	if !strings.Contains(body, `data-geo-filters data-region-set`) {
		t.Fatal("a selected region must mark the geo filter group with data-region-set")
	}
	plain := calculator.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost"), dataset, matrix, "en")
	body = renderFragment(t, fragmentTemplate(t), plain)
	if strings.Contains(body, "data-region-set") {
		t.Fatal("an unset region must not mark the geo filter group")
	}
}

// The old page renders school type and area as segmented radio groups (role radiogroup) beside the household
// selects, not as selects. The option values and input names keep the codec's keys.
func TestCalculatorFragmentTemplateUsesSegmentedControlsForSchoolTypeAndArea(t *testing.T) {
	dataset, matrix := loadData(t)
	fragment := calculator.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&region=asean&country=id&city=jakarta&schoolkids=2&schooltype=private&area=rural"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), fragment)
	for _, marker := range []string{
		`role="radiogroup" aria-label="School type"`, `role="radiogroup" aria-label="Area"`,
		`type="radio" name="schooltype" value="private" checked`, `type="radio" name="area" value="rural" checked`,
	} {
		if !strings.Contains(body, marker) {
			t.Fatalf("fragment misses %q", marker)
		}
	}
	for _, gone := range []string{`<select name="schooltype"`, `<select name="area"`} {
		if strings.Contains(body, gone) {
			t.Fatalf("fragment must not render %q", gone)
		}
	}
}

// With no school-age children the old page disables the school-type control and shows its hint. A disabled control
// is not submitted, so the current value stays in a hidden input and the URL keeps it.
func TestCalculatorFragmentTemplateDisablesSchoolTypeWithoutSchoolKids(t *testing.T) {
	dataset, matrix := loadData(t)
	none := calculator.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&schoolkids=0&schooltype=private"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), none)
	for _, marker := range []string{`aria-disabled="true"`, `id="school-type-hint"`, `add school-age children to choose`, `<input type="hidden" name="schooltype" value="private"`} {
		if !strings.Contains(body, marker) {
			t.Fatalf("a household without school-age children must show %q", marker)
		}
	}
	if strings.Contains(body, `type="radio" name="schooltype"`) {
		t.Fatal("a disabled school-type control must not submit radio inputs")
	}
	withKids := calculator.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&schoolkids=2"), dataset, matrix, "en")
	body = renderFragment(t, fragmentTemplate(t), withKids)
	if strings.Contains(body, `id="school-type-hint"`) || !strings.Contains(body, `type="radio" name="schooltype"`) {
		t.Fatal("a household with school-age children must enable the school-type radios and hide the hint")
	}
}

// The old salary input belongs to the savings tab only (labelled, currency indicator, explanation). Other tabs keep the
// value as a hidden input so the URL state survives.
func TestCalculatorFragmentTemplateSalaryInputOnlyOnSavings(t *testing.T) {
	dataset, matrix := loadData(t)
	cost := calculator.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&gross=3000"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), cost)
	if strings.Contains(body, `type="number" name="gross"`) || !strings.Contains(body, `<input type="hidden" name="gross" value="3000"`) {
		t.Fatal("the cost tab must keep gross as a hidden input and show no salary field")
	}
	savings := calculator.DecodeFragment(mustParseCalculatorQuery(t, "tab=savings&gross=3000"), dataset, matrix, "en")
	body = renderFragment(t, fragmentTemplate(t), savings)
	for _, marker := range []string{`id="gross-salary-input"`, `type="number" min="0" name="gross" value="3000"`, `Gross monthly salary (before tax)`, `Currency: USD`} {
		if !strings.Contains(body, marker) {
			t.Fatalf("the savings tab must show %q", marker)
		}
	}
}
