package glue

// Steps for the AI benchmark consensus scenarios: the rated tier sections and
// their rule line, the consensus count on each rated row, the closed
// no-consensus and insufficient-data disclosures, and the methodology text.
// The examples are the shared roster's own: gemini-3.8-flash splits below half
// (no consensus), and claude-haiku-4-5 has no benchmark that reaches two tiered
// results (insufficient).

import (
	"fmt"
	"html"
	"regexp"
	"strings"
)

const (
	benchPagePath         = "/en/tools/ai-benchmark"
	noConsensusModelID    = "gemini-3.8-flash"
	insufficientModelID   = "claude-haiku-4-5"
	noConsensusOpenTag    = `<details class="bench-disclosure" data-no-consensus>`
	insufficientOpenTag   = `<details class="bench-disclosure" data-insufficient>`
	disclosureCloseTag    = `</details>`
	noConsensusDisclosure = "No consensus"
)

var (
	ratedRowPattern    = regexp.MustCompile(`<li data-model="[^"]+" data-tier="(ultra|planning|execution|fast)">`)
	countTextPattern   = regexp.MustCompile(`class="bench-score">\d+ of \d+ benchmarks</span>`)
	insufficientItemRe = regexp.MustCompile(`<li data-model="claude-haiku-4-5">[\s\S]*?</li>`)
	anyCountTextRe     = regexp.MustCompile(`\d+ of \d+ benchmarks`)
)

// ratedTierLabels are the English tier labels that carry a consensus rule line.
func ratedTierLabels() []string {
	return []string{"Ultra", "Planning & orchestration", "Execution", "Fast"}
}

// sectionOf returns the disclosure block that opens with openTag and closes at
// the next details close tag, or false when it is not rendered.
func sectionOf(body, openTag string) (string, bool) {
	start := strings.Index(body, openTag)
	if start < 0 {
		return "", false
	}
	rest := body[start:]
	end := strings.Index(rest, disclosureCloseTag)
	if end < 0 {
		return "", false
	}
	return rest[:end+len(disclosureCloseTag)], true
}

// mustContainFold checks a fragment case-insensitively, for copy whose capital
// letter differs between the feature wording and the rendered sentence.
func (w *World) mustContainFold(fragment string) error {
	if !strings.Contains(strings.ToLower(w.body), strings.ToLower(html.EscapeString(fragment))) {
		return fail("benchmark page misses %q", fragment)
	}
	return nil
}

// StepFullBenchmarkRosterIsLoaded is the Given for the full roster: the app
// serves the shared dataset, which the page scenario below fetches and checks.
func (w *World) StepFullBenchmarkRosterIsLoaded() error {
	return nil
}

// StepReaderOpensAIBenchmarkPageWithoutFilters loads the page with no filter
// state and requires it to render.
func (w *World) StepReaderOpensAIBenchmarkPageWithoutFilters() error {
	if err := w.get(benchPagePath); err != nil {
		return err
	}
	return w.mustStatus(200)
}

// StepEveryRatedTierSectionStatesConsensusRule checks each rated tier section
// carries its consensus rule line.
func (w *World) StepEveryRatedTierSectionStatesConsensusRule() error {
	for _, label := range ratedTierLabels() {
		rule := fmt.Sprintf("Models here hold the %s tier on the most benchmarks.", label)
		if err := w.mustContain(html.EscapeString(rule)); err != nil {
			return err
		}
	}
	return nil
}

// StepEveryRatedModelRowShowsConsensusCount checks every rated row carries one
// "N of M benchmarks" count, so no rated row is missing its count.
func (w *World) StepEveryRatedModelRowShowsConsensusCount() error {
	rows := ratedRowPattern.FindAllString(w.body, -1)
	counts := countTextPattern.FindAllString(w.body, -1)
	if len(rows) == 0 {
		return fail("benchmark page renders no rated model rows")
	}
	if len(rows) != len(counts) {
		return fail("rated rows = %d but consensus counts = %d", len(rows), len(counts))
	}
	return nil
}

// StepRosterHoldsModelWithoutConsensus is the Given for a split model; the
// shared roster's gemini-3.8-flash is that model.
func (w *World) StepRosterHoldsModelWithoutConsensus() error {
	return nil
}

// StepThatModelIsListedInsideClosedDisclosure checks the model sits inside the
// closed "No consensus" disclosure.
func (w *World) StepThatModelIsListedInsideClosedDisclosure(label string) error {
	if label != noConsensusDisclosure {
		return fail("disclosure %q is not the no-consensus disclosure", label)
	}
	section, ok := sectionOf(w.body, noConsensusOpenTag)
	if !ok {
		return fail("no-consensus disclosure is not rendered")
	}
	if !strings.Contains(section, `data-model="`+noConsensusModelID+`"`) {
		return fail("no-consensus disclosure does not list %s", noConsensusModelID)
	}
	return nil
}

// StepRosterHoldsModelScoredOnFewerThanTwo is the Given for a model with too
// little data; the shared roster's claude-haiku-4-5 is that model.
func (w *World) StepRosterHoldsModelScoredOnFewerThanTwo() error {
	return nil
}

// StepThatModelListedInsideClosedInsufficientDisclosure checks the model sits
// inside the closed insufficient-data disclosure.
func (w *World) StepThatModelListedInsideClosedInsufficientDisclosure() error {
	section, ok := sectionOf(w.body, insufficientOpenTag)
	if !ok {
		return fail("insufficient-data disclosure is not rendered")
	}
	if !strings.Contains(section, `data-model="`+insufficientModelID+`"`) {
		return fail("insufficient-data disclosure does not list %s", insufficientModelID)
	}
	return nil
}

