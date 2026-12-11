package glue

import (
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
)

const (
	calculatorPagePath = "/en/tools/cost-of-living-calculator"
	// rosterBenchmarks is the four benchmarks the score basis offers; a consensus bar is agreeing / rosterBenchmarks.
	rosterBenchmarks = 4
	touchTargetRule  = "min-height: 44px"
)

var (
	benchmarkRowPattern = regexp.MustCompile(`<li data-model="[^"]*" data-tier="[^"]*">([\s\S]*?)</li>`)
	barFillPattern      = regexp.MustCompile(`bench-bar-fill[^"]*" style="width: ([0-9.]+)%"`)
	benchScorePattern   = regexp.MustCompile(`<span class="bench-score">([0-9]+) of ([0-9]+) benchmarks</span>`)
	encodedStatePattern = regexp.MustCompile(`data-encoded-state="([^"]*)"`)
	countryFirstPattern = regexp.MustCompile(`>Country</th>\s*<th scope="col">City</th>`)
	moneyCellPattern    = regexp.MustCompile(`<td\s[^>]*class="calc-num[^"]*"[^>]*>([\s\S]*?)</td>`)
	tagPattern          = regexp.MustCompile(`<[^>]+>`)
	displayFirstPattern = regexp.MustCompile(`^<span>[^<]+</span>\s*<span class="calc-money-local">`)
	moneyTDPattern      = regexp.MustCompile(`<td\b[^>]*>([\s\S]*?)</td>`)
	currencyCodePattern = regexp.MustCompile(`[A-Z]{3}`)
	calcTabPattern      = regexp.MustCompile(`<a\s+href="[^"]*"\s+class="calc-tab[^"]*"\s+(?:aria-current="page"\s+)?aria-describedby="tab-desc-([^"]+)"\s*>[^<]*</a\s*>`)
	cssHrefPattern      = regexp.MustCompile(`<link rel="stylesheet" href="(/assets/css/[^"]+)"`)
	cssRulePattern      = regexp.MustCompile(`([^{}]+)\{([^{}]*)\}`)
	selectPattern       = regexp.MustCompile(`<select\s[^>]*?name="([a-z]+)"[^>]*>([\s\S]*?)</select>`)
	selectedOptionPat   = regexp.MustCompile(`<option value="[^"]*"\s+selected>([^<]*)</option>`)
	backLinkPattern     = regexp.MustCompile(`<a href="([^"]+)"[^>]*>\s*← Back to all cities`)
)

// benchmarkParamFor maps a score filter control to the query parameter it owns.
func benchmarkParamFor() map[string]string {
	return map[string]string{"tier filter": "tier", "score basis": scoreBasisParam}
}

// calculatorSelectFor maps a control named in a deep-link scenario to its form select.
func calculatorSelectFor() map[string]string {
	return map[string]string{"Adults": "adults", "Country": "country", "City": "city"}
}

// touchTargetSelectors names the stylesheet selector of each calculator control the 44 pixel scenario checks.
func touchTargetSelectors() map[string]string {
	return map[string]string{
		"segmented radio":        ".calc-segment-option",
		"baseline source option": ".calc-segment-option",
		"tab trigger":            ".calc-tab",
		"geo-filter select":      "[data-geo-filters] > label > select",
	}
}

// StepBenchmarkURLCarries opens the benchmark page with the query the scenario names.
func (w *World) StepBenchmarkURLCarries(query string) error {
	return w.get(benchPagePath + "?" + query)
}

// StepReaderResetsControlToDefault clears the parameter the control owns, as choosing its default does.
func (w *World) StepReaderResetsControlToDefault(control string) error {
	param, ok := benchmarkParamFor()[control]
	if !ok {
		return fail("no parameter is named for the control %q", control)
	}
	return w.withQuery(func(query url.Values) { query.Del(param) })
}

// encodedBenchmarkState returns the query the page carries in its encoded state.
func (w *World) encodedBenchmarkState() (url.Values, error) {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return nil, err
	}
	match := encodedStatePattern.FindStringSubmatch(w.body)
	if match == nil {
		return nil, fail("the benchmark page carries no encoded state")
	}
	return url.ParseQuery(match[1])
}

