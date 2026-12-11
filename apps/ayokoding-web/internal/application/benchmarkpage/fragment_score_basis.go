package benchmarkpage

// The score basis view of the comparison fragment: the per-benchmark tier
// map with each tier's anchor and floor, the closed unranked list, and the
// table whose tier column is the chosen benchmark's tier. The old page's
// score-basis sections (ai-benchmark/shell tier-map.tsx, insufficient-list.tsx,
// model-table.tsx) are the reference.

import (
	"sort"
	"strconv"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

// basisOptions lists the score basis choices: the consensus tiers, then each
// benchmark by its name.
func basisOptions(dataset *benchmark.Dataset, locale string) []benchmark.Option {
	options := make([]benchmark.Option, 0, 1+len(dataset.Config.Specs))
	options = append(options, benchmark.Option{Value: "", Label: Copy(locale, keyAiBenchScoreBasisConsensus)})
	for _, spec := range dataset.Config.Specs {
		options = append(options, benchmark.Option{Value: spec.ID, Label: spec.Name})
	}
	return options
}

// benchmarkName is a benchmark's display name, or its id when it has no spec.
func benchmarkName(dataset *benchmark.Dataset, id string) string {
	if spec, ok := dataset.Spec(id); ok {
		return spec.Name
	}
	return id
}

// scoreBasisSections fills the score basis view of the fragment and returns it.
// The consensus disclosures are left empty: the unranked list replaces them.
func scoreBasisSections(dataset *benchmark.Dataset, shown []benchmark.Model, state benchmark.URLState, locale string, fragment Fragment) Fragment {
	name := benchmarkName(dataset, state.Benchmark)
	groups := benchmark.ComputeBenchmarkGroups(shown, state.Benchmark, dataset)
	fragment.TierHeading = Copy(locale, keyAiBenchRankListHeading, "benchmark", name)
	fragment.Tiers = buildBenchmarkSections(dataset, groups, state, locale)
	fragment.Unranked = buildBenchmarkUnranked(dataset, groups.Unranked, state.Benchmark, locale)
	fragment.Table = buildBenchmarkTable(dataset, shown, state.Benchmark, locale)
	fragment.Finder = buildFinder(dataset, state, locale)
	return fragment
}

// buildBenchmarkSections draws the per-benchmark rated tiers, highest first,
// honouring the tier filter. Each row's bar is its raw score on the benchmark,
// and each anchored tier states its anchor and floor on that benchmark.
func buildBenchmarkSections(dataset *benchmark.Dataset, groups benchmark.Groups, state benchmark.URLState, locale string) []TierSection {
	name := benchmarkName(dataset, state.Benchmark)
	anchored := make(map[string]bool, len(groups.Anchors))
	for _, anchor := range groups.Anchors {
		if anchor != nil {
			anchored[anchor.Model.ID] = true
		}
	}
	var sections []TierSection
	for _, tier := range benchmark.RatedBenchmarkTiers() {
		if state.Tier != "" && state.Tier != tier {
			continue
		}
		section := TierSection{
			Tier:  tier,
			Label: Copy(locale, tierKeys()[tier][0]),
			Use:   Copy(locale, tierKeys()[tier][1]),
		}
		if tier == benchmark.TierFast {
			section.Floor = Copy(locale, keyAiBenchTierBenchmarkFastFloor, "benchmark", name)
		} else if anchor := groups.Anchors[tier]; anchor != nil {
			section.Floor = Copy(locale, keyAiBenchTierBenchmarkFloor,
				"benchmark", name, "score", FormatPercent(anchor.Score, locale), "anchor", anchor.Model.Name)
		}
		for _, row := range groups.Groups[tier] {
			section.Rows = append(section.Rows, TierRow{
				ID:        row.Model.ID,
				Name:      row.Model.Name,
				Vendor:    row.Model.Vendor,
				Limited:   row.Model.Access == benchmark.AccessLimited,
				Anchor:    anchored[row.Model.ID],
				BarWidth:  strconv.FormatFloat(row.Score, 'f', -1, 64) + "%",
				ScoreText: FormatPercent(row.Score, locale),
				PriceText: priceText(&row.Model, locale),
			})
		}
		sections = append(sections, section)
	}
	return sections
}

// buildBenchmarkUnranked is the closed list of models with no scored figure on
// the benchmark, sorted by name.
func buildBenchmarkUnranked(dataset *benchmark.Dataset, models []benchmark.Model, benchmarkID, locale string) ListView {
	name := benchmarkName(dataset, benchmarkID)
	scored := make([]benchmark.ScoredModel, 0, len(models))
	for _, model := range models {
		scored = append(scored, benchmark.ScoredModel{Model: model, Tier: benchmark.TierUnranked, Agreeing: 0, Considered: 0})
	}
	return buildDisclosure(dataset, scored, locale,
		Copy(locale, keyAiBenchUnrankedHeading, "benchmark", name, "count", strconv.Itoa(len(models))),
		Copy(locale, keyAiBenchUnrankedIntro, "benchmark", name))
}

// activeRank orders a table row by its tier on the active view; unranked is
// below every rated tier.
func activeRank(tier string) int {
	if tier == benchmark.TierUnranked {
		return -1
	}
	return benchmark.ConsensusRank(tier)
}

// tableEntry is one model of the benchmark table with its tier on the chosen benchmark.
type tableEntry struct {
	scored benchmark.ScoredModel
	tier   string
}

// tableBefore orders the benchmark table's rows: highest tier first, then more agreeing and more considered
// counts, then ascending model id.
func tableBefore(left, right tableEntry) bool {
	if ra, rb := activeRank(left.tier), activeRank(right.tier); ra != rb {
		return ra > rb
	}
	if left.scored.Agreeing != right.scored.Agreeing {
		return left.scored.Agreeing > right.scored.Agreeing
	}
	if left.scored.Considered != right.scored.Considered {
		return left.scored.Considered > right.scored.Considered
	}
	return left.scored.Model.ID < right.scored.Model.ID
}

// buildBenchmarkTable lists every shown model with its tier on the chosen
// benchmark, in the order tableBefore sets.
func buildBenchmarkTable(dataset *benchmark.Dataset, shown []benchmark.Model, benchmarkID, locale string) []ModelRowView {
	scored := benchmark.ScoreModels(shown, dataset)
	entries := make([]tableEntry, 0, len(scored))
	for index := range scored {
		model := scored[index].Model
		entries = append(entries, tableEntry{scored: scored[index], tier: dataset.BenchmarkTier(&model, benchmarkID)})
	}
	sort.SliceStable(entries, func(i, j int) bool { return tableBefore(entries[i], entries[j]) })
	rows := make([]ModelRowView, 0, len(entries))
	for index := range entries {
		rows = append(rows, modelRow(dataset, &entries[index].scored.Model, entries[index].tier, locale))
	}
	return rows
}
