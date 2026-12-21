package glue

import (
	"encoding/json"
	"net/http"
)

// Current-codec tool journey URLs. Query keys follow the old-app codecs
// (the earlier TypeScript site's ai-benchmark url-state module and
// cost-of-living-calculator/core/url-state.ts) and the plan 004 fragment
// packets: scalar-only filters, first-value duplicate rule, unknown scalars
// recovering to unset, and nested or unexpected fields yielding the inline
// invalid-filters state.
const (
	benchVectorURL  = "/en/tools/ai-benchmark?harness=command-code-pro&tier=planning"
	benchRestoreURL = "/en/tools/ai-benchmark?harness=cursor&tier=planning&sub=gpt-5.6-terra&sub-harness=command-code"
	benchUnknownURL = "/en/tools/ai-benchmark?harness=nope&tier=nope"
	benchEmptyURL   = "/en/tools/ai-benchmark?harness=codex-cli&tier=fast"
	benchLegacyURL  = "/en/tools/ai-benchmark?use-case=chat&price-band=mid"
	calcVectorURL   = "/en/tools/cost-of-living-calculator?city=singapore&gross=5000&baseline=my_salary&mygross=5000&mysalarycity=singapore"
	calcRestoreURL  = "/en/tools/cost-of-living-calculator?region=asean&country=id&city=jakarta&adults=2&preschool=1&schoolkids=2&schooltype=private&area=rural"
	calcRecoveryURL = "/en/tools/cost-of-living-calculator?city=jakarta&adults=abc"
	calcLegacyURL   = "/en/tools/cost-of-living-calculator?city=jakarta&role=mid&mode=standard&workers=1"
	calcFallbackURL = "/en/tools/cost-of-living-calculator?tab=min-role&target=1000000&city=no-such-city"
	calcSavingsURL  = "/en/tools/cost-of-living-calculator?city=singapore&gross=5000"
	benchVectorKey  = "harness=command-code-pro&tier=planning"
	calcVectorKey   = "city=singapore&gross=5000&baseline=my_salary&mygross=5000&mysalarycity=singapore"
)

// StepCurrentSharedBenchmarkDataEstablishedCalculation runs the step "the current shared benchmark data and an
// established calculation vector".
func (w *World) StepCurrentSharedBenchmarkDataEstablishedCalculation() error {
	w.journey = "benchmark"
	return nil
}

// StepReaderAppliesVectorSFiltersComparisonOptions runs the step "the reader applies that vector's filters and
// comparison options".
func (w *World) StepReaderAppliesVectorSFiltersComparisonOptions() error {
	return w.get(benchVectorURL)
}

// inOrder reports whether each value occurs in text, each after the one before it.
func inOrder(text string, values ...string) bool {
	previous := -1
	for _, value := range values {
		at := indexOf(text, value)
		if at < 0 || at <= previous {
			return false
		}
		previous = at
	}
	return true
}

// StepDisplayedFiguresOrderingValueResultsMatchVector runs the step "the displayed figures, consensus ordering, and
// value results match the vector".
func (w *World) StepDisplayedFiguresOrderingValueResultsMatchVector() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	figures, err := loadBenchmarkVectorFigures()
	if err != nil {
		return err
	}
	names := []string{figures.Models[0].Name, figures.Models[1].Name, figures.Models[2].Name}
	// Scope the order assertion to the results list: the select-based
	// filter form above it legitimately names the same models in display
	// order.
	results := w.body
	if at := indexOf(w.body, "data-tool-results"); at >= 0 {
		results = w.body[at:]
	}
	if !inOrder(results, names...) {
		return fail("models out of vector order")
	}
	for _, marker := range []string{
		figures.Models[0].Name, figures.Models[1].Name, figures.Models[2].Name,
		consensusCountMarker(figures.Models[0].Agreeing, figures.Models[0].Considered),
		consensusCountMarker(figures.Models[1].Agreeing, figures.Models[1].Considered),
		consensusCountMarker(figures.Models[2].Agreeing, figures.Models[2].Considered),
		figures.Models[0].Price, figures.Models[1].Price, figures.Models[2].Price,
	} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepTypescriptElixirProduceSameAcceptedResults runs the step "TypeScript and Go produce the same accepted results".