// StepURLNoLongerCarriesParameter checks the page's state no longer carries the named parameter.
func (w *World) StepURLNoLongerCarriesParameter(param string) error {
	state, err := w.encodedBenchmarkState()
	if err != nil {
		return err
	}
	if state.Has(param) {
		return fail("the URL still carries %q: %v", param, state)
	}
	return nil
}

// StepURLStillCarries checks the page's state still carries the named parameter and value.
func (w *World) StepURLStillCarries(pair string) error {
	state, err := w.encodedBenchmarkState()
	if err != nil {
		return err
	}
	key, value, _ := strings.Cut(pair, "=")
	if state.Get(key) != value {
		return fail("the URL lost %q: %v", pair, state)
	}
	return nil
}

// StepEachRatedBarAgreesWithCount checks each rated model's bar is its agreeing count out of the four roster benchmarks.
func (w *World) StepEachRatedBarAgreesWithCount() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	checked := 0
	for _, row := range benchmarkRowPattern.FindAllStringSubmatch(w.body, -1) {
		fill := barFillPattern.FindStringSubmatch(row[1])
		score := benchScorePattern.FindStringSubmatch(row[1])
		if fill == nil || score == nil {
			continue
		}
		agreeing, err := strconv.Atoi(score[1])
		if err != nil {
			return err
		}
		want := strconv.FormatFloat(float64(agreeing)/float64(rosterBenchmarks)*100, 'f', 1, 64)
		if fill[1] != want {
			return fail("bar width %s%% does not match %d of %d roster benchmarks (want %s%%)", fill[1], agreeing, rosterBenchmarks, want)
		}
		checked++
	}
	if checked == 0 {
		return fail("the benchmark page renders no rated bar")
	}
	return nil
}

// StepMethodologyStatesBelowHalfNoConsensus checks the methodology says a model below half has no consensus tier.
func (w *World) StepMethodologyStatesBelowHalfNoConsensus() error {
	return w.mustContain("a model below half has no consensus tier")
}

// StepMethodologyStatesTierOrdering checks the methodology states the within-tier ordering.
func (w *World) StepMethodologyStatesTierOrdering() error {
	return w.mustContain("Inside a tier, models are ordered by how many benchmarks agree, then by how many benchmarks rated the model.")
}

// StepResultsTableCountryBeforeCity checks the results table's Country column sits immediately left of its City column.
func (w *World) StepResultsTableCountryBeforeCity() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if !countryFirstPattern.MatchString(w.body) {
		return fail("the results table does not show Country immediately left of City")
	}
	return nil
}

// StepEveryMoneyCellDualCurrency checks each money cell that shows an amount carries a local currency code and a USD amount.
func (w *World) StepEveryMoneyCellDualCurrency() error {
	checked := 0
	for _, cell := range moneyCellPattern.FindAllStringSubmatch(w.body, -1) {
		text := strings.TrimSpace(tagPattern.ReplaceAllString(cell[1], " "))
		if text == "—" {
			continue
		}
		checked++
		if !strings.Contains(text, "$") || !currencyCodePattern.MatchString(text) {
			return fail("money cell %q lacks its local currency code or its USD amount", text)
		}
	}
	if checked == 0 {
		return fail("the results table renders no money cell with an amount")
	}
	return nil
}

// StepMinRoleMoneyDisplayFirstLocalSecond checks no minimum-role money cell that pairs a display amount with a local amount lists the local one first.
func (w *World) StepMinRoleMoneyDisplayFirstLocalSecond() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	pairs := 0
	for _, cell := range moneyTDPattern.FindAllStringSubmatch(w.body, -1) {
		inner := strings.TrimSpace(cell[1])
		if !strings.Contains(inner, "calc-money-local") || !strings.Contains(inner, "<span>") {
			continue
		}
		if strings.HasPrefix(inner, "<span class=\"calc-money-local\">") {
			return fail("a minimum-role money cell lists its local currency before its display currency: %q", inner)
		}
		if displayFirstPattern.MatchString(inner) {
			pairs++
		}
	}
	if pairs == 0 {
		return fail("no minimum-role money cell pairs a display amount with its local currency")
	}
	return nil
}

