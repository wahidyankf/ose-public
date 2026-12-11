package glue

import (
	"encoding/json"
	"fmt"
	"html"
	"net/http"
	"regexp"
	"strconv"
	"strings"
)

// The calculator fix scenarios (P6-Fix-Calc, AYB-064 to AYB-067) and the figure edit of AYB-025. A control is followed the
// way a reader's browser follows it: the step finds the control in the rendered page and performs the request that the
// control's own hx-get names, so a control that is missing or points elsewhere fails the scenario.

const (
	calcSavingsPageURL = "/en/tools/cost-of-living-calculator?tab=savings&gross=5000"
	calcMinRolePageURL = "/en/tools/cost-of-living-calculator?tab=min-role"
	calcRegionPageURL  = "/en/tools/cost-of-living-calculator?region=asean"
	// calcPlainPageURL is the calculator with no region chosen, where the country list is every country.
	calcPlainPageURL = "/en/tools/cost-of-living-calculator"
	// calcCountryPickURL is the fragment request a country change sends when no region is chosen: the country picked is
	// japan, which moves the region.
	calcCountryPickURL = "/htmx/calculator?locale=en&country=jp"
	// calcSavingsFigureKey is the shared vector that carries the savings-tab figures for calcSavingsPageURL.
	calcSavingsFigureKey = "tab=savings&gross=5000"
)

// savingsEssentialPattern reads the essential-savings USD value of each savings row, in the order the page lists them.
var savingsEssentialPattern = regexp.MustCompile(`data-col="savings-essential"\s+data-usd="([^"]*)"`)

// baselineInputs names the inputs that only the chosen baseline shows.
func baselineInputs() map[string][]string {
	return map[string][]string{
		"savings_target": {`name="target"`, `name="targetcur"`},
		"reference_role": {`name="refcity"`, `name="refrole"`},
		"my_salary":      {`name="mygross"`, `name="mysalarycity"`},
	}
}

// baselineOrder is the order in which the segmented control lists the baselines.
func baselineOrder() []string {
	return []string{"savings_target", "reference_role", "my_salary"}
}

// followHxGet performs the request that the first element carrying the given attribute names in its hx-get. The
// target is read from the rendered page, so the step sees what the control actually does.
func (w *World) followHxGet(attribute string) error {
	tag := regexp.MustCompile(`<[^>]*\b` + regexp.QuoteMeta(attribute) + `\b[^>]*>`).FindString(w.body)
	if tag == "" {
		return fail("no element carries %s (body %.300q)", attribute, w.body)
	}
	target := regexp.MustCompile(`hx-get="([^"]*)"`).FindStringSubmatch(tag)
	if target == nil {
		return fail("%s carries no hx-get: %s", attribute, tag)
	}
	return w.get(html.UnescapeString(target[1]))
}

// savingsEssentialValues reads the essential-savings USD value of each savings row in page order.
func (w *World) savingsEssentialValues() ([]float64, error) {
	matches := savingsEssentialPattern.FindAllStringSubmatch(w.body, -1)
	values := make([]float64, 0, len(matches))
	for _, match := range matches {
		value, err := strconv.ParseFloat(match[1], 64)
		if err != nil {
			return nil, fail("savings row value %q is not a number", match[1])
		}
		values = append(values, value)
	}
	if len(values) < 2 {
		return nil, fail("the savings table lists %d rows, want at least two", len(values))
	}
	return values, nil
}

// StepReaderHasEnteredMonthlySalaryOnSavingsTab runs the step "a reader has entered a monthly salary on the savings
// tab".
func (w *World) StepReaderHasEnteredMonthlySalaryOnSavingsTab() error {
	if err := w.get(calcSavingsPageURL); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepReaderActivatesSavingsSortControl runs the step "the reader activates the savings sort control".
func (w *World) StepReaderActivatesSavingsSortControl() error {
	return w.followHxGet("data-sort-toggle")
}

// StepTableListsCitiesOppositeOrderEssentialSavings runs the step "the table lists the cities in the opposite order
// of essential savings".
func (w *World) StepTableListsCitiesOppositeOrderEssentialSavings() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	values, err := w.savingsEssentialValues()
	if err != nil {
		return err
	}
	for index := 1; index < len(values); index++ {
		if values[index] < values[index-1] {
			return fail("row %d (%v) is below row %d (%v): the table is not ascending", index, values[index], index-1, values[index-1])
		}
	}
	return nil
}

// StepSortControlReportsDirectionShowing runs the step "the sort control reports the direction that is showing".
func (w *World) StepSortControlReportsDirectionShowing() error {
	return w.mustContain(`aria-sort="ascending"`)
}

