package benchmark

// Pure benchmark calculations ported from the current TypeScript core
// (the earlier TypeScript site's ai-benchmark core): consensus tiers across independently
// run benchmarks, per-benchmark tiers against raw operator anchors, roster
// filtering, API price arithmetic, the substitute finder, and the methodology
// roster sentence. No composite or average score is computed. List order and
// operator priority are the contract: figures stay in extraction order, so the
// first scored figure for a benchmark wins exactly as in the old runtime.

import (
	"slices"
	"sort"
	"strings"
)

// consensusShare is the share of the considered benchmarks that must agree on a tier for it to be the consensus.
const consensusShare = 0.5

// ScoredModel pairs a model with its consensus tier and the counts behind it.
// Agreeing is the benchmarks holding the consensus tier and Considered is the
// benchmarks that tier the model; both are zero-agreeing for an insufficient
// model.
type ScoredModel struct {
	Model      Model
	Tier       string
	Agreeing   int
	Considered int
}

// TierGroups holds the shown models per consensus outcome, each ordered by
// SortConsensus.
type TierGroups map[string][]ScoredModel

// Consensus is one model's consensus outcome.
type Consensus struct {
	Tier       string
	Agreeing   int
	Considered int
}

// ConsensusOrder is every consensus outcome in display order: the rated tiers,
// then the models whose benchmarks do not agree, then the insufficient models.
func ConsensusOrder() []string {
	return []string{TierUltra, TierPlanning, TierExecution, TierFast, TierNoConsensus, TierInsufficient}
}

// consensusRank orders the consensus outcomes; higher is more capable.
func consensusRank() map[string]int {
	return rankDescending(ConsensusOrder())
}

// rankDescending ranks each tier by its place in order: the first gets the highest rank and the last gets 0.
func rankDescending(order []string) map[string]int {
	ranks := make(map[string]int, len(order))
	for index, tier := range order {
		ranks[tier] = len(order) - 1 - index
	}
	return ranks
}

// SubstituteResult is the substitute finder outcome: models of the chosen
// harness in the target's tier or higher (matches), the best-rated models
// when none reaches the tier (nearest), or insufficient when the target
// itself has no consensus tier to compare.
type SubstituteResult struct {
	Kind   string
	Models []ScoredModel
}

// Substitute outcome kinds.
const (
	SubstituteMatches      = "matches"
	SubstituteNearest      = "nearest"
	SubstituteInsufficient = "insufficient"
)

// Spec returns the pinned spec for a benchmark id.
func (d *Dataset) Spec(id string) (BenchSpec, bool) {
	spec, ok := d.specByID[id]
	return spec, ok
}

// IsScoredFigure reports whether a figure runs on the pinned version.
func (d *Dataset) IsScoredFigure(figure Figure) bool {
	spec, ok := d.specByID[figure.Benchmark]
	return ok && figure.Version == spec.Version
}

// ScoredFigure returns the model's scored figure for a benchmark: the
// first figure on the pinned version in extraction order.
func (d *Dataset) ScoredFigure(model *Model, benchmark string) *Figure {
	for index := range model.Figures {
		figure := &model.Figures[index]
		if figure.Benchmark == benchmark && d.IsScoredFigure(*figure) {
			return figure
		}
	}
	return nil
}

// ScoredBenchmarks lists the benchmarks a model has a scored figure for,
// in spec column order.
func (d *Dataset) ScoredBenchmarks(model *Model) []string {
	var out []string
	for _, spec := range d.Config.Specs {
		if d.ScoredFigure(model, spec.ID) != nil {
			out = append(out, spec.ID)
		}
	}
	return out
}

// BenchmarkTier is the tier a model holds on one benchmark: the highest anchored
// tier whose anchor's raw score on that benchmark the model matches or beats.
// Below every anchor it is fast; with no scored figure on that benchmark it is
// unranked. An anchor missing from the roster or unscored there never matches.
func (d *Dataset) BenchmarkTier(model *Model, benchmark string) string {
	figure := d.ScoredFigure(model, benchmark)
	if figure == nil {
		return TierUnranked
	}
	anchors := d.Config.BenchmarkTierAnchors[benchmark]
	for _, tier := range d.Config.AnchoredTiers {
		anchor := d.byID[anchors[tier]]
		if anchor == nil {
			continue
		}
		anchorFigure := d.ScoredFigure(anchor, benchmark)
		if anchorFigure != nil && figure.Value >= anchorFigure.Value {
			return tier
		}
	}
	return TierFast
}