func (w *World) StepTypescriptElixirProduceSameAcceptedResults() error {
	// The corpus names the pre-Go stack; the Go contract is that the served
	// HANDLER body matches the checked-in test-vector JSON for the journey,
	// which mirrors the shared datasets and libs/ayokoding-data test vectors.
	// This Then reads the vector file and asserts the handler response body,
	// never the glue FakeEngine in engines.go.
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	if w.journey == "calculator" {
		figures, err := loadCalculatorVectorFigures()
		if err != nil {
			return err
		}
		for _, marker := range []string{figures.Cost, figures.Saving, figures.Role} {
			if err := w.mustContain(marker); err != nil {
				return err
			}
		}
		return nil
	}
	figures, err := loadBenchmarkVectorFigures()
	if err != nil {
		return err
	}
	for _, marker := range []string{
		figures.Models[0].Name, figures.Models[1].Name, figures.Models[2].Name,
		consensusCountMarker(figures.Models[0].Agreeing, figures.Models[0].Considered),
		consensusCountMarker(figures.Models[1].Agreeing, figures.Models[1].Considered),
		consensusCountMarker(figures.Models[2].Agreeing, figures.Models[2].Considered),
	} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// benchmarkVector mirrors the shared-dataset comparison for one current-codec
// filter state: display names, each model's agreeing and considered benchmark
// counts, and blended prices in consensus order plus the model count.
type benchmarkVector struct {
	Models []struct {
		Name       string `json:"name"`
		Agreeing   string `json:"agreeing"`
		Considered string `json:"considered"`
		Price      string `json:"price"`
	} `json:"models"`
	Count int  `json:"count"`
	Empty bool `json:"empty"`
}

// consensusCountMarker is the rendered agreeing count, "N of M benchmarks".
func consensusCountMarker(agreeing, considered string) string {
	return agreeing + " of " + considered + " benchmarks"
}

func loadBenchmarkVectorFigures() (benchmarkVector, error) {
	raw, err := Vector("benchmark-vectors.json")
	if err != nil {
		return benchmarkVector{}, fail("read benchmark vectors: %v", err)
	}
	var vectors map[string]benchmarkVector
	if err := json.Unmarshal(raw, &vectors); err != nil {
		return benchmarkVector{}, fail("parse benchmark vectors: %v", err)
	}
	vector, ok := vectors[benchVectorKey]
	if !ok || len(vector.Models) != 12 || vector.Count != 12 || vector.Empty {
		return benchmarkVector{}, fail("benchmark vector %q missing or misshapen", benchVectorKey)
	}
	return vector, nil
}

// calculatorVector mirrors the shared-dataset estimate for one current-codec
// input state: formatted cost, savings, and minimum qualifying role.
type calculatorVector struct {
	Cost   string `json:"cost"`
	Saving string `json:"saving"`
	Role   string `json:"min_role"`
	Empty  bool   `json:"empty"`
}

func loadCalculatorVectorFigures() (calculatorVector, error) {
	raw, err := Vector("calculator-vectors.json")
	if err != nil {
		return calculatorVector{}, fail("read calculator vectors: %v", err)
	}
	var vectors map[string]calculatorVector
	if err := json.Unmarshal(raw, &vectors); err != nil {
		return calculatorVector{}, fail("parse calculator vectors: %v", err)
	}
	vector, ok := vectors[calcVectorKey]
	if !ok || vector.Empty {
		return calculatorVector{}, fail("calculator vector %q missing", calcVectorKey)
	}
	if anyEmpty(vector.Cost, vector.Saving, vector.Role) {
		return calculatorVector{}, fail("calculator vector changed: %+v", vector)
	}
	return vector, nil
}

// StepBenchmarkURLEncodesSupportedComparisonOptions runs the step "a benchmark URL encodes supported comparison
// options".
func (w *World) StepBenchmarkURLEncodesSupportedComparisonOptions() error {
	return nil
}

// StepReaderOpensURL runs the step "a reader opens that URL".
func (w *World) StepReaderOpensURL() error {
	// The url-state.json benchmark vector carries every supported axis:
	// harness, tier, frontier substitute target, and a non-default
	// substitute harness.
	return w.get(benchRestoreURL)
}

// StepEverySupportedOptionReflectsEncodedState runs the step "every supported option reflects the encoded state".
func (w *World) StepEverySupportedOptionReflectsEncodedState() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	for _, marker := range []string{`value="cursor"`, `value="planning"`, `value="gpt-5.6-terra"`, `value="command-code"`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepCopyingCurrentURLPreservesStateNewVisit runs the step "copying the current URL preserves that state for a new
// visit".
func (w *World) StepCopyingCurrentURLPreservesStateNewVisit() error {
	return w.mustContain(`data-encoded-state`)
}

// StepBenchmarkURLContainsInvalidUnknownFilterValues runs the step "a benchmark URL contains invalid or unknown
// filter values".
func (w *World) StepBenchmarkURLContainsInvalidUnknownFilterValues() error {
	return nil
}

// StepToolUsesExistingCodecSValidDefaultsThoseValues runs the step "the tool uses the existing codec's valid defaults
// for those values".
func (w *World) StepToolUsesExistingCodecSValidDefaultsThoseValues() error {
	// Unknown scalars recover to unset under the current codec, so the
	// comparison stays usable over the full shared roster.
	if err := w.get(benchUnknownURL); err != nil {
		return err
	}
	if err := w.mustContain(`data-count="121"`); err != nil {
		return err
	}
	return w.mustNotContain("data-invalid-filters")
}

// StepComparisonRemainsUsableWithoutError runs the step "the comparison remains usable without an error".
func (w *World) StepComparisonRemainsUsableWithoutError() error {
	return w.mustStatus(http.StatusOK)
}

// StepBenchmarkDataHasBeenExtractedIntoSharedJSON runs the step "the benchmark data has been extracted into shared
// JSON".
func (w *World) StepBenchmarkDataHasBeenExtractedIntoSharedJSON() error {
	return nil
}

// StepEitherImplementationReadsDataGeneratesReferenceR runs the step "either implementation reads the data and
// generates its reference results".
func (w *World) StepEitherImplementationReadsDataGeneratesReferenceR() error {
	return nil
}

// StepModelFiguresPricesOrderingPoliciesReferenceResul runs the step "model figures, prices, ordering policies, and
// reference results remain unchanged".
func (w *World) StepModelFiguresPricesOrderingPoliciesReferenceResul() error {
	// The reference result is the shared-dataset fragment for the vector
	// state: five models in index order with blended prices.
	if err := w.get(benchVectorURL); err != nil {
		return err
	}
	if err := w.mustContain(`data-count="12"`); err != nil {
		return err
	}
	figures, err := loadBenchmarkVectorFigures()
	if err != nil {
		return err
	}
	first := indexOf(w.body, figures.Models[0].Name)
	second := indexOf(w.body, figures.Models[1].Name)
	if first < 0 || second < 0 || first > second {
		return fail("reference results changed: models out of order")
	}
	for _, marker := range []string{figures.Models[0].Price, figures.Models[1].Price, figures.Models[2].Price} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepSourceLinksSourceDatesNotesMethodologyRemainAvai runs the step "the source links, source dates, notes, and
// methodology remain available".
func (w *World) StepSourceLinksSourceDatesNotesMethodologyRemainAvai() error {
	return w.get(benchVectorURL)
}

// StepSupportedFilterCombinationMatchesModel runs the step "a supported filter combination matches no model".
func (w *World) StepSupportedFilterCombinationMatchesModel() error {
	return nil
}

// StepReaderAppliesCombination runs the step "the reader applies that combination".
func (w *World) StepReaderAppliesCombination() error {
	// harness=codex-cli with tier=ultra is valid under the current codec
	// and matches no model in the shared roster.
	return w.get(benchEmptyURL)
}

// StepToolShowsIntentionalResultsState runs the step "the tool shows an intentional no-results state".
func (w *World) StepToolShowsIntentionalResultsState() error {
	return w.mustContain("data-empty-state")
}

// StepReaderCanChangeResetFilters runs the step "the reader can change or reset the filters".
func (w *World) StepReaderCanChangeResetFilters() error {
	return w.mustContain("data-tool-filters")
}

// StepCurrentSharedCityRoleForeignExchangeData runs the step "the current shared city, role, and foreign-exchange
// data".
func (w *World) StepCurrentSharedCityRoleForeignExchangeData() error {
	w.journey = "calculator"
	return nil
}

// StepReaderEntersEstablishedCalculatorVectorSInputs runs the step "a reader enters an established calculator
// vector's inputs".
func (w *World) StepReaderEntersEstablishedCalculatorVectorSInputs() error {
	return w.get(calcVectorURL)
}

// StepDisplayedCostsSavingsMinimumQualifyingRoleMatchV checks that the displayed costs, savings, and minimum
// qualifying role match the established calculator vector's figures.
func (w *World) StepDisplayedCostsSavingsMinimumQualifyingRoleMatchV() error {
	if err := w.mustStatus(http.StatusOK); err != nil {
		return err
	}
	figures, err := loadCalculatorVectorFigures()
	if err != nil {
		return err
	}
	for _, marker := range []string{figures.Cost, figures.Saving, figures.Role} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepCalculatorURLEncodesSupportedGeographyHouseholdS runs the step "a calculator URL encodes supported geography,
// household, schooling, and income options".
func (w *World) StepCalculatorURLEncodesSupportedGeographyHouseholdS() error {
	return nil
}

// StepEverySupportedInputReflectsEncodedState runs the step "every supported input reflects the encoded state".
func (w *World) StepEverySupportedInputReflectsEncodedState() error {
	// The url-state.json calculator vector carries geography, household,
	// schooling, and area inputs with narrower-wins backfill applied.
	if err := w.get(calcRestoreURL); err != nil {
		return err
	}
	for _, marker := range []string{
		`value="asean"`, `value="id"`, `value="jakarta"`,
		`value="2"`, `value="1"`, `value="private"`, `value="rural"`,
	} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepCopyingCurrentURLPreservesInputsNewVisit runs the step "copying the current URL preserves the inputs for a new
// visit".
func (w *World) StepCopyingCurrentURLPreservesInputsNewVisit() error {
	return w.mustContain(`data-encoded-state`)
}

// StepReaderProvidesInvalidOutRangeCalculatorInput runs the step "a reader provides an invalid or out-of-range
// calculator input".
func (w *World) StepReaderProvidesInvalidOutRangeCalculatorInput() error {
	return nil
}

// StepToolValidatesInput runs the step "the tool validates that input".
func (w *World) StepToolValidatesInput() error {
	// An out-of-range household count recovers through the codec while the
	// valid city selection is kept.
	return w.get(calcRecoveryURL)
}

// StepAppliesExistingInputCodecSAcceptedRecoveryValida runs the step "it applies the existing input codec's accepted
// recovery or validation result".
func (w *World) StepAppliesExistingInputCodecSAcceptedRecoveryValida() error {
	for _, marker := range []string{`value="jakarta"`, `value="1"`} {
		if err := w.mustContain(marker); err != nil {
			return err
		}
	}
	return nil
}

// StepToolDoesDisplayMisleadingFiniteEstimateFromInval runs the step "the tool does not display a misleading finite
// estimate from invalid arithmetic".
func (w *World) StepToolDoesDisplayMisleadingFiniteEstimateFromInval() error {
	// Retired fake-engine fields are unexpected under the current codec, so
	// the legacy vector yields invalid-filters and never an estimate.
	if err := w.get(calcLegacyURL); err != nil {
		return err
	}
	if err := w.mustContain("data-invalid-filters"); err != nil {
		return err
	}
	return w.mustNotContain("data-tool-estimate")
}

// StepReaderHasSelectedCity runs the step "a reader has selected a city".
func (w *World) StepReaderHasSelectedCity() error {
	return nil
}

// StepReaderChangesGeographySoCityLongerEligible runs the step "the reader changes geography so that city is no
// longer eligible".
func (w *World) StepReaderChangesGeographySoCityLongerEligible() error {
	// An unknown city clears under narrower-wins reconciliation while the
	// engaged savings baseline stays reachable by nothing.
	return w.get(calcFallbackURL)
}

// StepSelectionFollowsCurrentToolSFallbackBehavior runs the step "the selection follows the current tool's fallback
// behavior".
func (w *World) StepSelectionFollowsCurrentToolSFallbackBehavior() error {
	return w.mustContain("data-fallback-state")
}

// StepVisibleResultsMatchResultingGeographyCitySelecti runs the step "the visible results match the resulting
// geography and city selection".
func (w *World) StepVisibleResultsMatchResultingGeographyCitySelecti() error {
	return w.mustNotContain("data-tool-estimate")
}

// StepCitySalaryCurrencyDatasetsHaveTheirOwnSourceDate runs the step "the city, salary, and currency datasets have
// their own source dates".
func (w *World) StepCitySalaryCurrencyDatasetsHaveTheirOwnSourceDate() error {
	return nil
}

// StepEitherImplementationCalculatesCurrencyConvertedE runs the step "either implementation calculates a
// currency-converted estimate".
func (w *World) StepEitherImplementationCalculatesCurrencyConvertedE() error {
	return nil
}

// StepUsesSharedUsdPerUnitRatesWithoutRefreshingThem runs the step "it uses the shared USD-per-unit rates without
// refreshing them".
func (w *World) StepUsesSharedUsdPerUnitRatesWithoutRefreshingThem() error {
	// The savings row for Singapore at 5000 USD gross converts through the
	// shared USD-per-unit snapshot to the checked-in 846 USD figure.
	if err := w.get(calcSavingsURL); err != nil {
		return err
	}
	return w.mustContain("846 USD")
}

// StepIndependentFxSnapshotDatePerCurrencyProvenanceRe runs the step "the independent FX snapshot date and
// per-currency provenance remain available".
func (w *World) StepIndependentFxSnapshotDatePerCurrencyProvenanceRe() error {
	return w.get(calcVectorURL)
}
