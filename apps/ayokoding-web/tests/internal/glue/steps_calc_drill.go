package glue

import (
	"html"
	"net/http"
	"net/url"
	"regexp"
)

// The drill links of P8T-24 (AYB-105). Each cost table row carries a country link and a city link, and the city detail
// carries a back link to all cities. The steps follow each link exactly as the rendered page gives it, then read the
// canonical encoded state the page carries, so they prove what the browser requests.

const calcRegionOnlyURL = "/en/tools/cost-of-living-calculator?region=asean&adults=2&schoolkids=1&schooltype=private&area=rural"

var (
	costTableRow     = regexp.MustCompile(`(?s)<tr data-city-row="[^"]*">(.*?)</tr>`)
	anchorHref       = regexp.MustCompile(`<a href="([^"]+)"`)
	backToCitiesLink = regexp.MustCompile(`<a href="([^"]+)" data-back-link="true"`)
)

// firstCostRowLink returns the href of one link of the first cost table row: index 0 is the country link, index 1 the
// city link.
func (w *World) firstCostRowLink(index int) (string, error) {
	row := costTableRow.FindStringSubmatch(w.body)
	if row == nil {
		return "", fail("no cost table row (body %.300q)", w.body)
	}
	links := anchorHref.FindAllStringSubmatch(row[1], -1)
	if len(links) <= index {
		return "", fail("the first cost table row has %d links, want link %d", len(links), index)
	}
	return html.UnescapeString(links[index][1]), nil
}

// followFirstCostRowLink opens one link of the first cost table row as the rendered page gives it.
func (w *World) followFirstCostRowLink(index int) error {
	href, err := w.firstCostRowLink(index)
	if err != nil {
		return err
	}
	return w.calcOpenPage(href)
}

// calcStateValues parses the canonical state the rendered calculator page carries.
func (w *World) calcStateValues() (url.Values, error) {
	state, err := w.calcEncodedState()
	if err != nil {
		return nil, err
	}
	values, err := url.ParseQuery(state)
	if err != nil {
		return nil, fail("the encoded state %q does not parse: %v", state, err)
	}
	return values, nil
}

// calcStateHolds checks the canonical state holds each wanted key with its value.
func (w *World) calcStateHolds(want url.Values) error {
	state, err := w.calcStateValues()
	if err != nil {
		return err
	}
	for key, values := range want {
		if got := state.Get(key); got != values[0] {
			return fail("the encoded state has %s=%q, want %q", key, got, values[0])
		}
	}
	return nil
}

// calcStateNonEmpty checks the canonical state holds each named key with a value.
func (w *World) calcStateNonEmpty(keys ...string) error {
	state, err := w.calcStateValues()
	if err != nil {
		return err
	}
	for _, key := range keys {
		if state.Get(key) == "" {
			return fail("the encoded state has no %s", key)
		}
	}
	return nil
}

// householdSchoolArea is the shared input set the drill scenario chooses.
func householdSchoolArea() url.Values {
	return url.Values{"adults": {"2"}, "schoolkids": {"1"}, "schooltype": {"private"}, "area": {"rural"}}
}

// StepReaderHasChosenRegionHouseholdSchoolAreaOnCostTable runs the step "a reader has chosen a region, a household, a
// school type, and an area on the cost table".
func (w *World) StepReaderHasChosenRegionHouseholdSchoolAreaOnCostTable() error {
	return w.calcOpenPage(calcRegionOnlyURL)
}

// StepReaderFollowsCityLinkOfFirstCostRow runs the step "the reader follows the city link of the first cost table
// row".
func (w *World) StepReaderFollowsCityLinkOfFirstCostRow() error {
	return w.followFirstCostRowLink(1)
}

// StepReaderFollowsCountryLinkOfFirstCostRow runs the step "the reader follows the country link of the first cost
// table row".
func (w *World) StepReaderFollowsCountryLinkOfFirstCostRow() error {
	return w.followFirstCostRowLink(0)
}

// StepCityChosenWithCountryAndRegion checks a city link set the city and merged in its country and region.
func (w *World) StepCityChosenWithCountryAndRegion() error {
	return w.calcStateNonEmpty("city", "country", "region")
}

// StepCountryChosenWithRegion checks a country link set the country and its region, with no city.
func (w *World) StepCountryChosenWithRegion() error {
	if err := w.calcStateNonEmpty("country", "region"); err != nil {
		return err
	}
	return w.mustStatus(http.StatusOK)
}

// StepHouseholdSchoolAreaStayChosen runs the step "the household, school type, and area stay chosen".
func (w *World) StepHouseholdSchoolAreaStayChosen() error {
	return w.calcStateHolds(householdSchoolArea())
}

// StepReaderGoesBackToAllCities follows the city detail's back link as the rendered page gives it.
func (w *World) StepReaderGoesBackToAllCities() error {
	match := backToCitiesLink.FindStringSubmatch(w.body)
	if match == nil {
		return fail("no back link to all cities (body %.300q)", w.body)
	}
	return w.calcOpenPage(html.UnescapeString(match[1]))
}

// StepRegionCountryHouseholdSchoolAreaStayChosenOnCostTab checks the back link kept the region, the country, and the
// shared inputs on the cost tab.
func (w *World) StepRegionCountryHouseholdSchoolAreaStayChosenOnCostTab() error {
	if err := w.calcStateNonEmpty("region", "country"); err != nil {
		return err
	}
	if err := w.calcStateHolds(householdSchoolArea()); err != nil {
		return err
	}
	state, err := w.calcStateValues()
	if err != nil {
		return err
	}
	if tab := state.Get("tab"); tab != "" && tab != "cost" {
		return fail("the back link opens the %q tab, want the cost tab", tab)
	}
	return nil
}