// StepReaderOpensMinimumRoleTab runs the step "a reader opens the minimum-role tab".
func (w *World) StepReaderOpensMinimumRoleTab() error {
	if err := w.get(calcMinRolePageURL); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepReaderChoosesEachBaselineInTurn runs the step "the reader chooses each baseline in turn".
func (w *World) StepReaderChoosesEachBaselineInTurn() error {
	for _, baseline := range baselineOrder() {
		if err := w.get(calcMinRolePageURL + "&baseline=" + baseline); err != nil {
			return err
		}
		if err := w.mustStatus(http.StatusOK); err != nil {
			return err
		}
		for _, input := range baselineInputs()[baseline] {
			if err := w.mustContain(input); err != nil {
				return fmt.Errorf("baseline %s: %w", baseline, err)
			}
		}
		for _, other := range baselineOrder() {
			if other == baseline {
				continue
			}
			for _, input := range baselineInputs()[other] {
				if err := w.mustNotContain(input); err != nil {
					return fmt.Errorf("baseline %s shows another baseline's input: %w", baseline, err)
				}
			}
		}
	}
	return nil
}

// StepTabShowsInputsAndHintOfBaseline runs the step "the tab shows the inputs and the hint that belong to that
// baseline".
func (w *World) StepTabShowsInputsAndHintOfBaseline() error {
	if err := w.mustContain(`data-baseline-source-hint`); err != nil {
		return err
	}
	return w.mustContain(`role="radiogroup"`)
}

// StepReaderHasSelectedRegion runs the step "a reader has selected a region".
func (w *World) StepReaderHasSelectedRegion() error {
	if err := w.get(calcRegionPageURL); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepReaderClearsRegionFilter runs the step "the reader clears the region filter".
func (w *World) StepReaderClearsRegionFilter() error {
	return w.followHxGet("data-clear-region")
}

// StepRegionCountryCityFiltersReturnToAllChoices runs the step "the region, country, and city filters return to all
// choices".
func (w *World) StepRegionCountryCityFiltersReturnToAllChoices() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	for _, option := range []string{`selected>All regions<`, `selected>All countries<`, `selected>All cities<`} {
		if err := w.mustContain(option); err != nil {
			return err
		}
	}
	return nil
}

// StepResultsMatchUnfilteredGeography runs the step "the results match the unfiltered geography".
func (w *World) StepResultsMatchUnfilteredGeography() error {
	if err := w.mustNotContain(`data-clear-region`); err != nil {
		return err
	}
	return w.mustContain("Tokyo")
}

// StepReaderHasNotChosenRegion runs the step "a reader has not chosen a region".
func (w *World) StepReaderHasNotChosenRegion() error {
	if err := w.get(calcPlainPageURL); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepReaderSelectsCountry runs the step "the reader selects a country".
func (w *World) StepReaderSelectsCountry() error {
	headers := http.Header{
		"Hx-Request":      {"true"},
		"Hx-Trigger-Name": {"country"},
	}
	if err := w.callWith(http.MethodGet, calcCountryPickURL, headers); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepToolStatesRegionChangedToMatchCountry runs the step "the tool states that the region changed to match the
// country".
func (w *World) StepToolStatesRegionChangedToMatchCountry() error {
	if err := w.mustContain(`data-region-advisory`); err != nil {
		return err
	}
	return w.mustContain("Region updated automatically to match the selected country.")
}

// StepSavingsTabShowsAnnualGrossTotalCompPercent checks the figures of AYB-025 against the shared savings vector. The
// vector is the earlier TypeScript site's own result for the same URL.
func (w *World) StepSavingsTabShowsAnnualGrossTotalCompPercent() error {
	if err := w.get(calcSavingsPageURL); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	figures, err := loadCalculatorSavingsFigures()
	if err != nil {
		return err
	}
	for _, marker := range []string{figures.AnnualGross, figures.TotalComp, figures.Percent} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// calculatorSavingsFigures are the savings-tab strings the figure edit of AYB-025 checks: the annual gross line, the total
// comp cell of the Singapore row, and its essential-savings percent.
type calculatorSavingsFigures struct {
	AnnualGross string `json:"annual_gross"`
	TotalComp   string `json:"total_comp"`
	Percent     string `json:"percent"`
}

func loadCalculatorSavingsFigures() (calculatorSavingsFigures, error) {
	raw, err := Vector("calculator-vectors.json")
	if err != nil {
		return calculatorSavingsFigures{}, fail("read calculator vectors: %v", err)
	}
	var vectors map[string]calculatorSavingsFigures
	if err := json.Unmarshal(raw, &vectors); err != nil {
		return calculatorSavingsFigures{}, fail("parse calculator vectors: %v", err)
	}
	figures, ok := vectors[calcSavingsFigureKey]
	if !ok || figures.AnnualGross == "" || figures.TotalComp == "" || figures.Percent == "" {
		return calculatorSavingsFigures{}, fail("calculator savings vector %q missing or incomplete", calcSavingsFigureKey)
	}
	return figures, nil
}

// StepDisplayedCostsSavingsAnnualGrossTotalCompPercentMinimumRole is the edited Then of AYB-025: the existing cost, saving,
// and minimum-role markers, then the savings-tab figures.
// StepDisplayedCostsSavingsAnnualGrossTotalCompPercentMinimumRole checks the savings tab's figures, then reloads the
// estimate page and checks its costs, savings, and minimum role. The estimate check reads the current body, so the
// reload restores the page it was written for, and the reference-results step that follows reads that same page.
func (w *World) StepDisplayedCostsSavingsAnnualGrossTotalCompPercentMinimumRole() error {
	if err := w.StepSavingsTabShowsAnnualGrossTotalCompPercent(); err != nil {
		return err
	}
	if err := w.get(calcVectorURL); err != nil {
		return err
	}
	return w.StepDisplayedCostsSavingsMinimumQualifyingRoleMatchV()
}

// The region clear control and the geography row at tablet width (AYB-102). The unit layer reads the served stylesheet and
// the rendered markup; the browser layer measures the box and the row (apps/ayokoding-web-fe-e2e, tools.steps.ts).

const calcRegionCountryPageURL = "/en/tools/cost-of-living-calculator?region=asean&country=sg"

// calcStyleComment and calcStyleRule read the stylesheet's comments and rule blocks.
var (
	calcStyleComment = regexp.MustCompile(`(?s)/\*.*?\*/`)
	calcStyleRule    = regexp.MustCompile(`([^{}]+)\{([^{}]*)\}`)
	calcBorderDecl   = regexp.MustCompile(`(?:^|[;\s])border:([^;]*)`)
	calcClearTag     = regexp.MustCompile(`<button\b[^>]*\bdata-clear-region\b[^>]*>`)
	calcGeoGroup     = regexp.MustCompile(`(?s)data-geo-filters[^>]*>(.*?)<div class="calc-filter-group" data-household-filters`)
)

// calcDraws reports whether a declaration block gives a control a box: a minimum height, or a border that is not zero.
func calcDraws(declarations string) bool {
	if strings.Contains(declarations, "min-height") {
		return true
	}
	for _, match := range calcBorderDecl.FindAllStringSubmatch(declarations, -1) {
		if strings.TrimSpace(match[1]) != "0" {
			return true
		}
	}
	return false
}

// StepReaderHasSelectedRegionAndCountry opens the calculator with a region and a country chosen, the state the City field
// shares its row in.
func (w *World) StepReaderHasSelectedRegionAndCountry() error {
	if err := w.get(calcRegionCountryPageURL); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepReaderViewsCalculatorFiltersAtWidth records the viewport width the browser layer applies. The unit layer reads the
// markup, which is the same at every width, so it checks the region clear control is rendered at this state.
func (w *World) StepReaderViewsCalculatorFiltersAtWidth(width string) error {
	w.viewportWidth = width
	return w.mustContain(`data-clear-region`)
}

// clearControlRules reads the stylesheet's rules for the region clear control: boxed reports a rule that draws a box
// around it, and textOnly a rule of its own that underlines it.
func clearControlRules(css string) (bool, bool) {
	boxed, textOnly := false, false
	for _, rule := range calcStyleRule.FindAllStringSubmatch(css, -1) {
		selectors, declarations := rule[1], rule[2]
		if !strings.Contains(selectors, "[data-clear-region]") {
			continue
		}
		if calcDraws(declarations) {
			boxed = true
		}
		if strings.TrimSpace(selectors) == "[data-clear-region]" && strings.Contains(declarations, "text-decoration: underline") {
			textOnly = true
		}
	}
	return boxed, textOnly
}

// StepRegionClearControlIsUnderlinedTextButton checks the rendered clear control is a button, and that the served
// stylesheet gives it no box: no shared outline rule sets its minimum height or its border, and its own rule underlines it.
func (w *World) StepRegionClearControlIsUnderlinedTextButton() error {
	page, status, header := w.body, w.status, w.header
	if calcClearTag.FindString(page) == "" {
		return fail("the page renders no region clear control")
	}
	if err := w.get("/assets/css/site.css"); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	boxed, textOnly := clearControlRules(calcStyleComment.ReplaceAllString(w.body, ""))
	w.body, w.status, w.header = page, status, header
	if boxed {
		return fail("a shared rule boxes the region clear control; it must stay the old underlined text button")
	}
	if !textOnly {
		return fail("the region clear control has no rule of its own that underlines it as a text button")
	}
	return nil
}

// StepGeographyFieldsShareOneRow checks the region, country, and city fields sit in the one geography group, which the
// stylesheet lays out as one row. The browser layer measures that the three fields share a top edge.
func (w *World) StepGeographyFieldsShareOneRow() error {
	group := calcGeoGroup.FindStringSubmatch(w.body)
	if group == nil {
		return fail("the page has no geography group before the household filters")
	}
	for _, field := range []string{`name="region"`, `name="country"`, `name="city"`} {
		if !strings.Contains(group[1], field) {
			return fail("the geography group lacks %s", field)
		}
	}
	return nil
}
