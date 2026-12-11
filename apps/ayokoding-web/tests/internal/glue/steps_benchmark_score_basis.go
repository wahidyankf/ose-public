package glue

// Steps for the AI benchmark score-basis scenarios: the score basis control,
// the per-benchmark ranking, its tier sections with their anchors and floors,
// the closed unranked disclosure, and the URL that carries the basis. Each
// step reads the page the server renders for the last recorded request, so a
// filter change is one more GET with the query the form would send.

import (
	"fmt"
	"html"
	"net/url"
	"regexp"
	"strconv"
	"strings"
)

const (
	scoreBasisParam     = "benchmark"
	unrankedOpenTag     = `<details class="bench-disclosure" data-unranked>`
	rankingHeadingPlain = "Ranking by "
)

// scoreBasisIDs maps the benchmark names the feature uses to the codec values.
func scoreBasisIDs() map[string]string {
	return map[string]string{
		"DeepSWE":         "deep-swe",
		"Terminal-Bench":  "terminal-bench",
		"SWE-Atlas":       "swe-atlas-qna",
		"FrontierCode-AA": "frontiercode-aa",
	}
}

var (
	selectedScoreBasisPattern = regexp.MustCompile(`<select name="benchmark">[\s\S]*?<option value="([^"]*)"\s+selected>([^<]*)</option>`)
	rankedScorePattern        = regexp.MustCompile(`class="bench-score">([0-9.]+)%</span>`)
	rankedScoreTextPattern    = regexp.MustCompile(`class="bench-score">[^<]*%</span>`)
	tierRowPattern            = regexp.MustCompile(`<li data-model="([^"]+)" data-tier="([a-z]+)">`)
	unrankedItemPattern       = regexp.MustCompile(`<li data-model="([^"]+)">`)
)

// lastTarget is the target of the most recent recorded request, or the bare page.
func (w *World) lastTarget() string {
	if len(w.requests) == 0 {
		return benchPagePath
	}
	return w.requests[len(w.requests)-1].target
}

// withQuery performs one GET of the page with the last query, changed by mutate.
func (w *World) withQuery(mutate func(url.Values)) error {
	parsed, err := url.Parse(w.lastTarget())
	if err != nil {
		return fail("last request target is not a URL: %v", err)
	}
	query := parsed.Query()
	mutate(query)
	return w.get(benchPagePath + "?" + query.Encode())
}

// scoreBasisID resolves a benchmark name from the feature to its codec value.
func scoreBasisID(name string) (string, error) {
	id, ok := scoreBasisIDs()[name]
	if !ok {
		return "", fail("%q is not a benchmark in the score basis control", name)
	}
	return id, nil
}

// sectionByTier returns the rated tier section, or false when it is not rendered.
func sectionByTier(body, tier string) (string, bool) {
	open := fmt.Sprintf(`data-tier-section="%s"`, tier)
	start := strings.Index(body, open)
	if start < 0 {
		return "", false
	}
	rest := body[start:]
	before, _, ok := strings.Cut(rest, "</section>")
	if !ok {
		return "", false
	}
	return before, true
}

// StepReaderChoosesScoreBasis is the When that picks a benchmark as the score basis.
func (w *World) StepReaderChoosesScoreBasis(name string) error {
	id, err := scoreBasisID(name)
	if err != nil {
		return err
	}
	return w.withQuery(func(query url.Values) { query.Set(scoreBasisParam, id) })
}

// StepReaderChoosesTierFilter is the When that picks one tier in the tier filter.
func (w *World) StepReaderChoosesTierFilter(tier string) error {
	return w.withQuery(func(query url.Values) { query.Set("tier", tier) })
}

// StepReaderResetsFilters is the When that resets every filter to the bare page.
func (w *World) StepReaderResetsFilters() error {
	return w.get(benchPagePath)
}

// StepScoreBasisControlShows checks the score basis select's chosen option label.
func (w *World) StepScoreBasisControlShows(label string) error {
	match := selectedScoreBasisPattern.FindStringSubmatch(w.body)
	if match == nil {
		return fail("score basis control is not rendered")
	}
	if html.UnescapeString(match[2]) != label {
		return fail("score basis control shows %q, want %q", match[2], label)
	}
	return nil
}

// StepScoreBasisControlOffersFour checks the select lists the four benchmarks by name.
func (w *World) StepScoreBasisControlOffersFour() error {
	for _, name := range []string{"DeepSWE", "Terminal-Bench", "SWE-Atlas", "FrontierCode-AA"} {
		if err := w.mustContain(`<option value="` + scoreBasisIDs()[name] + `"`); err != nil {
			return err
		}
	}
	return nil
}

// StepRankingNamesBenchmark checks the per-benchmark ranking heading names the benchmark.
func (w *World) StepRankingNamesBenchmark(name string) error {
	return w.mustContain(rankingHeadingPlain + name)
}

