package glue

import (
	"encoding/json"
	"fmt"
	"html"
	"net/http"
	"regexp"
	"strconv"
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
var baselineInputs = map[string][]string{
	"savings_target": {`name="target"`, `name="targetcur"`},
	"reference_role": {`name="refcity"`, `name="refrole"`},
	"my_salary":      {`name="mygross"`, `name="mysalarycity"`},
}

// baselineOrder is the order in which the segmented control lists the baselines.
var baselineOrder = []string{"savings_target", "reference_role", "my_salary"}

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

func (w *World) StepReaderHasEnteredMonthlySalaryOnSavingsTab() error {
	if err := w.get(calcSavingsPageURL); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

func (w *World) StepReaderActivatesSavingsSortControl() error {
	return w.followHxGet("data-sort-toggle")
}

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

func (w *World) StepSortControlReportsDirectionShowing() error {
	return w.mustContain(`aria-sort="ascending"`)
}

func (w *World) StepReaderOpensMinimumRoleTab() error {
	if err := w.get(calcMinRolePageURL); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

func (w *World) StepReaderChoosesEachBaselineInTurn() error {
	for _, baseline := range baselineOrder {
		if err := w.get(calcMinRolePageURL + "&baseline=" + baseline); err != nil {
			return err
		}
		if err := w.mustStatus(http.StatusOK); err != nil {
			return err
		}
		for _, input := range baselineInputs[baseline] {
			if err := w.mustContain(input); err != nil {
				return fmt.Errorf("baseline %s: %w", baseline, err)
			}
		}
		for _, other := range baselineOrder {
			if other == baseline {
				continue
			}
			for _, input := range baselineInputs[other] {
				if err := w.mustNotContain(input); err != nil {
					return fmt.Errorf("baseline %s shows another baseline's input: %w", baseline, err)
				}
			}
		}
	}
	return nil
}

func (w *World) StepTabShowsInputsAndHintOfBaseline() error {
	if err := w.mustContain(`data-baseline-source-hint`); err != nil {
		return err
	}
	return w.mustContain(`role="radiogroup"`)
}

func (w *World) StepReaderHasSelectedRegion() error {
	if err := w.get(calcRegionPageURL); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

func (w *World) StepReaderClearsRegionFilter() error {
	return w.followHxGet("data-clear-region")
}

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

func (w *World) StepResultsMatchUnfilteredGeography() error {
	if err := w.mustNotContain(`data-clear-region`); err != nil {
		return err
	}
	return w.mustContain("Tokyo")
}

func (w *World) StepReaderHasNotChosenRegion() error {
	if err := w.get(calcPlainPageURL); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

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

func (w *World) StepToolStatesRegionChangedToMatchCountry() error {
	if err := w.mustContain(`data-region-advisory`); err != nil {
		return err
	}
	return w.mustContain("Region updated automatically to match the selected country.")
}

// StepSavingsTabShowsAnnualGrossTotalCompPercent checks the figures of AYB-025 against the shared savings vector. The
// vector is the old app's own result for the same URL.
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
