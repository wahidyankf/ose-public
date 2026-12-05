package glue

import (
	"html"
	"net/http"
	"regexp"
)

// The tab-switch scenario of P8T-04 (AYB-080). A reader on the cost tab with every shared input chosen clicks the Savings
// tab link. The unit and integration layers follow that link's rendered href and read the fragment's canonical encoded
// state, so the step proves what the browser requests. The click and the visible inputs are end-to-end only.

const calcSharedInputsURL = "/en/tools/cost-of-living-calculator?region=europe&country=de&city=berlin&adults=2&schoolkids=1&schooltype=private&area=rural"

var (
	savingsTabLink    = regexp.MustCompile(`(?s)<a\s+href="([^"]+)"\s+class="calc-tab[^"]*"[^>]*>\s*Savings\s*</a`)
	encodedStateAttr  = regexp.MustCompile(`data-encoded-state="([^"]*)"`)
	cityParameter     = regexp.MustCompile(`(^|&)city=`)
	savingsKeptInputs = "tab=savings&region=europe&country=de&adults=2&schoolkids=1&schooltype=private&area=rural"
)

// calcEncodedState returns the canonical encoded state the rendered calculator fragment carries.
func (w *World) calcEncodedState() (string, error) {
	match := encodedStateAttr.FindStringSubmatch(w.body)
	if match == nil {
		return "", fail("the calculator fragment has no data-encoded-state (body %.300q)", w.body)
	}
	return html.UnescapeString(match[1]), nil
}

func (w *World) StepReaderHasChosenSharedInputsOnCostTab() error {
	return w.calcOpenPage(calcSharedInputsURL)
}

// StepReaderSelectsSavingsTab follows the Savings tab link exactly as the rendered page gives it.
func (w *World) StepReaderSelectsSavingsTab() error {
	match := savingsTabLink.FindStringSubmatch(w.body)
	if match == nil {
		return fail("no Savings tab link on the calculator page (body %.300q)", w.body)
	}
	if err := w.get(html.UnescapeString(match[1])); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

func (w *World) StepSharedInputsStayChosen() error {
	state, err := w.calcEncodedState()
	if err != nil {
		return err
	}
	if state != savingsKeptInputs {
		return fail("the Savings tab state = %q, want %q", state, savingsKeptInputs)
	}
	return nil
}

func (w *World) StepCityIsCleared() error {
	state, err := w.calcEncodedState()
	if err != nil {
		return err
	}
	if cityParameter.MatchString(state) {
		return fail("the Savings tab still carries a city: %q", state)
	}
	return nil
}
