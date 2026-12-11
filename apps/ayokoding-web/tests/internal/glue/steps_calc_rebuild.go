package glue

import (
	"html"
	"regexp"
	"strings"
)

// The calculator rebuild steps (old www cost-of-living-calculator: the invalid deep-link fallback, the city detail back link,
// and the savings empty-state focus). The server renders the canonical address, the back link, and the focus marker; the
// browser applies them, and the fe-e2e suite drives that part.

var (
	canonicalQueryPattern = regexp.MustCompile(`data-canonical-query="([^"]*)"`)
	backLinkHrefPattern   = regexp.MustCompile(`<a href="([^"]*)" data-back-link="true">`)
	grossFocusPattern     = regexp.MustCompile(`<input[^>]*\bid="gross-salary-input"[^>]*\bdata-focus-when-empty="true"`)
)

// StepReaderOpensCalculatorWithQuery opens the calculator with a raw query, as a reader who types the address would.
func (w *World) StepReaderOpensCalculatorWithQuery(query string) error {
	w.locale = "en"
	return w.get("/en/tools/cost-of-living-calculator?" + query)
}

// StepPageAddressNoLongerCarries checks the canonical address the calculator root carries does not keep the parameter. The
// browser rewrites the address to this query on load.
func (w *World) StepPageAddressNoLongerCarries(param string) error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	match := canonicalQueryPattern.FindStringSubmatch(w.body)
	if match == nil {
		return fail("the calculator root carries no canonical query")
	}
	for _, pair := range strings.Split(html.UnescapeString(match[1]), "&") {
		if strings.SplitN(pair, "=", 2)[0] == param {
			return fail("the canonical address still carries %q: %q", param, match[1])
		}
	}
	return nil
}

// StepReaderOpensSingleCityDetailWithQuery opens the single-city detail with a raw query.
func (w *World) StepReaderOpensSingleCityDetailWithQuery(query string) error {
	w.locale = "en"
	return w.get("/en/tools/cost-of-living-calculator?" + query)
}

// StepReaderReadsCityBackLink checks the single-city detail renders its back link.
func (w *World) StepReaderReadsCityBackLink() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	if !backLinkHrefPattern.MatchString(w.body) {
		return fail("the city detail renders no back link")
	}
	return nil
}

// backLink returns the back link address with its attribute entities decoded, as a browser reads it.
func (w *World) backLink() (string, error) {
	match := backLinkHrefPattern.FindStringSubmatch(w.body)
	if match == nil {
		return "", fail("the city detail renders no back link")
	}
	return html.UnescapeString(match[1]), nil
}

// StepBackLinkPointsTo checks the back link's address.
func (w *World) StepBackLinkPointsTo(want string) error {
	got, err := w.backLink()
	if err != nil {
		return err
	}
	if got != want {
		return fail("the back link points to %q, want %q", got, want)
	}
	return nil
}

// StepBackLinkDoesNotInclude checks the back link keeps no derived part of the scope.
func (w *World) StepBackLinkDoesNotInclude(part string) error {
	got, err := w.backLink()
	if err != nil {
		return err
	}
	if strings.Contains(got, part) {
		return fail("the back link %q still includes %q", got, part)
	}
	return nil
}

// StepSavingsEmptyStatePromptIsShown checks the savings tab shows its empty-state prompt.
func (w *World) StepSavingsEmptyStatePromptIsShown() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	return w.mustContain("data-savings-empty-state")
}

// StepGrossSalaryInputHasKeyboardFocus checks the gross salary input is the one the empty state marks to take focus.
func (w *World) StepGrossSalaryInputHasKeyboardFocus() error {
	if err := w.mustStatus(200); err != nil {
		return err
	}
	if !grossFocusPattern.MatchString(w.body) {
		return fail("the gross monthly salary input is not marked to take keyboard focus")
	}
	return nil
}
