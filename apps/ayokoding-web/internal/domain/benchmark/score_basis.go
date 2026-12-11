package benchmark

// The score basis is the per-benchmark view of the roster: a named benchmark
// ranks the models by their raw score on it, and each model sits in the
// anchored tier it meets on that benchmark. The earlier TypeScript site's tiers.ts and
// filter.ts define the rule; anchors always come from the full roster, so
// narrowing the shown roster never moves a model.

import "sort"

// RatedBenchmarkTiers are the per-benchmark rated tiers in display order.
var RatedBenchmarkTiers = []string{TierUltra, TierPlanning, TierExecution, TierFast}

// BenchmarkRow is one model on the chosen benchmark: its raw score and its
// per-benchmark tier.
type BenchmarkRow struct {
	Model Model
	Score float64
	Tier  string
}

// BenchmarkGroups is the per-benchmark view of the shown roster: the rated
// tiers ordered by raw score, the models with no scored figure on the
// benchmark, and each anchored tier's anchor (nil when the anchor is missing
// or unscored there).
type BenchmarkGroups struct {
	Groups   map[string][]BenchmarkRow
	Unranked []Model
	Anchors  map[string]*BenchmarkRow
}

// IsKnownBenchmark reports whether a value names a benchmark in the spec list.
func (d *Dataset) IsKnownBenchmark(value string) bool {
	_, ok := d.specByID[value]
	return ok
}

// ComputeBenchmarkGroups groups the shown models by their tier on one
// benchmark. Each group is ordered by descending raw score, then ascending id.
func ComputeBenchmarkGroups(shown []Model, benchmark string, full *Dataset) BenchmarkGroups {
	groups := make(map[string][]BenchmarkRow, len(RatedBenchmarkTiers))
	for _, tier := range RatedBenchmarkTiers {
		groups[tier] = []BenchmarkRow{}
	}
	unranked := []Model{}
	for index := range shown {
		model := &shown[index]
		figure := full.ScoredFigure(model, benchmark)
		tier := full.BenchmarkTier(model, benchmark)
		if figure == nil || tier == TierUnranked {
			unranked = append(unranked, *model)
			continue
		}
		groups[tier] = append(groups[tier], BenchmarkRow{Model: *model, Score: figure.Value, Tier: tier})
	}
	for _, tier := range RatedBenchmarkTiers {
		sort.SliceStable(groups[tier], func(a, b int) bool {
			return rowBefore(groups[tier][a], groups[tier][b])
		})
	}
	return BenchmarkGroups{Groups: groups, Unranked: unranked, Anchors: BenchmarkAnchors(full, benchmark)}
}

// rowBefore orders two rows by descending raw score, then ascending id.
func rowBefore(a, b BenchmarkRow) bool {
	if a.Score != b.Score {
		return a.Score > b.Score
	}
	return a.Model.ID < b.Model.ID
}

// BenchmarkAnchors is each anchored tier's anchor on one benchmark, scored.
func BenchmarkAnchors(full *Dataset, benchmark string) map[string]*BenchmarkRow {
	anchors := make(map[string]*BenchmarkRow, len(full.Config.AnchoredTiers))
	ids := full.Config.BenchmarkTierAnchors[benchmark]
	for _, tier := range full.Config.AnchoredTiers {
		anchors[tier] = nil
		anchor := full.byID[ids[tier]]
		if anchor == nil {
			continue
		}
		figure := full.ScoredFigure(anchor, benchmark)
		if figure == nil {
			continue
		}
		anchors[tier] = &BenchmarkRow{Model: *anchor, Score: figure.Value, Tier: tier}
	}
	return anchors
}

// tierForFilter is the tier a model answers to in the active view. With no
// score basis that is the consensus tier. With one, it is the benchmark's tier,
// where an unranked model is the menu's insufficient option.
func tierForFilter(full *Dataset, model *Model, state UrlState) string {
	if state.Benchmark == "" {
		return full.ConsensusOf(model).Tier
	}
	tier := full.BenchmarkTier(model, state.Benchmark)
	if tier == TierUnranked {
		return TierInsufficient
	}
	return tier
}
