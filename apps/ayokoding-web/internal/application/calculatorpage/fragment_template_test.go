package calculatorpage_test

import (
	"html/template"
	"path/filepath"
	"regexp"
	"strings"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/calculatorpage"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

// fragmentTemplate parses the coordinated htmx fragment template. The
// handler wiring that executes this template in production belongs to the
// bindings packet; this test pins the template name and its data contract.
func fragmentTemplate(t *testing.T) *template.Template {
	t.Helper()
	path := filepath.Join("..", "..", "adapters", "in", "web", "templates", "calculator-fragment.html")
	costPath := filepath.Join("..", "..", "adapters", "in", "web", "templates", "calculator-cost.html")
	savingsPath := filepath.Join("..", "..", "adapters", "in", "web", "templates", "calculator-savings.html")
	minRolePath := filepath.Join("..", "..", "adapters", "in", "web", "templates", "calculator-minrole.html")
	cityPath := filepath.Join("..", "..", "adapters", "in", "web", "templates", "calculator-city.html")
	parsed, err := template.ParseFiles(path, costPath, savingsPath, minRolePath, cityPath)
	if err != nil {
		t.Fatalf("ParseFiles: %v", err)
	}
	return parsed
}

func renderFragment(t *testing.T, parsed *template.Template, fragment calculatorpage.FragmentData) string {
	t.Helper()
	var out strings.Builder
	if err := parsed.ExecuteTemplate(&out, "calculator-fragment", fragment); err != nil {
		t.Fatalf("ExecuteTemplate: %v", err)
	}
	// The formatter wraps long tags across lines. The markers check attribute order and values, so the comparison
	// runs on whitespace-collapsed markup.
	return strings.Join(strings.Fields(out.String()), " ")
}

// TestCalculatorFragmentFormReplacesRequestInFlight pins hx-sync on the form: a second control change sent while the first
// results request is in flight replaces that request, so no earlier swap lands after the last selection.
func TestCalculatorFragmentFormReplacesRequestInFlight(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "region=asean&country=id&city=jakarta")
	fragment := calculatorpage.BuildFragment(dataset, matrix, state, "en")
	body := renderFragment(t, fragmentTemplate(t), fragment)
	if !strings.Contains(body, `hx-sync="this:replace"`) {
		t.Fatal("the calculator form does not replace the request in flight")
	}
}

func TestCalculatorFragmentTemplateRendersEstimate(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "region=asean&country=id&city=jakarta&tab=savings&gross=3000")
	fragment := calculatorpage.BuildFragment(dataset, matrix, state, "en")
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
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=min-role&target=Infinity&city=no-such-city"), dataset, matrix, "en")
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
	t.Parallel()
	dataset, matrix := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "")
	fragment := calculatorpage.BuildFragment(dataset, matrix, state, "en")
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
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&salary=5000"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), fragment)
	if !strings.Contains(body, "data-invalid-filters") || !strings.Contains(body, "invalid_filters") {
		t.Fatal("invalid fragment must name the invalid_filters state")
	}
}

// The regional filter layout applies only when a region is selected, so the marker follows the region state.
func TestCalculatorFragmentTemplateMarksRegionalFilters(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	regional := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "region=asean&country=sg&tab=cost"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), regional)
	if !strings.Contains(body, `data-geo-filters data-region-set`) {
		t.Fatal("a selected region must mark the geo filter group with data-region-set")
	}
	plain := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost"), dataset, matrix, "en")
	body = renderFragment(t, fragmentTemplate(t), plain)
	if strings.Contains(body, "data-region-set") {
		t.Fatal("an unset region must not mark the geo filter group")
	}
}

// The old page renders school type and area as segmented radio groups (role radiogroup) beside the household
// selects, not as selects. The option values and input names keep the codec's keys.
func TestCalculatorFragmentTemplateUsesSegmentedControlsForSchoolTypeAndArea(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&region=asean&country=id&city=jakarta&schoolkids=2&schooltype=private&area=rural"), dataset, matrix, "en")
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
	t.Parallel()
	dataset, matrix := loadData(t)
	none := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&schoolkids=0&schooltype=private"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), none)
	for _, marker := range []string{`aria-disabled="true"`, `id="school-type-hint"`, `add school-age children to choose`, `<input type="hidden" name="schooltype" value="private"`} {
		if !strings.Contains(body, marker) {
			t.Fatalf("a household without school-age children must show %q", marker)
		}
	}
	if strings.Contains(body, `type="radio" name="schooltype"`) {
		t.Fatal("a disabled school-type control must not submit radio inputs")
	}
	withKids := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&schoolkids=2"), dataset, matrix, "en")
	body = renderFragment(t, fragmentTemplate(t), withKids)
	if strings.Contains(body, `id="school-type-hint"`) || !strings.Contains(body, `type="radio" name="schooltype"`) {
		t.Fatal("a household with school-age children must enable the school-type radios and hide the hint")
	}
}

