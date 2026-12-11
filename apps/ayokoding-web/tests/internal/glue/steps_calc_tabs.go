package glue

import (
	"html"
	"net/http"
	"regexp"
	"strings"
)

// The tab-switch scenario of P8T-04 (AYB-080). A reader on the cost tab with every shared input chosen clicks the Savings
// tab link. The unit and integration layers follow that link's rendered href and read the fragment's canonical encoded
// state, so the step proves what the browser requests. The click and the visible inputs are end-to-end only.

const calcSharedInputsURL = "/en/tools/cost-of-living-calculator?region=europe&country=de&city=berlin&adults=2&schoolkids=1&schooltype=private&area=rural"

var (
	savingsTabLink   = regexp.MustCompile(`(?s)<a\s+href="([^"]+)"\s+class="calc-tab[^"]*"[^>]*>\s*Savings\s*</a`)
	encodedStateAttr = regexp.MustCompile(`data-encoded-state="([^"]*)"`)
	cityParameter    = regexp.MustCompile(`(^|&)city=`)
)

const savingsKeptInputs = "tab=savings&region=europe&country=de&adults=2&schoolkids=1&schooltype=private&area=rural"

// calcEncodedState returns the canonical encoded state the rendered calculator fragment carries.
func (w *World) calcEncodedState() (string, error) {
	match := encodedStateAttr.FindStringSubmatch(w.body)
	if match == nil {
		return "", fail("the calculator fragment has no data-encoded-state (body %.300q)", w.body)
	}
	return html.UnescapeString(match[1]), nil
}

// StepReaderHasChosenSharedInputsOnCostTab runs the step "a reader has chosen a region, a country, a city, a
// household, a school type, and an area on the cost tab".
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

// StepSharedInputsStayChosen runs the step "the region, country, household, school type, and area stay chosen".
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

// StepCityIsCleared runs the step "the city is cleared".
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

// StepReaderOpensCalculatorTabWithResults opens the named calculator tab with inputs that render its wide results
// table (AYB-121, UWT-11).
func (w *World) StepReaderOpensCalculatorTabWithResults(tab string) error {
	targets := map[string]string{
		"Cost":     "/en/tools/cost-of-living-calculator",
		"Savings":  "/en/tools/cost-of-living-calculator?tab=savings&gross=5000",
		"Min-role": "/en/tools/cost-of-living-calculator?tab=min-role&target=3000",
	}
	target, ok := targets[tab]
	if !ok {
		return fail("unknown calculator tab %q", tab)
	}
	return w.calcOpenPage(target)
}

// StepWideTableIsFocusableLabelledRegion checks the tab's wide results table is a labelled region a keyboard reader
// can focus to scroll, instead of an anonymous overflow the keyboard cannot reach (AYB-121, UWT-11).
func (w *World) StepWideTableIsFocusableLabelledRegion(label string) error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	for _, want := range []string{`tabindex="0"`, `role="region"`, `aria-label="` + label + `"`} {
		if !strings.Contains(w.body, want) {
			return fail("the wide table misses %s", want)
		}
	}
	return nil
}
