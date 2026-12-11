package benchmarkpage

// Page view of the AI benchmark: the static header, the methodology, and the
// sources around the filter-driven fragment. The methodology and sources are
// read from the shared dataset, so the explanation cannot drift from scoring.

import (
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

// PageView is everything the full benchmark page renders.
type PageView struct {
	Locale           string
	Title            string
	Subtitle         string
	LastUpdatedLabel string
	LastUpdated      string
	LastUpdatedISO   string
	IndependentOnly  string
	JumpLabel        string
	Fragment         Fragment
	Method           MethodologyView
	Sources          SourcesView
}

// MethodologyView is the "How the score works" disclosure.
type MethodologyView struct {
	Heading        string
	Intro          string
	Benchmarks     []MethodBenchmark
	Roster         string
	Minimum        string
	ScoreBasis     string
	Consensus      string
	Order          string
	NoAverage      string
	RawScores      string
	Unranked       string
	BenchmarkTiers string
	AnchorsIntro   string
	Anchors        []MethodAnchor
	Price          string
	CostPerTask    string
	Caveat         string
	Excluded       string
}

// MethodBenchmark is one benchmark of the methodology: its name, version,
// what it measures, and the order of operators it is read from.
type MethodBenchmark struct {
	Name        string
	Line        string
	Description string
	OrderIntro  string
	OrderNames  string
}

// MethodAnchor is one line of the benchmark anchor list: a benchmark and its tier anchors with their scores.
type MethodAnchor struct {
	Name string
	Text string
}

// SourcesView is the sources section: benchmark operators and price pages,
// each with the date it was checked.
type SourcesView struct {
	Heading           string
	BenchmarksHeading string
	PricesHeading     string
	Citation          string
	Operators         []SourceLink
	Prices            []SourceLink
}

// SourceLink is one source: its name, its link, and its checked and updated text.
type SourceLink struct {
	Name    string
	URL     string
	Checked string
	Updated string
	Cited   string
}

// methodDescriptionKeys maps each benchmark id to its description copy key.
var methodDescriptionKeys = map[string]string{
	"deep-swe":        "aiBenchMethodBenchDeepSwe",
	"terminal-bench":  "aiBenchMethodBenchTerminal",
	"swe-atlas-qna":   "aiBenchMethodBenchQna",
	"frontiercode-aa": "aiBenchMethodBenchFrontier",
}

// BuildPage renders the page view for one filter query, decoded as the fragment decodes it.
func BuildPage(dataset *benchmark.Dataset, query url.Values, locale string) PageView {
	return PageView{
		Locale:           locale,
		Title:            Copy(locale, "aiBenchTitle"),
		Subtitle:         Copy(locale, "aiBenchSubtitle"),
		LastUpdatedLabel: Copy(locale, "aiBenchLastUpdatedLabel"),
		LastUpdated:      FormatDate(dataset.LastUpdated, locale),
		LastUpdatedISO:   dataset.LastUpdated,
		IndependentOnly:  Copy(locale, "aiBenchIndependentOnly"),
		JumpLabel:        Copy(locale, "aiBenchJumpToMethod"),
		Fragment:         DecodeFragment(query, dataset, locale),
		Method:           buildMethodology(dataset, locale),
		Sources:          buildSources(dataset, locale),
	}
}

// buildMethodology reads each rule, version, operator order, and roster scope
// from the shared dataset.
func buildMethodology(dataset *benchmark.Dataset, locale string) MethodologyView {
	frontier, catalogs, inHouse := benchmark.RosterScope(dataset, locale)
	view := MethodologyView{
		Heading:        Copy(locale, "aiBenchMethodHeading"),
		Intro:          Copy(locale, "aiBenchMethodBenchmarksIntro"),
		Roster:         Copy(locale, "aiBenchMethodRoster", "frontier", frontier, "catalogs", catalogs, "inHouse", inHouse),
		Minimum:        Copy(locale, "aiBenchMethodMinimum", "min", strconv.Itoa(dataset.Config.MinScoredBenchmarks)),
		ScoreBasis:     Copy(locale, "aiBenchMethodScoreBasis", "consensus", Copy(locale, "aiBenchScoreBasisConsensus"), "options", strings.Join(scoreBasisNames(dataset), ", ")),
		Consensus:      Copy(locale, "aiBenchMethodConsensus"),
		Order:          Copy(locale, "aiBenchMethodConsensusOrder"),
		NoAverage:      Copy(locale, "aiBenchMethodNoAverage"),
		RawScores:      Copy(locale, "aiBenchMethodRawScores"),
		Unranked:       Copy(locale, "aiBenchMethodUnranked"),
		BenchmarkTiers: Copy(locale, "aiBenchMethodBenchmarkTiers"),
		AnchorsIntro:   Copy(locale, "aiBenchMethodBenchmarkAnchorsIntro"),
		Price:          Copy(locale, "aiBenchMethodPrice"),
		CostPerTask:    Copy(locale, "aiBenchMethodCostPerTask"),
		Caveat:         Copy(locale, "aiBenchMethodCaveat"),
		Excluded:       Copy(locale, "aiBenchMethodExcluded"),
	}
	for _, spec := range dataset.Config.Specs {
		names := make([]string, 0, len(spec.OperatorOrder))
		for _, id := range spec.OperatorOrder {
			names = append(names, dataset.OperatorShortName(id))
		}
		view.Benchmarks = append(view.Benchmarks, MethodBenchmark{
			Name:        spec.Name,
			Line:        Copy(locale, "aiBenchMethodVersion", "version", spec.Version),
			Description: Copy(locale, methodDescriptionKeys[spec.ID]),
			OrderIntro:  Copy(locale, "aiBenchMethodSourceOrderIntro"),
			OrderNames:  joinArrow(names),
		})
	}
	view.Anchors = methodAnchors(dataset, locale)
	return view
}

// methodAnchors lists each benchmark's tier anchors with their scores, in spec order, as the old list does; a benchmark with no anchor score is left out.
func methodAnchors(dataset *benchmark.Dataset, locale string) []MethodAnchor {
	var lines []MethodAnchor
	for _, spec := range dataset.Config.Specs {
		anchors := benchmark.BenchmarkAnchors(dataset, spec.ID)
		var parts []string
		for _, tier := range dataset.Config.AnchoredTiers {
			anchor := anchors[tier]
			if anchor == nil {
				continue
			}
			parts = append(parts, tierLabel(locale, tier)+" "+anchor.Model.Name+" ("+FormatPercent(anchor.Score, locale)+")")
		}
		if len(parts) == 0 {
			continue
		}
		lines = append(lines, MethodAnchor{Name: spec.Name, Text: strings.Join(parts, " · ")})
	}
	return lines
}

// scoreBasisNames lists the benchmark names the score basis control offers, in spec order.
func scoreBasisNames(dataset *benchmark.Dataset) []string {
	names := make([]string, 0, len(dataset.Config.Specs))
	for _, spec := range dataset.Config.Specs {
		names = append(names, spec.Name)
	}
	return names
}

// joinArrow joins operator short names in source order with arrows.
func joinArrow(names []string) string {
	return strings.Join(names, " → ")
}

// buildSources lists the benchmark operators and price pages with their checked dates.
func buildSources(dataset *benchmark.Dataset, locale string) SourcesView {
	view := SourcesView{
		Heading:           Copy(locale, "aiBenchSourcesHeading"),
		BenchmarksHeading: Copy(locale, "aiBenchSourcesBenchmarks"),
		PricesHeading:     Copy(locale, "aiBenchSourcesPrices"),
		Citation:          Copy(locale, "aiBenchSourcesCitation"),
	}
	for _, operator := range dataset.Operators {
		link := SourceLink{
			Name:    operator.Name,
			URL:     operator.URL,
			Checked: Copy(locale, "aiBenchSourcesChecked", "date", FormatDate(operator.CheckedOn, locale)),
			Cited:   Copy(locale, "aiBenchSourcesCitedAs"),
		}
		if operator.SourceUpdated != "" {
			link.Updated = Copy(locale, "aiBenchSourcesUpdated", "date", FormatDate(operator.SourceUpdated, locale))
		}
		view.Operators = append(view.Operators, link)
	}
	for _, price := range dataset.PriceSources {
		view.Prices = append(view.Prices, SourceLink{
			Name:    price.Name,
			URL:     price.URL,
			Checked: Copy(locale, "aiBenchSourcesChecked", "date", FormatDate(price.CheckedOn, locale)),
		})
	}
	return view
}

// indonesianMonths are the Indonesian month names, January first.
var indonesianMonths = []string{
	"Januari", "Februari", "Maret", "April", "Mei", "Juni",
	"Juli", "Agustus", "September", "Oktober", "November", "Desember",
}

// FormatDate renders an ISO date as a long date in the locale, pinned to UTC
// so the date does not shift with the server's zone.
func FormatDate(iso, locale string) string {
	parsed, err := time.Parse("2006-01-02", iso)
	if err != nil {
		return iso
	}
	if locale == "id" {
		return strconv.Itoa(parsed.Day()) + " " + indonesianMonths[parsed.Month()-1] + " " + strconv.Itoa(parsed.Year())
	}
	return parsed.Format("January 2, 2006")
}