// StepEachTabDescribedByOwnElement checks each tab's aria-describedby names one description element of its own.
func (w *World) StepEachTabDescribedByOwnElement() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	tabs := calcTabPattern.FindAllStringSubmatch(w.body, -1)
	if len(tabs) != 3 {
		return fail("the calculator renders %d tab triggers, want 3", len(tabs))
	}
	for _, tab := range tabs {
		id := `id="tab-desc-` + tab[1] + `" class="calc-tab-desc"`
		if n := count(w.body, id); n != 1 {
			return fail("tab %q is described by %d description elements, want 1", tab[1], n)
		}
	}
	return nil
}

// StepDeepLinkWithQuery opens the calculator with the deep-link query the scenario names.
func (w *World) StepDeepLinkWithQuery(query string) error {
	return w.get(calculatorPagePath + "?" + query)
}

// StepControlShowsDefault checks the named calculator select shows its default option.
func (w *World) StepControlShowsDefault(control, label string) error {
	name, ok := calculatorSelectFor()[control]
	if !ok {
		return fail("no select is named for the control %q", control)
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	for _, sel := range selectPattern.FindAllStringSubmatch(w.body, -1) {
		if sel[1] != name {
			continue
		}
		selected := selectedOptionPat.FindStringSubmatch(sel[2])
		if selected == nil {
			return fail("the %s select shows no selected option", control)
		}
		if strings.TrimSpace(selected[1]) != label {
			return fail("the %s control shows %q, want %q", control, selected[1], label)
		}
		return nil
	}
	return fail("the calculator renders no %s select", control)
}

// StepCityDetailWithQuery opens the single-city detail with the query the scenario names.
func (w *World) StepCityDetailWithQuery(query string) error {
	return w.get(calculatorPagePath + "?" + query)
}

// StepBackLinkKeepsScopeDropsCity checks the back link to all cities keeps the named scope and drops the city.
func (w *World) StepBackLinkKeepsScopeDropsCity(scope string) error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	match := backLinkPattern.FindStringSubmatch(w.body)
	if match == nil {
		return fail("the city detail has no back link to all cities")
	}
	parsed, err := url.Parse(strings.ReplaceAll(match[1], "&amp;", "&"))
	if err != nil {
		return fail("the back link is not a URL: %v", err)
	}
	query := parsed.Query()
	if query.Has("city") {
		return fail("the back link still carries the city: %q", match[1])
	}
	kept, err := url.ParseQuery(scope)
	if err != nil {
		return err
	}
	for key := range kept {
		if query.Get(key) != kept.Get(key) {
			return fail("the back link lost %s=%s: %q", key, kept.Get(key), match[1])
		}
	}
	return nil
}

// StepReaderViewsCalculatorTabAtWidth checks the width is a pixel count and opens the calculator. The touch-target
// check reads the stylesheet the calculator links; the layout measurement is in the browser suite.
func (w *World) StepReaderViewsCalculatorTabAtWidth(_, width string) error {
	if _, err := strconv.Atoi(width); err != nil {
		return fail("width %q is not a number", width)
	}
	return w.get(calculatorPagePath)
}

// StepControlAtLeast44PixelsTall checks the stylesheet the calculator links gives the control a 44 pixel minimum height.
func (w *World) StepControlAtLeast44PixelsTall(control string) error {
	needle, ok := touchTargetSelectors()[control]
	if !ok {
		return fail("no selector is named for the control %q", control)
	}
	if err := w.get(calculatorPagePath); err != nil {
		return err
	}
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	match := cssHrefPattern.FindStringSubmatch(w.body)
	if match == nil {
		return fail("the calculator links no stylesheet")
	}
	if err := w.get(match[1]); err != nil {
		return err
	}
	for _, rule := range cssRulePattern.FindAllStringSubmatch(w.body, -1) {
		if strings.Contains(rule[1], needle) && strings.Contains(rule[2], touchTargetRule) {
			return nil
		}
	}
	return fail("no stylesheet rule gives %q a 44 pixel minimum height", needle)
}