// The old salary input belongs to the savings tab only (labelled, currency indicator, explanation). Other tabs keep the
// value as a hidden input so the URL state survives.
func TestCalculatorFragmentTemplateSalaryInputOnlyOnSavings(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	cost := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&gross=3000"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), cost)
	if strings.Contains(body, `type="number" name="gross"`) || !strings.Contains(body, `<input type="hidden" name="gross" value="3000"`) {
		t.Fatal("the cost tab must keep gross as a hidden input and show no salary field")
	}
	savings := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=savings&gross=3000"), dataset, matrix, "en")
	body = renderFragment(t, fragmentTemplate(t), savings)
	for _, marker := range []string{`id="gross-salary-input"`, `type="number" min="0" name="gross" value="3000"`, `Gross monthly salary (before tax)`, `Currency: USD`} {
		if !strings.Contains(body, marker) {
			t.Fatalf("the savings tab must show %q", marker)
		}
	}
}

// P6-Fix-Calc (P6P-11): the salary currency is a segmented toggle between the salary city's currency and USD, shown only
// for a non-USD city, as the old page renders it.
func TestCalculatorFragmentTemplateShowsSalaryCurrencyToggleForNonUSDSalaryCity(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	fragment := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=min-role&baseline=my_salary&mygross=5000&mysalarycity=singapore"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), fragment)
	for _, marker := range []string{`aria-label="Salary currency"`, `name="mygrosscur"`, "SGD", "USD"} {
		if !strings.Contains(body, marker) {
			t.Fatalf("the my-salary baseline must show the salary currency toggle with %q", marker)
		}
	}
	if strings.Contains(body, `<select name="mygrosscur"`) {
		t.Fatal("the salary currency must be a segmented toggle, not a select")
	}
}

// P6-Fix-Calc (P6P-11): an unset salary city resolves to the first city, as the old page does, so the baseline is ready.
func TestCalculatorBaselineMySalaryUsesFirstCityWhenUnset(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "tab=min-role&baseline=my_salary&mygross=5000")
	if _, ready := calculator.ResolveFragmentBaseline(state, dataset, matrix); !ready {
		t.Fatal("a my-salary baseline with a gross and no salary city must be ready on the first city")
	}
}

// P6-Fix-Calc (P6P-11): the old page shows the foreigner public-school note whenever school-age children are in the
// household and public schooling is chosen.
func TestCalculatorFragmentTemplateShowsForeignerPublicSchoolNote(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	marker := `data-foreigner-public-school-note`
	public := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&schoolkids=1&schooltype=public"), dataset, matrix, "en")
	if !strings.Contains(renderFragment(t, fragmentTemplate(t), public), marker) {
		t.Fatal("public schooling with a school-age child must show the foreigner note")
	}
	private := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&schoolkids=1&schooltype=private"), dataset, matrix, "en")
	if strings.Contains(renderFragment(t, fragmentTemplate(t), private), marker) {
		t.Fatal("private schooling must not show the foreigner note")
	}
	none := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&schoolkids=0&schooltype=public"), dataset, matrix, "en")
	if strings.Contains(renderFragment(t, fragmentTemplate(t), none), marker) {
		t.Fatal("a household without school-age children must not show the foreigner note")
	}
}

// P6-Fix-Calc (P6P-11): the old segmented control marks each disabled option with aria-disabled as well as the group, so
// the school-type radios carry the same marker. Native disabled alone does not expose it to every assistive technology.
func TestCalculatorFragmentTemplateMarksDisabledSchoolTypeOptions(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	none := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&schoolkids=0"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), none)
	if got := strings.Count(body, `aria-disabled="true"`); got < 3 {
		t.Fatalf("the disabled school-type group and each of its two options must carry aria-disabled, found %d", got)
	}
}

// TestCalculatorFragmentTemplateShowsNoSchoolTypeSelectionWhileDisabled (AYB-093): with no school-age children the
// school-type group is disabled and shows no option as selected, as the old page does. The chosen value still travels
// in the hidden input, so the state is kept (DWT-006 item 3).
func TestCalculatorFragmentTemplateShowsNoSchoolTypeSelectionWhileDisabled(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	none := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, "tab=cost&schoolkids=0&schooltype=public"), dataset, matrix, "en")
	body := renderFragment(t, fragmentTemplate(t), none)
	public := regexp.MustCompile(`<input type="radio" value="public"[^>]*>`).FindString(body)
	if public == "" {
		t.Fatal("the disabled school-type group must still render its Public option")
	}
	if strings.Contains(public, " checked") {
		t.Fatalf("a disabled school-type group must not show Public as selected: %s", public)
	}
	if !strings.Contains(body, `<input type="hidden" name="schooltype" value="public"`) {
		t.Fatal("the disabled school-type value must still travel in the hidden input")
	}
}

