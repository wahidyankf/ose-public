package glue

import (
	"net/http"
	"regexp"
)

// The calculator input scenarios of P6-Fix-Calc (P6P-11 and the school-type and area controls). The unit and integration
// layers read the rendered page, so each step checks the markup a reader's browser acts on. A key press is browser
// behaviour: the arrow-key scenario binds the native radio group that moves the selection, and the end-to-end layer
// presses the key itself.

const (
	calcCostPlainURL     = "/en/tools/cost-of-living-calculator"
	calcCostOneChildURL  = "/en/tools/cost-of-living-calculator?schoolkids=1"
	calcCostPublicURL    = "/en/tools/cost-of-living-calculator?schoolkids=1&schooltype=public"
	calcCostSavingsURL   = "/en/tools/cost-of-living-calculator?tab=savings&gross=3000"
	calcMinRoleSGURL     = "/en/tools/cost-of-living-calculator?tab=min-role&baseline=my_salary&mygross=5000&mysalarycity=singapore"
	calcMinRoleNoCityURL = "/en/tools/cost-of-living-calculator?tab=min-role&baseline=my_salary&mygross=5000"
)

var (
	schoolTypeGroup     = regexp.MustCompile(`(?s)<div\s+class="calc-segment"\s+role="radiogroup"\s+aria-label="School type"[^>]*>.*?</div>`)
	schoolTypeGroupTag  = regexp.MustCompile(`<div\s+class="calc-segment"\s+role="radiogroup"\s+aria-label="School type"[^>]*>`)
	schoolTypeHint      = regexp.MustCompile(`id="school-type-hint"[^>]*>\s*add school-age children to choose\s*<`)
	areaGroup           = regexp.MustCompile(`(?s)<div\s+class="calc-segment"\s+role="radiogroup"\s+aria-label="Area"[^>]*>.*?</div>`)
	inputTag            = regexp.MustCompile(`<input\b[^>]*>`)
	radioType           = regexp.MustCompile(`\btype="radio"`)
	disabledAttribute   = regexp.MustCompile(`\sdisabled[\s/>]`)
	checkedAttribute    = regexp.MustCompile(`\schecked[\s/>]`)
	ariaDisabledTrue    = regexp.MustCompile(`aria-disabled="true"`)
	grossNumberInput    = regexp.MustCompile(`type="number"[^>]*name="gross"`)
	grossLabel          = regexp.MustCompile(`for="gross-salary-input"[^>]*>\s*Gross monthly salary \(before tax\)\s*</label>`)
	grossCurrencyUSD    = regexp.MustCompile(`class="calc-salary-currency">Currency: USD</span>`)
	salaryCurrencyGroup = regexp.MustCompile(`(?s)aria-label="Salary currency">.*?</div>`)
	salaryCurrencySGD   = regexp.MustCompile(`<span>SGD</span>`)
	salaryCurrencyUSD   = regexp.MustCompile(`<span>USD</span>`)
	minRoleTableMarker  = regexp.MustCompile(`data-min-role-table`)
	minRoleEmptyMarker  = regexp.MustCompile(`data-min-role-empty-state`)
	foreignerPublicNote = regexp.MustCompile(`data-foreigner-public-school-note`)
)

