package glue

import (
	"net/http"
	"regexp"
	"strings"
)

// The salary scenarios of P8T-20 and P8T-21. The unit and integration layers read the rendered page and the served
// fragment, so each step checks the markup and the served results the browser acts on. Typing, the pause, focus, and the
// number of requests a browser sends are browser behaviour: the Playwright home (ayokoding-web-fe-e2e) presses the real
// keys and counts the requests.

const (
	calcSavingsEmptyURL    = "/en/tools/cost-of-living-calculator?tab=savings"
	calcSavingsLargeURL    = "/en/tools/cost-of-living-calculator?tab=savings&gross=99999999999999999999"
	calcSavingsFragmentURL = "/htmx/calculator?locale=en&tab=savings&gross=4500"
	calcLayoutPath         = "/en/tools/cost-of-living-calculator"
	grossFocus             = "gross-salary-input"
)

var (
	grossPauseTrigger = regexp.MustCompile(`input\[target\.name=='gross'\] delay:300ms`)
	encodedStateGross = regexp.MustCompile(`data-encoded-state="[^"]*gross=`)
	annualGrossAmount = regexp.MustCompile(`data-annual-gross>[^<]*<span>([^<]*)</span>`)
)

const grossInputOpen = `<input id="gross-salary-input" type="number" min="0" name="gross" value="`

func calcScripts() []string {
	return []string{"/assets/js/swap-focus.js", "/assets/js/calculator-request.js"}
}

// StepReaderOpensCalculatorSavingsTabWithNoGrossSalary opens the Savings tab with no salary entered.
func (w *World) StepReaderOpensCalculatorSavingsTabWithNoGrossSalary() error {
	return w.calcOpenPage(calcSavingsEmptyURL)
}

// StepGrossMonthlySalaryInputIsEmpty checks the salary field renders with no value, so the reader types into an empty field.
func (w *World) StepGrossMonthlySalaryInputIsEmpty() error {
	if !strings.Contains(collapseSpace(w.body), grossInputOpen+`"`) {
		return fail("the gross salary input does not render empty")
	}
	return nil
}

// StepPageAddressDoesNotCarryGrossSalary checks the canonical address the page carries omits an unset salary.
func (w *World) StepPageAddressDoesNotCarryGrossSalary() error {
	if encodedStateGross.MatchString(w.body) {
		return fail("the page address carries a gross salary although none was entered")
	}
	return nil
}

// StepReaderIsOnSavingsTabWithGrossInputFocused opens the Savings tab and records the salary field as the focused control.
func (w *World) StepReaderIsOnSavingsTabWithGrossInputFocused() error {
	if err := w.calcOpenPage(calcSavingsEmptyURL); err != nil {
		return err
	}
	w.focus = grossFocus
	return nil
}