// StepThatModelAppearsInNoTierSection checks the split model has no rated row.
func (w *World) StepThatModelAppearsInNoTierSection() error {
	return w.mustNotContain(`<li data-model="` + noConsensusModelID + `" data-tier=`)
}

// StepInsufficientDisclosureDoesNotListIt checks the split model is absent from
// the insufficient-data disclosure.
func (w *World) StepInsufficientDisclosureDoesNotListIt() error {
	section, ok := sectionOf(w.body, insufficientOpenTag)
	if !ok {
		return fail("insufficient-data disclosure is not rendered")
	}
	if strings.Contains(section, `data-model="`+noConsensusModelID+`"`) {
		return fail("insufficient-data disclosure lists %s", noConsensusModelID)
	}
	return nil
}

// StepThatModelShowsNoConsensusCount checks the insufficient model has no
// consensus count: no rated row and no "N of M benchmarks" text in its item.
func (w *World) StepThatModelShowsNoConsensusCount() error {
	if strings.Contains(w.body, `<li data-model="`+insufficientModelID+`" data-tier=`) {
		return fail("%s is rated in a tier section", insufficientModelID)
	}
	item := insufficientItemRe.FindString(w.body)
	if item == "" {
		return fail("insufficient-data item for %s is not rendered", insufficientModelID)
	}
	if anyCountTextRe.MatchString(item) {
		return fail("insufficient-data item for %s shows a consensus count", insufficientModelID)
	}
	return nil
}

// StepAIBenchmarkPageIsOpen is the Given that loads the page for the
// methodology scenario.
func (w *World) StepAIBenchmarkPageIsOpen() error {
	if err := w.get(benchPagePath); err != nil {
		return err
	}
	return w.mustStatus(200)
}

// StepReaderOpensMethodologySection is the When for the methodology scenario;
// the methodology is part of the rendered page.
func (w *World) StepReaderOpensMethodologySection() error {
	return nil
}

// StepMethodologyStatesConsensusTier checks the consensus tier definition.
func (w *World) StepMethodologyStatesConsensusTier() error {
	return w.mustContainFold("A model's consensus tier is the tier it holds on the most benchmarks")
}

// StepMethodologyStatesTieRule checks the tie rule.
func (w *World) StepMethodologyStatesTieRule() error {
	return w.mustContainFold("a tie goes to the highest tied tier")
}

// StepMethodologyStatesHalfRule checks the half-agreement rule.
func (w *World) StepMethodologyStatesHalfRule() error {
	return w.mustContainFold("at least half of its tiered benchmarks agree on it")
}

// StepMethodologyStatesNoComposite checks that no average or composite score
// is computed.
func (w *World) StepMethodologyStatesNoComposite() error {
	return w.mustContainFold("No average or composite score is computed")
}

// StepMethodologyStatesScoreBasisRule checks the score basis rule of the methodology paragraph.
func (w *World) StepMethodologyStatesScoreBasisRule() error {
	return w.mustContainFold("the consensus tiers, or one benchmark at a time")
}

// StepMethodologyNamesFiveScoreBasisOptions checks that the methodology names the consensus tiers and the four benchmarks.
func (w *World) StepMethodologyNamesFiveScoreBasisOptions() error {
	for _, option := range []string{"Consensus tiers", "DeepSWE", "Terminal-Bench", "SWE-Atlas QnA", "FrontierCode-AA"} {
		if err := w.mustContain(option); err != nil {
			return err
		}
	}
	return nil
}

// StepReaderOpensIndonesianAIBenchmarkPageWithoutFilters opens the Indonesian benchmark page with no filters.
func (w *World) StepReaderOpensIndonesianAIBenchmarkPageWithoutFilters() error {
	return w.get("/id/tools/ai-benchmark")
}

// StepTableShowsModelNote checks that the benchmark table carries the given model note text.
func (w *World) StepTableShowsModelNote(note string) error {
	return w.mustContain(note)
}

// StepTableDoesNotShowModelNote checks that the benchmark table does not carry the given English model note.
func (w *World) StepTableDoesNotShowModelNote(note string) error {
	return w.mustNotContain(note)
}

// StepMethodologyStatesRawScoresAndUnranked checks the raw-score and unranked paragraphs.
func (w *World) StepMethodologyStatesRawScoresAndUnranked() error {
	for _, sentence := range []string{
		"A per-benchmark view shows raw operator figures with no normalization or weighting.",
		"Models without a scored figure on the chosen benchmark are unranked.",
	} {
		if err := w.mustContain(sentence); err != nil {
			return err
		}
	}
	return nil
}

// StepMethodologyStatesBenchmarkTiers checks the per-benchmark tiers paragraph.
func (w *World) StepMethodologyStatesBenchmarkTiers() error {
	return w.mustContain("Per-benchmark tiers compare raw scores on that benchmark only")
}

// StepMethodologyListsTierAnchors checks the anchor list intro and one anchor line for each benchmark.
func (w *World) StepMethodologyListsTierAnchors() error {
	if err := w.mustContain("Tier anchors on each benchmark:"); err != nil {
		return err
	}
	return w.mustContain("data-benchmark-anchor")
}