// TestCalculatorFragmentTemplateShowsResetOnlyOnceAnInputIsSet (AYB-093): the default calculator shows no reset beside
// Area, because the old page shows none there; a changed input shows the reset (DWT-006 item 4).
func TestCalculatorFragmentTemplateShowsResetOnlyOnceAnInputIsSet(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	defaults := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, ""), dataset, matrix, "en")
	if body := renderFragment(t, fragmentTemplate(t), defaults); strings.Contains(body, `data-filter-reset`) {
		t.Fatal("the default calculator must show no reset control beside Area")
	}
	for _, query := range []string{"area=rural", "adults=2", "schoolkids=1", "region=asean"} {
		changed := calculatorpage.DecodeFragment(mustParseCalculatorQuery(t, query), dataset, matrix, "en")
		if body := renderFragment(t, fragmentTemplate(t), changed); !strings.Contains(body, `data-filter-reset`) {
			t.Fatalf("a calculator with %s must show the reset control", query)
		}
	}
}

// TestGrossSalaryInputStartsEmptyWhenNoSalaryIsEntered pins P8T-20 (UWT-017): an unset salary renders an empty field, as
// the old page does, so a click at the end of the field never prepends a digit to a prefilled zero.
func TestGrossSalaryInputStartsEmptyWhenNoSalaryIsEntered(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "region=asean&country=id&city=jakarta&tab=savings")
	body := renderFragment(t, fragmentTemplate(t), calculatorpage.BuildFragment(dataset, matrix, state, "en"))
	if !strings.Contains(body, `id="gross-salary-input" type="number" min="0" name="gross" value=""`) {
		t.Fatal("an unset gross salary must render an empty input")
	}
}

// TestGrossSalaryInputShowsThePlainDigitsOfAStoredSalary pins the visible value: a stored salary is written as plain
// digits, so a large salary never shows an exponent.
func TestGrossSalaryInputShowsThePlainDigitsOfAStoredSalary(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "region=asean&country=id&city=jakarta&tab=savings&gross=3000")
	body := renderFragment(t, fragmentTemplate(t), calculatorpage.BuildFragment(dataset, matrix, state, "en"))
	if !strings.Contains(body, `id="gross-salary-input" type="number" min="0" name="gross" value="3000"`) {
		t.Fatal("a stored gross salary must render its plain digits")
	}
	huge, _ := decodeCalculatorState(t, dataset, "region=asean&country=id&city=jakarta&tab=savings&gross=99999999999999999999")
	body = renderFragment(t, fragmentTemplate(t), calculatorpage.BuildFragment(dataset, matrix, huge, "en"))
	if !strings.Contains(body, `name="gross" value="100000000000000000000"`) {
		t.Fatal("a salary beyond the 64-bit range must render its plain digits, not an exponent or a saturated figure")
	}
}

// TestGrossSalaryFormCommitsAfterAPauseWithoutLeavingTheField pins P8T-20 (b): the form also sends a request when the
// salary input fires an input event that stays quiet for 300 ms, so the figures follow the typing without a blur. The
// change and submit triggers stay as they are.
func TestGrossSalaryFormCommitsAfterAPauseWithoutLeavingTheField(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "region=asean&country=id&city=jakarta&tab=savings")
	body := renderFragment(t, fragmentTemplate(t), calculatorpage.BuildFragment(dataset, matrix, state, "en"))
	for _, trigger := range []string{
		`input[target.name=='gross'] delay:300ms`,
		`change[target.name!='country'&&target.name!='region']`,
		`submit"`,
	} {
		if !strings.Contains(body, trigger) {
			t.Fatalf("the calculator form trigger must include %s", trigger)
		}
	}
}

// TestMyGrossInputStartsEmptyWhenNoSalaryIsEntered pins the minimum-role "my gross" field, which the old page also shows
// empty when it is zero (P8T-20).
func TestMyGrossInputStartsEmptyWhenNoSalaryIsEntered(t *testing.T) {
	t.Parallel()
	dataset, matrix := loadData(t)
	state, _ := decodeCalculatorState(t, dataset, "region=asean&country=id&city=jakarta&tab=min-role&baseline=my_salary")
	body := renderFragment(t, fragmentTemplate(t), calculatorpage.BuildFragment(dataset, matrix, state, "en"))
	if !strings.Contains(body, `name="mygross" value=""`) {
		t.Fatal("an unset my gross salary must render an empty input")
	}
}