// ConsensusOf is a model's consensus outcome. Its tier is the mode of its
// per-benchmark tiers: the tier it holds on the most benchmarks, ties going to
// the highest tied tier, and shown only when the mode holds at least half of
// the model's tiered benchmarks. A model below half has no consensus tier. A
// model tiered on fewer than MinScoredBenchmarks benchmarks is insufficient.
// Anchors come from the dataset this is called on, so narrowing the shown
// roster never moves a model between tiers.
func (d *Dataset) ConsensusOf(model *Model) Consensus {
	var held []string
	for _, spec := range d.Config.Specs {
		if tier := d.BenchmarkTier(model, spec.ID); tier != TierUnranked {
			held = append(held, tier)
		}
	}
	considered := len(held)
	if considered < d.Config.MinScoredBenchmarks {
		return Consensus{Tier: TierInsufficient, Considered: considered, Agreeing: 0}
	}
	counts := map[string]int{}
	for _, tier := range held {
		counts[tier]++
	}
	best, bestCount := "", -1
	for tier, count := range counts {
		if count > bestCount || (count == bestCount && consensusRank()[tier] > consensusRank()[best]) {
			best, bestCount = tier, count
		}
	}
	if float64(bestCount)/float64(considered) < consensusShare {
		return Consensus{Tier: TierNoConsensus, Agreeing: bestCount, Considered: considered}
	}
	return Consensus{Tier: best, Agreeing: bestCount, Considered: considered}
}

// ScoreModels gives every shown model its consensus outcome against full's
// anchors, so narrowing the shown roster never moves a model between tiers.
func ScoreModels(shown []Model, full *Dataset) []ScoredModel {
	out := make([]ScoredModel, 0, len(shown))
	for index := range shown {
		consensus := full.ConsensusOf(&shown[index])
		out = append(out, ScoredModel{
			Model:      shown[index],
			Tier:       consensus.Tier,
			Agreeing:   consensus.Agreeing,
			Considered: consensus.Considered,
		})
	}
	return out
}

// ConsensusRank ranks a consensus outcome from highest to lowest; unknown
// outcomes rank -1.
func ConsensusRank(tier string) int {
	if rank, ok := consensusRank()[tier]; ok {
		return rank
	}
	return -1
}

// SortConsensus orders models by consensus tier rank, then by how many
// benchmarks agree, then by how many benchmarks rated the model, then by id.
func SortConsensus(models []ScoredModel) {
	sort.SliceStable(models, func(i, j int) bool {
		left, right := models[i], models[j]
		if rankA, rankB := ConsensusRank(left.Tier), ConsensusRank(right.Tier); rankA != rankB {
			return rankA > rankB
		}
		if left.Agreeing != right.Agreeing {
			return left.Agreeing > right.Agreeing
		}
		if left.Considered != right.Considered {
			return left.Considered > right.Considered
		}
		return left.Model.ID < right.Model.ID
	})
}

// ComputeTierGroups groups the shown models by consensus outcome in display
// order, each group ordered by SortConsensus.
func ComputeTierGroups(shown []Model, full *Dataset) TierGroups {
	groups := make(TierGroups, len(ConsensusOrder()))
	for _, tier := range ConsensusOrder() {
		groups[tier] = []ScoredModel{}
	}
	for _, scored := range ScoreModels(shown, full) {
		groups[scored.Tier] = append(groups[scored.Tier], scored)
	}
	for _, tier := range ConsensusOrder() {
		SortConsensus(groups[tier])
	}
	return groups
}

// BlendedPrice is the USD price per 1M tokens for the configured
// input:output mix.
func BlendedPrice(price *APIPrice, inputShare, outputShare float64) (float64, bool) {
	if price == nil {
		return 0, false
	}
	return (inputShare*price.Input + outputShare*price.Output) / (inputShare + outputShare), true
}