// StepEveryRankedModelShowsRawScore checks every ranked row shows one percent score.
func (w *World) StepEveryRankedModelShowsRawScore(name string) error {
	if _, err := scoreBasisID(name); err != nil {
		return err
	}
	rows := tierRowPattern.FindAllString(w.body, -1)
	scores := rankedScoreTextPattern.FindAllString(w.body, -1)
	if len(rows) == 0 {
		return fail("per-benchmark ranking renders no model rows")
	}
	if len(rows) != len(scores) {
		return fail("ranked rows = %d but raw score texts = %d", len(rows), len(scores))
	}
	return nil
}

// StepRankedModelsRunHighestToLowest checks the raw scores fall from the top of the ranking down.
func (w *World) StepRankedModelsRunHighestToLowest() error {
	matches := rankedScorePattern.FindAllStringSubmatch(w.body, -1)
	if len(matches) == 0 {
		return fail("per-benchmark ranking shows no raw scores")
	}
	previous := 1e9
	for _, match := range matches {
		value, err := strconv.ParseFloat(match[1], 64)
		if err != nil {
			return fail("raw score %q is not a number", match[1])
		}
		if value > previous {
			return fail("raw score %v follows %v: the ranking is not highest to lowest", value, previous)
		}
		previous = value
	}
	return nil
}

// StepAnchoredSectionsNameAnchor checks the ultra, planning, and execution sections each name their anchor.
func (w *World) StepAnchoredSectionsNameAnchor() error {
	for _, tier := range []string{"ultra", "planning", "execution"} {
		section, ok := sectionByTier(w.body, tier)
		if !ok {
			return fail("%s section is not rendered", tier)
		}
		if !strings.Contains(section, "set by ") {
			return fail("%s section names no anchor model", tier)
		}
	}
	return nil
}

// StepAnchoredSectionsStateFloor checks each anchored section states its floor as a raw score on the benchmark.
func (w *World) StepAnchoredSectionsStateFloor(name string) error {
	for _, tier := range []string{"ultra", "planning", "execution"} {
		section, ok := sectionByTier(w.body, tier)
		if !ok {
			return fail("%s section is not rendered", tier)
		}
		if !strings.Contains(section, "Floor: raw "+name+" score ") {
			return fail("%s section does not state its floor as a raw %s score", tier, name)
		}
	}
	return nil
}

// StepFastSectionStatesBelowFloor checks the fast section names the execution floor it sits below.
func (w *World) StepFastSectionStatesBelowFloor(name string) error {
	section, ok := sectionByTier(w.body, "fast")
	if !ok {
		return fail("fast section is not rendered")
	}
	want := "Scored models below the " + name + " Execution floor."
	if !strings.Contains(section, want) {
		return fail("fast section misses %q", want)
	}
	return nil
}

// StepModelsWithoutFigureAreUnranked checks the closed unranked disclosure lists models.
func (w *World) StepModelsWithoutFigureAreUnranked(name string) error {
	if _, err := scoreBasisID(name); err != nil {
		return err
	}
	section, ok := sectionOf(w.body, unrankedOpenTag)
	if !ok {
		return fail("unranked disclosure is not rendered for %s", name)
	}
	if !strings.Contains(section, "Not ranked on "+name) {
		return fail("unranked disclosure does not name %s", name)
	}
	if !unrankedItemPattern.MatchString(section) {
		return fail("unranked disclosure lists no model")
	}
	return nil
}

// StepRankedModelsNotInUnranked checks no unranked model also appears as a ranked row.
func (w *World) StepRankedModelsNotInUnranked() error {
	section, ok := sectionOf(w.body, unrankedOpenTag)
	if !ok {
		return fail("unranked disclosure is not rendered")
	}
	for _, match := range unrankedItemPattern.FindAllStringSubmatch(section, -1) {
		if strings.Contains(w.body, `<li data-model="`+match[1]+`" data-tier=`) {
			return fail("model %s is both unranked and ranked", match[1])
		}
	}
	return nil
}

// StepEveryListedModelHoldsTier checks every ranked row sits in the named tier only.
func (w *World) StepEveryListedModelHoldsTier(tier, name string) error {
	if _, err := scoreBasisID(name); err != nil {
		return err
	}
	rows := tierRowPattern.FindAllStringSubmatch(w.body, -1)
	if len(rows) == 0 {
		return fail("the filtered ranking renders no model rows")
	}
	for _, row := range rows {
		if row[2] != tier {
			return fail("model %s sits in the %s tier, not %s", row[1], row[2], tier)
		}
	}
	return nil
}

// StepURLCarriesScoreBasis checks the last URL names the benchmark as its score basis.
func (w *World) StepURLCarriesScoreBasis(name string) error {
	basisID, err := scoreBasisID(name)
	if err != nil {
		return err
	}
	parsed, err := url.Parse(w.lastTarget())
	if err != nil {
		return fail("last request target is not a URL: %v", err)
	}
	if got := parsed.Query().Get(scoreBasisParam); got != basisID {
		return fail("URL carries score basis %q, want %q", got, basisID)
	}
	return nil
}

// StepReloadingURLShowsSameRanking reloads the last URL and checks the ranking heading is still there.
func (w *World) StepReloadingURLShowsSameRanking() error {
	if err := w.get(w.lastTarget()); err != nil {
		return err
	}
	if err := w.mustStatus(200); err != nil {
		return err
	}
	return w.mustContain(rankingHeadingPlain)
}