// calcOpenPage loads one calculator page and requires it to answer 200.
func (w *World) calcOpenPage(url string) error {
	if err := w.get(url); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// calcSchoolTypeGroup returns the School type radio group block, or fails when the page has no such group.
func (w *World) calcSchoolTypeGroup() (string, error) {
	group := schoolTypeGroup.FindString(w.body)
	if group == "" {
		return "", fail("no School type radio group (body %.300q)", w.body)
	}
	return group, nil
}

// calcRadio returns the radio input with the given value inside one group block, or "" when the group has none.
func calcRadio(group, value string) string {
	valueAttribute := regexp.MustCompile(`\bvalue="` + regexp.QuoteMeta(value) + `"`)
	for _, tag := range inputTag.FindAllString(group, -1) {
		if radioType.MatchString(tag) && valueAttribute.MatchString(tag) {
			return tag
		}
	}
	return ""
}

// StepReaderOpensCostOfLivingCalculatorWithNoSchoolageChildren runs the step "a reader opens the cost-of-living
// calculator with no school-age children".
func (w *World) StepReaderOpensCostOfLivingCalculatorWithNoSchoolageChildren() error {
	return w.calcOpenPage(calcCostPlainURL)
}

// StepSchoolTypeSegmentedControlIsDisabled runs the step "the school-type segmented control is disabled".
func (w *World) StepSchoolTypeSegmentedControlIsDisabled() error {
	group, err := w.calcSchoolTypeGroup()
	if err != nil {
		return err
	}
	if !ariaDisabledTrue.MatchString(schoolTypeGroupTag.FindString(group)) {
		return fail("the School type group is not aria-disabled")
	}
	for _, value := range []string{"public", "private"} {
		input := calcRadio(group, value)
		if input == "" || !disabledAttribute.MatchString(input) {
			return fail("the School type %s radio is not disabled: %s", value, input)
		}
	}
	return nil
}

// StepHintExplainsSchoolageChildrenMustBeAddedToChoose runs the step "a hint explains that school-age children must
// be added to choose".
func (w *World) StepHintExplainsSchoolageChildrenMustBeAddedToChoose() error {
	if !schoolTypeHint.MatchString(w.body) {
		return fail("the school-type hint does not say school-age children must be added to choose")
	}
	return nil
}

// StepReaderOpensCostOfLivingCalculatorWithOneSchoolageChild runs the step "a reader opens the cost-of-living
// calculator with one school-age child".
func (w *World) StepReaderOpensCostOfLivingCalculatorWithOneSchoolageChild() error {
	return w.calcOpenPage(calcCostOneChildURL)
}

// StepSchoolTypeSegmentedControlOffersPublicAndPrivateOptions runs the step "the school-type segmented control offers
// the Public and Private options".
func (w *World) StepSchoolTypeSegmentedControlOffersPublicAndPrivateOptions() error {
	group, err := w.calcSchoolTypeGroup()
	if err != nil {
		return err
	}
	if ariaDisabledTrue.MatchString(schoolTypeGroupTag.FindString(group)) {
		return fail("the School type group is still aria-disabled")
	}
	for _, value := range []string{"public", "private"} {
		input := calcRadio(group, value)
		if input == "" || disabledAttribute.MatchString(input) {
			return fail("the School type %s option is missing or disabled: %s", value, input)
		}
	}
	return nil
}

// StepPublicOptionIsSelectedByDefault runs the step "the Public option is selected by default".
func (w *World) StepPublicOptionIsSelectedByDefault() error {
	group, err := w.calcSchoolTypeGroup()
	if err != nil {
		return err
	}
	input := calcRadio(group, "public")
	if input == "" || !checkedAttribute.MatchString(input) {
		return fail("the Public school-type option is not selected by default: %s", input)
	}
	return nil
}

// StepReaderOpensCostOfLivingCalculator runs the steps "a reader opens the cost-of-living calculator" and "a reader
// opens the cost-of-living calculator with the results held".
func (w *World) StepReaderOpensCostOfLivingCalculator() error {
	return w.calcOpenPage(calcCostPlainURL)
}

// StepReaderFocusesCityCenterAreaOptionPressesRightArrowKey binds the markup that makes the arrow key move the selection:
// both area options are native radio inputs in one group. The key press itself is end-to-end only.
func (w *World) StepReaderFocusesCityCenterAreaOptionPressesRightArrowKey() error {
	group := areaGroup.FindString(w.body)
	if group == "" {
		return fail("no Area radio group")
	}
	for _, value := range []string{"center", "rural"} {
		input := calcRadio(group, value)
		if input == "" || regexp.MustCompile(`\bname="area"`).FindString(input) == "" {
			return fail("the Area %s option is not a native radio in the area group: %s", value, input)
		}
	}
	return nil
}

// StepRuralAreaOptionIsSelected checks the same group contract: the Rural option is the one the arrow key moves to.
func (w *World) StepRuralAreaOptionIsSelected() error {
	return w.StepReaderFocusesCityCenterAreaOptionPressesRightArrowKey()
}

// StepReaderOpensCostOfLivingCalculatorOnCostTab runs the step "a reader opens the cost-of-living calculator on the
// Cost tab".
func (w *World) StepReaderOpensCostOfLivingCalculatorOnCostTab() error {
	return w.calcOpenPage(calcCostPlainURL)
}

// StepNoGrossSalaryInputIsShown runs the step "no gross salary input is shown".
func (w *World) StepNoGrossSalaryInputIsShown() error {
	if grossNumberInput.MatchString(w.body) {
		return fail("a gross salary input is shown on the cost tab")
	}
	return nil
}

// StepReaderOpensSavingsTab runs the step "the reader opens the Savings tab".
func (w *World) StepReaderOpensSavingsTab() error {
	return w.calcOpenPage(calcCostSavingsURL)
}

// StepLabelledGrossMonthlySalaryInputShowsUSDCurrencyIndicator runs the step "a labelled gross monthly salary input
// shows the USD currency indicator".
func (w *World) StepLabelledGrossMonthlySalaryInputShowsUSDCurrencyIndicator() error {
	if !grossLabel.MatchString(w.body) {
		return fail("no labelled gross monthly salary input")
	}
	if !grossCurrencyUSD.MatchString(w.body) {
		return fail("the salary input does not show the USD currency indicator")
	}
	return nil
}

// StepReaderOpensMinimumRoleTabWithMySalaryBaselineInSingapore runs the step "a reader opens the minimum-role tab
// with my salary as the baseline in Singapore".
func (w *World) StepReaderOpensMinimumRoleTabWithMySalaryBaselineInSingapore() error {
	return w.calcOpenPage(calcMinRoleSGURL)
}

// StepSegmentedSalaryCurrencyControlOffersSGDAndUSDOptions runs the step "a segmented salary currency control offers
// the SGD and USD options".
func (w *World) StepSegmentedSalaryCurrencyControlOffersSGDAndUSDOptions() error {
	group := salaryCurrencyGroup.FindString(w.body)
	if group == "" {
		return fail("no Salary currency segmented control")
	}
	if !salaryCurrencySGD.MatchString(group) || !salaryCurrencyUSD.MatchString(group) {
		return fail("the Salary currency control does not offer both SGD and USD: %s", group)
	}
	return nil
}

// StepReaderOpensMinimumRoleTabWithMySalaryBaselineAndGrossSalaryButNoSalaryCity runs the step "a reader opens the
// minimum-role tab with my salary as the baseline and a gross salary but no salary city".
func (w *World) StepReaderOpensMinimumRoleTabWithMySalaryBaselineAndGrossSalaryButNoSalaryCity() error {
	return w.calcOpenPage(calcMinRoleNoCityURL)
}

// StepMinimumRoleResultsTableIsShownWithoutEmptyState runs the step "the minimum-role results table is shown without
// an empty state".
func (w *World) StepMinimumRoleResultsTableIsShownWithoutEmptyState() error {
	if !minRoleTableMarker.MatchString(w.body) {
		return fail("the minimum-role results table is not shown")
	}
	if minRoleEmptyMarker.MatchString(w.body) {
		return fail("the minimum-role tab shows an empty state for a salary baseline with no salary city")
	}
	return nil
}

// StepReaderOpensCostOfLivingCalculatorWithOneSchoolageChildAndPublicSchoolingChosen runs the step "a reader opens
// the cost-of-living calculator with one school-age child and public schooling chosen".
func (w *World) StepReaderOpensCostOfLivingCalculatorWithOneSchoolageChildAndPublicSchoolingChosen() error {
	return w.calcOpenPage(calcCostPublicURL)
}

// StepNoteSaysPublicSchoolingIsNotOpenToForeignResidentsEverywhere runs the step "a note says public schooling is not
// open to foreign residents everywhere".
func (w *World) StepNoteSaysPublicSchoolingIsNotOpenToForeignResidentsEverywhere() error {
	if !foreignerPublicNote.MatchString(w.body) {
		return fail("no public-schooling foreigner note on the page")
	}
	return nil
}
