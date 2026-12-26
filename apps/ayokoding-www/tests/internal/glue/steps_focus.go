package glue

import (
	"net/http"
	"regexp"
)

// The keyboard-focus scenarios of P8T-08 (AYB-081 and the calculator arrow-key continuation). The key presses and the
// focus position are browser behaviour, so the end-to-end layer presses the keys and reads document.activeElement. The
// unit and integration layers bind the markup the focus script acts on: the page loads the script, and the controls
// carry the names and values the script restores focus to.

const benchmarkPageURL = "/en/tools/ai-benchmark"

var (
	swapFocusScript     = regexp.MustCompile(`<script\s+src="/assets/js/swap-focus\.js[^"]*"`)
	benchTierInForm     = regexp.MustCompile(`(?s)data-filter-form[^>]*>.*?<select\s+name="tier"`)
	benchCountPoliteOne = regexp.MustCompile(`<p class="bench-count" role="status" aria-live="polite"[^>]*>\d+ of \d+ models shown</p>`)
)

// StepRuralAreaOptionKeepsKeyboardFocus checks the page the focus script serves: the Area group is still a named radio
// group, and the script is loaded to keep focus on the option the reader moved to.
func (w *World) StepRuralAreaOptionKeepsKeyboardFocus() error {
	if err := w.StepReaderFocusesCityCenterAreaOptionPressesRightArrowKey(); err != nil {
		return err
	}
	if !swapFocusScript.MatchString(w.body) {
		return fail("the calculator page does not load the swap focus script")
	}
	return nil
}

// StepReaderPressesLeftArrowKey binds the same group contract the right arrow key uses; the key press is end-to-end only.
func (w *World) StepReaderPressesLeftArrowKey() error {
	return w.StepReaderFocusesCityCenterAreaOptionPressesRightArrowKey()
}

// StepReaderPressesArrowKeysBeforeResultsArrive binds the same group contract as the single right arrow key; the two key
// presses against held results are end-to-end only.
func (w *World) StepReaderPressesArrowKeysBeforeResultsArrive() error {
	return w.StepReaderFocusesCityCenterAreaOptionPressesRightArrowKey()
}

// StepHeldResultsArrive checks that the calculator form replaces the request in flight when a second change is sent, so the
// last selection is the one the swap shows.
func (w *World) StepHeldResultsArrive() error {
	return w.mustContain(`hx-sync="this:replace"`)
}

// StepCityCenterAreaOptionIsSelected checks that the Area group holds the City center option the left arrow key moves to.
func (w *World) StepCityCenterAreaOptionIsSelected() error {
	group := areaGroup.FindString(w.body)
	if group == "" {
		return fail("no Area radio group")
	}
	if calcRadio(group, "center") == "" {
		return fail("the Area group has no City center option")
	}
	return nil
}

// StepReaderChangesTierFilterWithKeyboard opens the benchmark page and checks that the tier filter is a named select in the
// filter form, the control the focus script returns focus to after the swap.
func (w *World) StepReaderChangesTierFilterWithKeyboard() error {
	if err := w.get(benchmarkPageURL); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if !benchTierInForm.MatchString(w.body) {
		return fail("the tier filter is not a named select in the benchmark filter form")
	}
	return nil
}

// StepTierFilterKeepsKeyboardFocus checks that the benchmark page loads the focus script and keeps the tier filter named.
func (w *World) StepTierFilterKeepsKeyboardFocus() error {
	if !swapFocusScript.MatchString(w.body) {
		return fail("the benchmark page does not load the swap focus script")
	}
	if !benchTierInForm.MatchString(w.body) {
		return fail("the tier filter is no longer a named select in the benchmark filter form")
	}
	return nil
}

// StepCountOfModelsShownIsInPoliteLiveRegion checks that the count sits in a polite live region, so the swap announces it.
func (w *World) StepCountOfModelsShownIsInPoliteLiveRegion() error {
	if !benchCountPoliteOne.MatchString(w.body) {
		return fail("the models-shown count is not a polite live region (body %.300q)", w.body)
	}
	return nil
}
