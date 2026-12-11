package benchmarkpage

// Benchmark fragment model for the htmx filter endpoint and its full-page
// fallback. The handler decodes the query, builds this fragment, and renders
// the coordinated "benchmark-fragment" template: the filters, the substitute
// finder, the capability tier map, the insufficient-data list, and the
// all-models table, plus the canonical encoded URL. Unknown scalars recover
// to defaults; nested or unexpected fields mark invalid-filters; an empty
// filter match is the intentional empty state, never a crash.
//
// Tiers come from the consensus rule (score.go): each model sits in the tier it
// holds on the most benchmarks, with its agreeing count shown in text. Models
// whose benchmarks split below half sit in the no-consensus disclosure.

import (
	"net/url"
	"sort"
	"strconv"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

// FragmentRow is one rendered comparison row with display strings.
type FragmentRow struct {
	ID        string
	Name      string
	Vendor    string
	Tier      string
	CountText string
	PriceText string
}

// Fragment is the rendered comparison for one filter state.
type Fragment struct {
	Locale  string
	State   benchmark.URLState
	Encoded string
	Invalid bool
	Empty   bool
	Count   int
	Rows    []FragmentRow
	// HarnessOptions, TierOptions, SubOptions, and SubHarnessOptions list
	// the closed filter vocabularies so the form renders visible options
	// instead of free-text boxes.
	HarnessOptions    []benchmark.Option
	TierOptions       []benchmark.Option
	SubOptions        []benchmark.Option
	SubHarnessOptions []benchmark.Option
	// T is the page copy of the locale, keyed by the earlier TypeScript site's keys.
	T map[string]string
	// ResultCount is the count line, and SpecHeads the benchmark column headers.
	ResultCount string
	SpecHeads   []string
	// BasisOptions is the score basis select; TierHeading titles the tier map.
	BasisOptions []benchmark.Option
	TierHeading  string
	// Unranked lists the models with no scored figure on the chosen score basis.
	Unranked ListView
	Finder   FinderView
	// Tiers, NoConsensus, Insufficient, and Table are the old page's sections in order.
	Tiers        []TierSection
	NoConsensus  ListView
	Insufficient ListView
	Table        []ModelRowView
}

// TierSection is one rated tier of the tier map with its rows.
type TierSection struct {
	Tier  string
	Label string
	Use   string
	Rule  string
	// Floor is the per-benchmark anchor line of a score basis view.
	Floor string
	Rows  []TierRow
}

// TierRow is one model in a tier section: its score bar and its price line.
type TierRow struct {
	ID        string
	Name      string
	Vendor    string
	Limited   bool
	Anchor    bool
	BarWidth  string
	ScoreText string
	PriceText string
}

// ListItem is one model in the insufficient-data disclosure.
type ListItem struct {
	ID      string
	Name    string
	Vendor  string
	Limited bool
	Scores  string
}

// ListView is a closed disclosure of models outside the rated tiers, the
// no-consensus or insufficient-data list: a heading, an intro, and its models.
type ListView struct {
	Heading string
	Intro   string
	Items   []ListItem
}

// ScoreCell is one benchmark column of the table: the figure, its link, and
// the operator that ran it. Dash marks a benchmark with no scored figure.
type ScoreCell struct {
	Dash      bool
	Text      string
	Href      string
	Label     string
	Operator  string
	Benchmark string
}

// ModelRowView is one table row: the model, its tier, its scores, and prices.
type ModelRowView struct {
	ID        string
	Name      string
	Vendor    string
	Limited   bool
	Notes     []string
	TierLabel string
	Tier      string
	Scores    []ScoreCell
	Input     string
	Output    string
	Blended   string
	Cost      string
	Harnesses string
}

// FinderRow is one substitute candidate: its tier, consensus count, price, and
// how its price compares with the frontier target's.
type FinderRow struct {
	Name      string
	Vendor    string
	Tier      string
	CountText string
	PriceText string
	Compare   string
}

// FinderView is the substitute finder: its heading, the target sentence, and
// the candidate list. Kind is the substitute outcome (matches, nearest, or
// insufficient); it is empty when no target is chosen.
type FinderView struct {
	Heading     string
	Intro       string
	Kind        string
	TargetText  string
	ListText    string
	NoneCheaper string
	Rows        []FinderRow
}

// tierKeys maps each rated tier to its label and use copy keys.
func tierKeys() map[string][2]string {
	return map[string][2]string{
		benchmark.TierUltra:     {keyAiBenchTierUltra, keyAiBenchTierUltraUse},
		benchmark.TierPlanning:  {keyAiBenchTierPlanning, keyAiBenchTierPlanningUse},
		benchmark.TierExecution: {keyAiBenchTierExecution, keyAiBenchTierExecutionUse},
		benchmark.TierFast:      {keyAiBenchTierFast, keyAiBenchTierFastUse},
	}
}

// ratedTiers is the tier-map order, highest first.
func ratedTiers() []string {
	return []string{benchmark.TierUltra, benchmark.TierPlanning, benchmark.TierExecution, benchmark.TierFast}
}

// samePriceBand is the band around a price ratio of 1 that reads as about the same price.
const samePriceBand = 0.05

// tierLabel is the copy label of a tier, including the insufficient bucket.
func tierLabel(locale, tier string) string {
	if tier == benchmark.TierUnranked {
		return Copy(locale, keyAiBenchTierUnranked)
	}
	if tier == benchmark.TierInsufficient {
		return Copy(locale, keyAiBenchTierInsufficient)
	}
	if tier == benchmark.TierNoConsensus {
		return Copy(locale, keyAiBenchTierNoConsensus)
	}
	return Copy(locale, tierKeys()[tier][0])
}

// BuildFragment scores the filtered roster and renders every section of the
// page for one filter state. The locale selects copy and formatting.
func BuildFragment(dataset *benchmark.Dataset, state benchmark.URLState, locale string) Fragment {
	encoded := benchmark.EncodeState(state, dataset.Config.DefaultSubstituteHarness)
	shown := benchmark.FilterModels(dataset.Models, state, dataset)
	groups := benchmark.ComputeTierGroups(shown, dataset)
	fragment := Fragment{
		Locale:            locale,
		State:             state,
		Encoded:           encoded,
		HarnessOptions:    dataset.HarnessOptions(),
		TierOptions:       dataset.TierOptions(),
		SubOptions:        dataset.SubstituteTargetOptions(),
		SubHarnessOptions: dataset.SubstituteHarnessOptions(),
		BasisOptions:      basisOptions(dataset, locale),
		T:                 copyFor(locale),
	}
	for _, tier := range benchmark.ConsensusOrder() {
		for _, scored := range groups[tier] {
			fragment.Rows = append(fragment.Rows, FragmentRow{
				ID:        scored.Model.ID,
				Name:      scored.Model.Name,
				Vendor:    scored.Model.Vendor,
				Tier:      scored.Tier,
				CountText: consensusCountText(scored, locale),
				PriceText: formatFragmentPrice(&scored.Model, dataset, locale),
			})
		}
	}
	fragment.Count = len(fragment.Rows)
	fragment.Empty = len(fragment.Rows) == 0
	fragment.ResultCount = Copy(locale, keyAiBenchFilterResultCount, "count", strconv.Itoa(fragment.Count), "total", strconv.Itoa(len(dataset.Models)))
	for _, spec := range dataset.Config.Specs {
		fragment.SpecHeads = append(fragment.SpecHeads, spec.Name+" "+spec.Version)
	}
	if fragment.Empty {
		return fragment
	}
	if state.Benchmark != "" {
		return scoreBasisSections(dataset, shown, state, locale, fragment)
	}
	fragment.TierHeading = Copy(locale, keyAiBenchTierMapHeading)
	fragment.Tiers = buildTierSections(dataset, groups, state, locale)
	fragment.NoConsensus = buildDisclosure(dataset, groups[benchmark.TierNoConsensus], locale,
		Copy(locale, keyAiBenchNoConsensusHeading, "count", strconv.Itoa(len(groups[benchmark.TierNoConsensus]))),
		Copy(locale, keyAiBenchNoConsensusIntro))
	fragment.Insufficient = buildDisclosure(dataset, groups[benchmark.TierInsufficient], locale,
		Copy(locale, keyAiBenchInsufficientHeading, "count", strconv.Itoa(len(groups[benchmark.TierInsufficient]))),
		Copy(locale, keyAiBenchInsufficientIntro, "min", strconv.Itoa(dataset.Config.MinScoredBenchmarks)))
	fragment.Table = buildTable(dataset, groups, locale)
	fragment.Finder = buildFinder(dataset, state, locale)
	return fragment
}

// copyFor returns every page copy key of a locale, filled with no arguments.
func copyFor(locale string) map[string]string {
	keys := copyKeys()
	out := make(map[string]string, len(keys))
	for _, key := range keys {
		out[key] = Copy(locale, key)
	}
	return out
}

// buildTierSections draws the rated tiers, highest first, honouring the tier
// filter. Each model's bar is its agreeing share of the benchmarks, and its
// text is the agreeing count, as the old page shows.
func buildTierSections(dataset *benchmark.Dataset, groups benchmark.TierGroups, state benchmark.URLState, locale string) []TierSection {
	var sections []TierSection
	for _, tier := range ratedTiers() {
		if state.Tier != "" && state.Tier != tier {
			continue
		}
		label := Copy(locale, tierKeys()[tier][0])
		section := TierSection{
			Tier:  tier,
			Label: label,
			Use:   Copy(locale, tierKeys()[tier][1]),
			Rule:  Copy(locale, keyAiBenchTierConsensusRule, "tier", label),
		}
		for _, scored := range groups[tier] {
			section.Rows = append(section.Rows, TierRow{
				ID:        scored.Model.ID,
				Name:      scored.Model.Name,
				Vendor:    scored.Model.Vendor,
				Limited:   scored.Model.Access == benchmark.AccessLimited,
				BarWidth:  barWidth(scored.Agreeing, len(dataset.Config.Specs)),
				ScoreText: consensusCountText(scored, locale),
				PriceText: priceText(&scored.Model, locale),
			})
		}
		sections = append(sections, section)
	}
	return sections
}

// barWidth is the agreeing benchmarks as a percentage of all benchmarks.
func barWidth(agreeing, total int) string {
	if total <= 0 || agreeing <= 0 {
		return "0%"
	}
	return strconv.FormatFloat(float64(agreeing)/float64(total)*100, 'f', 1, 64) + "%"
}

// consensusCountText is a model's consensus count in text, "N of M benchmarks",
// or the unrated placeholder for a model with no consensus tier.
func consensusCountText(scored benchmark.ScoredModel, locale string) string {
	if scored.Tier == benchmark.TierInsufficient || scored.Tier == benchmark.TierNoConsensus {
		return NoRating
	}
	return Copy(locale, keyAiBenchTierConsensusCount,
		"agreeing", strconv.Itoa(scored.Agreeing), "considered", strconv.Itoa(scored.Considered))
}

// buildDisclosure lists the models of one closed disclosure, sorted by name.
func buildDisclosure(dataset *benchmark.Dataset, models []benchmark.ScoredModel, locale, heading, intro string) ListView {
	view := ListView{Heading: heading, Intro: intro}
	sorted := append([]benchmark.ScoredModel(nil), models...)
	sort.SliceStable(sorted, func(i, j int) bool { return sorted[i].Model.Name < sorted[j].Model.Name })
	for _, scored := range sorted {
		view.Items = append(view.Items, ListItem{
			ID:      scored.Model.ID,
			Name:    scored.Model.Name,
			Vendor:  scored.Model.Vendor,
			Limited: scored.Model.Access == benchmark.AccessLimited,
			Scores:  scoreSummary(dataset, &scored.Model, locale),
		})
	}
	return view
}

// scoreSummary is the figures a model has, in text: "Name version value (operator)".
func scoreSummary(dataset *benchmark.Dataset, model *benchmark.Model, locale string) string {
	var parts []string
	for _, spec := range dataset.Config.Specs {
		figure := dataset.ScoredFigure(model, spec.ID)
		if figure == nil {
			continue
		}
		parts = append(parts, spec.Name+" "+spec.Version+" "+FormatPercent(figure.Value, locale)+
			" ("+dataset.OperatorShortName(figure.Operator)+")")
	}
	if len(parts) == 0 {
		return Copy(locale, keyAiBenchInsufficientNone)
	}
	return strings.Join(parts, " · ")
}

// buildTable lists every shown model, highest consensus tier first, each with
// its benchmark cells and prices.
func buildTable(dataset *benchmark.Dataset, groups benchmark.TierGroups, locale string) []ModelRowView {
	var rows []ModelRowView
	for _, tier := range benchmark.ConsensusOrder() {
		for _, scored := range groups[tier] {
			rows = append(rows, modelRow(dataset, &scored.Model, scored.Tier, locale))
		}
	}
	return rows
}

// modelRow renders one table row for a model at its tier.
func modelRow(dataset *benchmark.Dataset, model *benchmark.Model, tier, locale string) ModelRowView {
	row := ModelRowView{
		ID:        model.ID,
		Name:      model.Name,
		Vendor:    model.Vendor,
		Limited:   model.Access == benchmark.AccessLimited,
		TierLabel: tierLabel(locale, tier),
		Tier:      tier,
		Harnesses: harnessNames(dataset, model),
	}
	if rate := listedRate(model.Price, locale); rate != "" {
		row.Notes = append(row.Notes, rate)
	}
	for _, note := range []string{model.Note, notePrice(model)} {
		if note != "" {
			row.Notes = append(row.Notes, NoteText(note, locale))
		}
	}
	for _, spec := range dataset.Config.Specs {
		row.Scores = append(row.Scores, scoreCell(dataset, model, spec, locale))
	}
	row.Input, row.Output, row.Blended = priceColumns(model, dataset, locale)
	row.Cost = NoRating
	if model.CostPerTask != nil {
		row.Cost = FormatUSD(model.CostPerTask.USD, locale)
	}
	return row
}

// scoreCell renders one benchmark column: the figure with its operator, or a
// dash when the model has no scored figure on that benchmark.
func scoreCell(dataset *benchmark.Dataset, model *benchmark.Model, spec benchmark.BenchSpec, locale string) ScoreCell {
	figure := dataset.ScoredFigure(model, spec.ID)
	if figure == nil {
		return ScoreCell{Dash: true, Benchmark: spec.ID}
	}
	return ScoreCell{
		Text:      FormatPercent(figure.Value, locale),
		Href:      figure.Source,
		Label:     Copy(locale, keyAiBenchScoreRunBy, "operator", dataset.OperatorName(figure.Operator), "config", figure.Config),
		Operator:  dataset.OperatorShortName(figure.Operator),
		Benchmark: spec.ID,
	}
}

// priceColumns renders input, output, and blended price, each a dash when
// the model publishes no price.
func priceColumns(model *benchmark.Model, dataset *benchmark.Dataset, locale string) (string, string, string) {
	if model.Price == nil {
		return NoRating, NoRating, NoRating
	}
	blended, ok := benchmark.BlendedPrice(model.Price, dataset.Config.BlendInputShare, dataset.Config.BlendOutputShare)
	blendedText := NoRating
	if ok {
		blendedText = FormatUSD(blended, locale)
	}
	return FormatUSD(model.Price.Input, locale), FormatUSD(model.Price.Output, locale), blendedText
}

// harnessNames lists a model's harnesses by display name, or a dash.
func harnessNames(dataset *benchmark.Dataset, model *benchmark.Model) string {
	if len(model.Harnesses) == 0 {
		return NoRating
	}
	names := make([]string, 0, len(model.Harnesses))
	for _, id := range model.Harnesses {
		names = append(names, dataset.HarnessLabel(id))
	}
	return strings.Join(names, ", ")
}

// listedRate is the label for a price a harness lists in place of the vendor's
// own, or empty for a vendor rate.
func listedRate(price *benchmark.APIPrice, locale string) string {
	if price == nil {
		return ""
	}
	switch price.ListedBy {
	case "opencode":
		return Copy(locale, keyAiBenchOpencodeRate)
	case "commandcode":
		return Copy(locale, keyAiBenchCommandCodeRate)
	}
	return ""
}

// notePrice is the price note of a model, or empty.
func notePrice(model *benchmark.Model) string {
	if model.Price == nil {
		return ""
	}
	return model.Price.Note
}

// buildFinder renders the substitute finder for the chosen frontier target and
// harness. Without a target it shows the heading and intro only.
func buildFinder(dataset *benchmark.Dataset, state benchmark.URLState, locale string) FinderView {
	harness := state.SubHarness
	if harness == "" {
		harness = dataset.Config.DefaultSubstituteHarness
	}
	view := FinderView{
		Heading: Copy(locale, keyAiBenchFinderHeading, "harness", dataset.HarnessLabel(harness)),
		Intro:   Copy(locale, keyAiBenchFinderIntro, "harness", dataset.HarnessLabel(harness)),
	}
	target := findModel(dataset, state.Sub)
	if target == nil {
		return view
	}
	result := benchmark.SubstitutesFor(target, dataset, harness)
	view.Kind = result.Kind
	view.TargetText = targetSentence(dataset, target, locale)
	switch result.Kind {
	case benchmark.SubstituteMatches:
		view.ListText = Copy(locale, keyAiBenchFinderMatches, "harness", dataset.HarnessLabel(harness))
	case benchmark.SubstituteNearest:
		view.ListText = Copy(locale, keyAiBenchFinderNearest, "harness", dataset.HarnessLabel(harness),
			"tier", tierLabel(locale, dataset.ConsensusOf(target).Tier))
	case benchmark.SubstituteInsufficient:
		view.TargetText = Copy(locale, keyAiBenchFinderInsufficient, "model", target.Name)
		return view
	}
	rows, anyCheaper := finderRows(dataset, result.Models, target, locale)
	view.Rows = append(view.Rows, rows...)
	if len(result.Models) > 0 && !anyCheaper && target.Price != nil {
		view.NoneCheaper = Copy(locale, keyAiBenchFinderNoneCheaper, "model", target.Name)
	}
	return view
}

// finderRows lists each substitute with its price compared to the target's, and reports whether any is cheaper.
func finderRows(dataset *benchmark.Dataset, models []benchmark.ScoredModel, target *benchmark.Model, locale string) ([]FinderRow, bool) {
	rows := make([]FinderRow, 0, len(models))
	anyCheaper := false
	for _, entry := range models {
		compare, cheaper := priceCompare(dataset, &entry.Model, target, locale)
		if cheaper {
			anyCheaper = true
		}
		rows = append(rows, FinderRow{
			Name:      entry.Model.Name,
			Vendor:    entry.Model.Vendor,
			Tier:      tierLabel(locale, entry.Tier),
			CountText: consensusCountText(entry, locale),
			PriceText: priceText(&entry.Model, locale),
			Compare:   compare,
		})
	}
	return rows, anyCheaper
}

// findModel is the roster model with the id, or nil for an unknown or empty id.
func findModel(dataset *benchmark.Dataset, id string) *benchmark.Model {
	if id == "" {
		return nil
	}
	for index := range dataset.Models {
		if dataset.Models[index].ID == id {
			return &dataset.Models[index]
		}
	}
	return nil
}

// targetSentence names the frontier target with its consensus tier, its
// agreeing count, and its price.
func targetSentence(dataset *benchmark.Dataset, target *benchmark.Model, locale string) string {
	consensus := dataset.ConsensusOf(target)
	tier := tierLabel(locale, consensus.Tier)
	count := strconv.Itoa(consensus.Agreeing)
	considered := strconv.Itoa(consensus.Considered)
	blended, ok := benchmark.BlendedPrice(target.Price, dataset.Config.BlendInputShare, dataset.Config.BlendOutputShare)
	if !ok {
		return Copy(locale, keyAiBenchFinderTargetNoPrice, "model", target.Name, "tier", tier,
			"agreeing", count, "considered", considered)
	}
	return Copy(locale, keyAiBenchFinderTarget, "model", target.Name, "tier", tier,
		"agreeing", count, "considered", considered, "price", FormatUSD(blended, locale))
}

// priceCompare is how a candidate's blended price compares with the target's:
// cheaper, pricier, about the same, or not comparable.
func priceCompare(dataset *benchmark.Dataset, candidate, target *benchmark.Model, locale string) (string, bool) {
	ratio, ok := benchmark.PriceRatio(candidate, target, dataset.Config.BlendInputShare, dataset.Config.BlendOutputShare)
	if !ok || ratio == 0 {
		return Copy(locale, keyAiBenchPriceUnknown), false
	}
	if ratio >= 1-samePriceBand && ratio <= 1+samePriceBand {
		return Copy(locale, keyAiBenchPriceSame), false
	}
	if ratio < 1 {
		return Copy(locale, keyAiBenchPriceCheaper, "ratio", FormatRatio(1/ratio, locale)), true
	}
	return Copy(locale, keyAiBenchPricePricier, "ratio", FormatRatio(ratio, locale)), false
}

// priceText is "$in / $out per 1M tokens", with a listed-rate label, or the
// no-price copy when the model has no API price.
func priceText(model *benchmark.Model, locale string) string {
	if model.Price == nil {
		return Copy(locale, keyAiBenchNoPrice)
	}
	text := Copy(locale, keyAiBenchPriceInOut, "input", FormatUSD(model.Price.Input, locale),
		"output", FormatUSD(model.Price.Output, locale))
	if rate := listedRate(model.Price, locale); rate != "" {
		text += " (" + rate + ")"
	}
	return text
}

// formatFragmentPrice renders the blended API price or the unrated
// placeholder when the model publishes no price.
func formatFragmentPrice(model *benchmark.Model, dataset *benchmark.Dataset, locale string) string {
	blended, ok := benchmark.BlendedPrice(model.Price, dataset.Config.BlendInputShare, dataset.Config.BlendOutputShare)
	if !ok {
		return NoRating
	}
	return FormatUSD(blended, locale)
}

// DecodeFragment decodes one fragment query into its rendered fragment:
// invalid nested or unexpected fields yield the invalid-filters fragment,
// never a crash.
func DecodeFragment(query url.Values, dataset *benchmark.Dataset, locale string) Fragment {
	state, validity := benchmark.DecodeState(query, dataset)
	if validity != benchmark.Valid {
		return Fragment{Locale: locale, Invalid: true, T: copyFor(locale)}
	}
	return BuildFragment(dataset, state, locale)
}