// PriceRatio expresses the candidate's blended price as a multiple of the
// reference's; undefined when either price is unpublished or free.
func PriceRatio(candidate, reference *Model, inputShare, outputShare float64) (float64, bool) {
	candidatePrice, okCandidate := BlendedPrice(candidate.Price, inputShare, outputShare)
	referencePrice, okReference := BlendedPrice(reference.Price, inputShare, outputShare)
	if !okCandidate || !okReference || referencePrice == 0 {
		return 0, false
	}
	return candidatePrice / referencePrice, true
}

// IsKnownHarness reports whether a harness id is on the roster filters.
func (d *Dataset) IsKnownHarness(value string) bool {
	return d.harnessSet[value]
}

// IsKnownTier reports whether a tier value is a known tier.
func (d *Dataset) IsKnownTier(value string) bool {
	return d.tierSet[value]
}

// Harnesses lists known harness ids in stable order for filter selects.
func (d *Dataset) Harnesses() []string {
	out := make([]string, 0, len(d.harnessSet))
	for id := range d.harnessSet {
		out = append(out, id)
	}
	sort.Strings(out)
	return out
}

// Tiers lists known tiers in config order for filter selects.
func (d *Dataset) Tiers() []string {
	return append([]string(nil), d.Config.Tiers...)
}

// SubstituteHarnesses lists finder harnesses in config order for filter selects.
func (d *Dataset) SubstituteHarnesses() []string {
	return append([]string(nil), d.Config.SubstituteHarnesses...)
}

// FrontierModelsInDisplayOrder lists frontier substitute targets for filter selects.
func (d *Dataset) FrontierModelsInDisplayOrder() []Model {
	return FrontierModels(d.Models, d)
}

// HarnessLabel resolves the proper-noun display name for a harness id,
// falling back to the id itself.
func (d *Dataset) HarnessLabel(id string) string {
	if label, ok := d.DisplayNames[id]; ok && label != "" {
		return label
	}
	return id
}

// HarnessOptions lists known harnesses with display labels for filter selects.
func (d *Dataset) HarnessOptions() []Option {
	harnesses := d.Harnesses()
	options := make([]Option, 0, len(harnesses))
	for _, id := range harnesses {
		options = append(options, Option{Value: id, Label: d.HarnessLabel(id)})
	}
	return options
}

// TierOptions lists known tiers in config order for filter selects.
func (d *Dataset) TierOptions() []Option {
	tiers := d.Tiers()
	options := make([]Option, 0, len(tiers))
	for _, tier := range tiers {
		options = append(options, Option{Value: tier, Label: tier})
	}
	return options
}

// SubstituteTargetOptions lists frontier substitute targets in display order
// for filter selects, labeled by model name.
func (d *Dataset) SubstituteTargetOptions() []Option {
	targets := d.FrontierModelsInDisplayOrder()
	options := make([]Option, 0, len(targets))
	for _, model := range targets {
		options = append(options, Option{Value: model.ID, Label: model.Name})
	}
	return options
}

// SubstituteHarnessOptions lists finder harnesses in config order for filter
// selects, labeled by display name.
func (d *Dataset) SubstituteHarnessOptions() []Option {
	harnesses := d.SubstituteHarnesses()
	options := make([]Option, 0, len(harnesses))
	for _, id := range harnesses {
		options = append(options, Option{Value: id, Label: d.HarnessLabel(id)})
	}
	return options
}

// IsSubstituteHarness reports whether a harness is offered by the finder.
func (d *Dataset) IsSubstituteHarness(value string) bool {
	return d.substituteSet[value]
}

// IsFrontier reports whether a model comes from a frontier vendor.
func (d *Dataset) IsFrontier(model *Model) bool {
	return d.frontierSet[model.Vendor]
}