// StepReaderTypesGrossSalaryAndPausesWithoutLeavingField checks the form sends a results request 300 ms after the salary
// input's last input event, and serves the results for the typed salary. The pause itself is browser timing.
func (w *World) StepReaderTypesGrossSalaryAndPausesWithoutLeavingField() error {
	if w.focus != grossFocus {
		return fail("focus = %q, want the gross salary input", w.focus)
	}
	if err := w.calcOpenPage(calcCostPlainURL); err != nil {
		return err
	}
	if !grossPauseTrigger.MatchString(w.body) {
		return fail("the calculator form has no 300 ms input trigger for the gross salary")
	}
	if err := w.get(calcSavingsFragmentURL); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepSavingsFiguresUpdateForTypedSalary checks the served results carry the annual gross of the typed salary (4,500 a month).
func (w *World) StepSavingsFiguresUpdateForTypedSalary() error {
	return w.mustContain("54,000 USD")
}

// StepGrossSalaryInputKeepsFocusAndTypedValue checks the scripts that keep focus and the typed value across the swap are
// served with the layout. The browser layer proves the focus and the value.
func (w *World) StepGrossSalaryInputKeepsFocusAndTypedValue() error {
	if err := w.get(calcLayoutPath); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	layout := w.body
	for _, script := range calcScripts() {
		if !strings.Contains(layout, script) {
			return fail("the layout does not load %s", script)
		}
		if err := w.get(script); err != nil {
			return err
		}
		if err := w.mustStatus(http.StatusOK); err != nil {
			return err
		}
	}
	return nil
}

// StepOneResultsRequestHasBeenSent checks the guard that drops an identical second request is served with the layout. The
// browser layer counts the requests the blur sends.
func (w *World) StepOneResultsRequestHasBeenSent() error {
	if err := w.get(calcLayoutPath); err != nil {
		return err
	}
	return w.mustContain("/assets/js/calculator-request.js")
}

// StepReaderOpensCalculatorSavingsTabWithLargeGrossSalary opens the Savings tab with a salary beyond the 64-bit range.
func (w *World) StepReaderOpensCalculatorSavingsTabWithLargeGrossSalary() error {
	return w.calcOpenPage(calcSavingsLargeURL)
}

// StepGrossMonthlySalaryInputShowsDigits checks the salary field shows the digits of the salary, not an exponent.
func (w *World) StepGrossMonthlySalaryInputShowsDigits(digits string) error {
	if !strings.Contains(collapseSpace(w.body), grossInputOpen+digits+`"`) {
		return fail("the gross salary input does not show %s", digits)
	}
	return nil
}

// StepAnnualGrossLineShowsAmount checks the annual gross line prints every digit of the amount, with its currency.
func (w *World) StepAnnualGrossLineShowsAmount(amount string) error {
	match := annualGrossAmount.FindStringSubmatch(w.body)
	if match == nil {
		return fail("the annual gross line is missing")
	}
	if match[1] != amount {
		return fail("the annual gross line shows %q, want %q", match[1], amount)
	}
	return nil
}

// StepReaderPressesEnterInSearchInput opens the first result when the results are for the query now typed. Otherwise Enter
// is the form's default submit, which searches the typed query again and keeps the dialog open.
func (w *World) StepReaderPressesEnterInSearchInput() error {
	if !w.searchOpen || w.focus != focusSearchInput {
		return fail("focus = %q, want search-input in an open dialog", w.focus)
	}
	typed := w.searchTypedQuery()
	if strings.Contains(w.body, `data-query="`+typed+`"`) && strings.Contains(w.body, "data-result") {
		href, err := firstResultHref(w.body)
		if err != nil {
			return err
		}
		w.searchPicked = href
		w.searchOpen = false
		return w.get(href)
	}
	if err := w.get("/htmx/search?q=" + typed); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepPageOfFirstResultOpens checks Enter opened the first result's page.
func (w *World) StepPageOfFirstResultOpens() error {
	if w.searchPicked == "" {
		return fail("Enter opened no result")
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	return w.mustContain("<h1")
}

// StepReaderHasTypedDifferentQueryInSearchInput records a query that differs from the results on screen, typed in the input.
func (w *World) StepReaderHasTypedDifferentQueryInSearchInput() error {
	w.searchTyped = "halo"
	w.focus = focusSearchInput
	return nil
}

// StepReaderTypesOneMoreDigitAtEnd serves the results for the salary once a digit is typed at its end (45,000 a month).
func (w *World) StepReaderTypesOneMoreDigitAtEnd() error {
	if w.focus != grossFocus {
		return fail("focus = %q, want the gross salary input", w.focus)
	}
	if err := w.get("/htmx/calculator?locale=en&tab=savings&gross=45000"); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepReaderLeavesGrossField moves focus off the salary field, as a blur does.
func (w *World) StepReaderLeavesGrossField() error {
	w.focus = "body"
	return nil
}

// StepSearchRunsForTypedQuery checks the results served now answer the query the reader typed.
func (w *World) StepSearchRunsForTypedQuery() error {
	return w.mustContain(`data-query="` + w.searchTypedQuery() + `"`)
}

// StepSearchDialogStaysOpen checks the dialog is still open, so Enter did not close it by opening a result.
func (w *World) StepSearchDialogStaysOpen() error {
	if !w.searchOpen {
		return fail("the search dialog closed")
	}
	return nil
}

// searchTypedQuery is the query the reader has typed: the one the reader typed last, or the one the dialog searched.
func (w *World) searchTypedQuery() string {
	if w.searchTyped != "" {
		return w.searchTyped
	}
	return w.searchQuery
}