// FrontierModels lists frontier models sorted by display name. The old
// runtime sorts with an English locale collation; names here are matched
// case-insensitively with a byte-order tiebreak, which orders the current
// ASCII roster identically.
func FrontierModels(models []Model, dataset *Dataset) []Model {
	var frontier []Model
	for _, model := range models {
		if dataset.IsFrontier(&model) {
			frontier = append(frontier, model)
		}
	}
	sort.SliceStable(frontier, func(left, right int) bool {
		lowerI, lowerJ := strings.ToLower(frontier[left].Name), strings.ToLower(frontier[right].Name)
		if lowerI != lowerJ {
			return lowerI < lowerJ
		}
		if frontier[left].Name != frontier[right].Name {
			return frontier[left].Name < frontier[right].Name
		}
		return frontier[left].ID < frontier[right].ID
	})
	return frontier
}

// FilterModels keeps models satisfying both filter axes. Tiers are judged
// against full's anchors so narrowing the shown roster never moves a tier.
func FilterModels(models []Model, state URLState, full *Dataset) []Model {
	var out []Model
	for index := range models {
		model := &models[index]
		if state.Harness != "" {
			matched := slices.Contains(model.Harnesses, state.Harness)
			if !matched {
				continue
			}
		}
		if state.Tier != "" && tierForFilter(full, model, state) != state.Tier {
			continue
		}
		out = append(out, *model)
	}
	return out
}

// SubstitutesFor finds stand-ins for a frontier target in one harness: models
// in the target's consensus tier or higher, else the best-rated nearest options
// capped at the configured count. A target with no consensus tier cannot be
// compared, like one with insufficient data.
func SubstitutesFor(target *Model, full *Dataset, harness string) SubstituteResult {
	scored := ScoreModels(full.Models, full)
	targetTier := tierOf(scored, target.ID)
	if targetTier == "" || unrated(targetTier) {
		return SubstituteResult{Kind: SubstituteInsufficient}
	}
	rated := ratedOn(scored, target.ID, harness)
	var matches []ScoredModel
	for _, entry := range rated {
		if ConsensusRank(entry.Tier) >= ConsensusRank(targetTier) {
			matches = append(matches, entry)
		}
	}
	if len(matches) > 0 {
		SortConsensus(matches)
		return SubstituteResult{Kind: SubstituteMatches, Models: matches}
	}
	SortConsensus(rated)
	if len(rated) > full.Config.NearestOptionCount {
		rated = rated[:full.Config.NearestOptionCount]
	}
	return SubstituteResult{Kind: SubstituteNearest, Models: rated}
}

// tierOf is the tier of the scored model with the given id, and empty when none has it.
func tierOf(scored []ScoredModel, modelID string) string {
	for _, entry := range scored {
		if entry.Model.ID == modelID {
			return entry.Tier
		}
	}
	return ""
}

// unrated reports whether a tier carries no rating: the benchmarks disagree, or too few scored the model.
func unrated(tier string) bool {
	return tier == TierInsufficient || tier == TierNoConsensus
}

// ratedOn lists the rated models other than the target that run on the harness, in scored order.
func ratedOn(scored []ScoredModel, targetID, harness string) []ScoredModel {
	var rated []ScoredModel
	for _, entry := range scored {
		if entry.Model.ID == targetID || unrated(entry.Tier) {
			continue
		}
		if slices.Contains(entry.Model.Harnesses, harness) {
			rated = append(rated, entry)
		}
	}
	return rated
}

// RosterScope renders the methodology roster sentence parameters from the
// shared dataset: the frontier vendors, the catalog harness display names
// joined with the locale's conjunction, and the in-house lines.
func RosterScope(dataset *Dataset, locale string) (string, string, string) {
	var frontier, catalogs, inHouse string
	frontier = strings.Join(dataset.Config.FrontierVendors, ", ")
	var catalogsList []string
	for _, harness := range dataset.Config.RosterCatalogHarnesses {
		if name, ok := dataset.DisplayNames[harness]; ok {
			catalogsList = append(catalogsList, name)
		}
	}
	conjunction := "and"
	if locale == "id" {
		conjunction = "dan"
	}
	catalogs = strings.Join(catalogsList, " "+conjunction+" ")
	lines := make([]string, 0, len(dataset.Config.HarnessInHouseLines))
	for _, line := range dataset.Config.HarnessInHouseLines {
		lines = append(lines, line.Vendor+" "+line.Line)
	}
	inHouse = strings.Join(lines, ", ")
	return frontier, catalogs, inHouse
}
