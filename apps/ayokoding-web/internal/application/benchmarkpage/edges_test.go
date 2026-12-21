package benchmarkpage_test

import (
	"encoding/json"
	"maps"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/application/benchmarkpage"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/out/shareddata"
	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/benchmark"
)

func TestComputeTierGroupsCoversRosterInConsensusOrder(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	groups := benchmark.ComputeTierGroups(dataset.Models, dataset)
	total := 0
	for _, tier := range []string{"ultra", "planning", "execution", "fast", "no-consensus", "insufficient"} {
		group, ok := groups[tier]
		if !ok {
			t.Fatalf("consensus group %q is missing", tier)
		}
		total += len(group)
		for index := range group {
			if group[index].Tier != tier {
				t.Fatalf("group %q holds a %q model", tier, group[index].Tier)
			}
			if index == 0 {
				continue
			}
			previous, current := group[index-1], group[index]
			if previous.Agreeing < current.Agreeing {
				t.Fatalf("group %q is not agreement-descending at %q", tier, current.Model.ID)
			}
		}
	}
	if total != len(dataset.Models) {
		t.Fatalf("consensus groups hold %d models, want %d", total, len(dataset.Models))
	}
}

func TestFrontierModelsAreSortedFrontierOnly(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	frontier := benchmark.FrontierModels(dataset.Models, dataset)
	if len(frontier) == 0 {
		t.Fatal("frontier roster is empty")
	}
	previous := ""
	for _, model := range frontier {
		if !dataset.IsFrontier(&model) {
			t.Fatalf("frontier roster leaks %q", model.ID)
		}
		lowered := lowerName(model.Name)
		if lowered < previous {
			t.Fatalf("frontier roster is not display-name ordered at %q", model.Name)
		}
		previous = lowered
	}
}

func lowerName(name string) string {
	lowered := make([]byte, len(name))
	for index := range len(name) {
		char := name[index]
		if char >= 'A' && char <= 'Z' {
			char += 'a' - 'A'
		}
		lowered[index] = char
	}
	return string(lowered)
}

func TestScoreEdgesReturnUndefined(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	if _, ok := dataset.Spec("no-such-benchmark"); ok {
		t.Fatal("unknown spec must be missing")
	}
	thin := modelByID(t, dataset, "claude-haiku-4-5")
	if dataset.ScoredFigure(thin, "deep-swe") != nil {
		t.Fatal("thin model must have no scored figure")
	}
	if got := dataset.BenchmarkTier(thin, "deep-swe"); got != "unranked" {
		t.Fatalf("thin model tier on deep-swe = %q, want unranked", got)
	}
	if got := dataset.ConsensusOf(thin); got.Tier != "insufficient" || got.Agreeing != 0 {
		t.Fatalf("thin model consensus = %+v, want insufficient with no count", got)
	}
	if _, ok := benchmark.BlendedPrice(nil, 3, 1); ok {
		t.Fatal("missing price must not blend")
	}
	unpriced := modelByID(t, dataset, "muse-wonder-full")
	priced := modelByID(t, dataset, "claude-opus-5")
	if _, ok := benchmark.PriceRatio(unpriced, priced, 3, 1); ok {
		t.Fatal("unpriced candidate must not ratio")
	}
	if _, ok := benchmark.PriceRatio(priced, unpriced, 3, 1); ok {
		t.Fatal("unpriced reference must not ratio")
	}
}

func TestDefaultSubHarnessOmitsOnEncode(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	state, validity := benchmark.DecodeState(mustParseBenchmarkQuery(t, "sub-harness=command-code-pro"), dataset)
	if validity != benchmark.Valid {
		t.Fatal("default sub-harness must decode valid")
	}
	if state.SubHarness != "command-code-pro" {
		t.Fatalf("decoded sub-harness = %q, want the default", state.SubHarness)
	}
	if got := benchmark.EncodeState(state, "command-code-pro"); got != "" {
		t.Fatalf("default sub-harness encodes to %q, want omission", got)
	}
	restored, validity := benchmark.DecodeState(mustParseBenchmarkQuery(t, benchmark.EncodeState(state, "command-code-pro")), dataset)
	if validity != benchmark.Valid || restored.SubHarness != "" {
		t.Fatalf("omitted default restores to unset, got %+v", restored)
	}
}

func TestDatasetValidationRejectsEachDefect(t *testing.T) {
	t.Parallel()
	raw, err := shareddata.Benchmark()
	if err != nil {
		t.Fatalf("shared benchmark data: %v", err)
	}
	var file map[string]json.RawMessage
	if err := json.Unmarshal(raw, &file); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	for name, input := range benchmarkDefects(t, file) {
		if _, err := benchmark.LoadDataset(input); err == nil {
			t.Fatalf("%s must be rejected", name)
		}
	}
}

// benchmarkDefects are copies of the shared benchmark file, each with one defect LoadDataset must reject.
func benchmarkDefects(t *testing.T, file map[string]json.RawMessage) map[string][]byte {
	t.Helper()
	mutateDataset := func(mutate func(dataset map[string]json.RawMessage)) []byte {
		return withMutatedSection(t, file, "dataset", mutate)
	}
	mutateBenchmarks := func(mutate func(config map[string]json.RawMessage)) []byte {
		return withMutatedSection(t, file, "benchmarks", mutate)
	}
	return map[string][]byte{
		"missing date": mutateDataset(func(dataset map[string]json.RawMessage) {
			delete(dataset, "lastUpdated")
		}),
		"empty models": mutateDataset(func(dataset map[string]json.RawMessage) {
			dataset["models"] = json.RawMessage(`[]`)
		}),
		"model without id": mutateDataset(func(dataset map[string]json.RawMessage) {
			dataset["models"] = withoutFirstModelID(t, dataset["models"])
		}),
		"empty specs": mutateBenchmarks(func(config map[string]json.RawMessage) {
			config["specs"] = json.RawMessage(`[]`)
		}),
		"empty tiers": mutateBenchmarks(func(config map[string]json.RawMessage) {
			config["tiers"] = json.RawMessage(`[]`)
		}),
		"zero minimum": mutateBenchmarks(func(config map[string]json.RawMessage) {
			config["minScoredBenchmarks"] = json.RawMessage(`0`)
		}),
		"incomplete spec": mutateBenchmarks(func(config map[string]json.RawMessage) {
			config["specs"] = json.RawMessage(`[{"id":"","version":"1","weight":1}]`)
		}),
		"no display names": mutateBenchmarks(func(config map[string]json.RawMessage) {
			delete(config, "harnessDisplayNames")
		}),
	}
}

// withMutatedSection encodes a copy of the file with one top-level section changed by mutate.
func withMutatedSection(t *testing.T, file map[string]json.RawMessage, section string, mutate func(map[string]json.RawMessage)) []byte {
	t.Helper()
	var fields map[string]json.RawMessage
	if err := json.Unmarshal(file[section], &fields); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	mutate(fields)
	inner, err := json.Marshal(fields)
	if err != nil {
		t.Fatalf("Marshal: %v", err)
	}
	out := make(map[string]json.RawMessage, len(file))
	maps.Copy(out, file)
	out[section] = inner
	encoded, err := json.Marshal(out)
	if err != nil {
		t.Fatalf("Marshal: %v", err)
	}
	return encoded
}

// withoutFirstModelID encodes the model list with the first model's id removed.
func withoutFirstModelID(t *testing.T, raw json.RawMessage) json.RawMessage {
	t.Helper()
	var models []map[string]json.RawMessage
	if err := json.Unmarshal(raw, &models); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	delete(models[0], "id")
	encoded, err := json.Marshal(models)
	if err != nil {
		t.Fatalf("Marshal: %v", err)
	}
	return encoded
}

func syntheticDataset(t *testing.T, anchors map[string]string, nearestCount int) *benchmark.Dataset {
	t.Helper()
	file := map[string]any{
		"dataset": map[string]any{
			"lastUpdated": "2026-10-14",
			"models":      syntheticModels(),
		},
		"benchmarks": syntheticBenchmarkConfig(anchors, nearestCount),
		"operators":  []map[string]any{}, "priceSources": []map[string]any{},
	}
	raw, err := json.Marshal(file)
	if err != nil {
		t.Fatalf("Marshal: %v", err)
	}
	dataset, err := benchmark.LoadDataset(raw)
	if err != nil {
		t.Fatalf("LoadDataset: %v", err)
	}
	return dataset
}

// syntheticModels are the synthetic roster: three anchors, the target, and four candidates on harness h1, one of them
// without a price.
func syntheticModels() []map[string]any {
	return []map[string]any{
		syntheticModel("anchor-ultra", "Anthropic", 60, []string{}, syntheticPrice(4)),
		syntheticModel("anchor-planning", "Anthropic", 50, []string{}, syntheticPrice(4)),
		syntheticModel("anchor-execution", "Anthropic", 40, []string{}, syntheticPrice(4)),
		syntheticModel("target", "Anthropic", 70, []string{}, syntheticPrice(4)),
		syntheticModel("mid1", "Other", 45, []string{"h1"}, syntheticPrice(2)),
		syntheticModel("mid2", "Other", 45, []string{"h1"}, syntheticPrice(10)),
		syntheticModel("mid3", "Other", 45, []string{"h1"}, nil),
		syntheticModel("mid0", "Other", 45, []string{"h1"}, syntheticPrice(2)),
	}
}

// syntheticBenchmarkConfig is the synthetic benchmark configuration: three benchmarks sharing the given tier anchors.
func syntheticBenchmarkConfig(anchors map[string]string, nearestCount int) map[string]any {
	return map[string]any{
		"specs": []map[string]any{
			{"id": "deep-swe", "name": "Deep", "version": "1.1", "weight": 1, "operatorOrder": []string{"artificial-analysis"}, "url": "https://example.test"},
			{"id": "terminal-bench", "name": "Terminal", "version": "1.1", "weight": 1, "operatorOrder": []string{"artificial-analysis"}, "url": "https://example.test"},
			{"id": "swe-atlas-qna", "name": "Atlas", "version": "QnA", "weight": 1, "operatorOrder": []string{"artificial-analysis"}, "url": "https://example.test"},
		},
		"minScoredBenchmarks": 2,
		"benchmarkTierAnchors": map[string]map[string]string{
			"deep-swe":       anchors,
			"terminal-bench": anchors,
			"swe-atlas-qna":  anchors,
		},
		"anchoredTiers":       []string{"ultra", "planning", "execution"},
		"tiers":               []string{"ultra", "planning", "execution", "fast", "insufficient"},
		"frontierVendors":     []string{"Anthropic"},
		"harnessInHouseLines": []map[string]any{},
		"substituteHarnesses": []string{"h1"}, "defaultSubstituteHarness": "h1",
		"rosterCatalogHarnesses": []string{"h1"}, "nearestOptionCount": nearestCount,
		"blendInputShare": 3, "blendOutputShare": 1,
		"harnessDisplayNames": map[string]string{"h1": "H1"},
	}
}

// syntheticFigure is one scored figure on a benchmark.
func syntheticFigure(id string, value float64) map[string]any {
	return map[string]any{
		"benchmark": id, "version": "1.1", "value": value,
		"operator": "artificial-analysis", "config": "test", "source": "https://example.test",
	}
}

// syntheticModel is one model scored at index on two benchmarks, with a price unless price is nil.
func syntheticModel(id, vendor string, index float64, harnesses []string, price *map[string]any) map[string]any {
	figures := []map[string]any{syntheticFigure("deep-swe", index), syntheticFigure("terminal-bench", index)}
	out := map[string]any{
		"id": id, "name": "Model " + id, "vendor": vendor, "line": "L",
		"access": "general", "harnesses": harnesses, "figures": figures,
	}
	if price != nil {
		out["price"] = *price
	}
	return out
}

// syntheticPrice is a vendor-listed price with the same input and output rate.
func syntheticPrice(input float64) *map[string]any {
	price := map[string]any{"input": input, "output": input, "source": "https://example.test", "listedBy": "vendor"}
	return &price
}

func TestSubstitutesNearestOrdersByConsensusThenID(t *testing.T) {
	t.Parallel()
	dataset := syntheticDataset(t, map[string]string{"ultra": "anchor-ultra", "planning": "anchor-planning", "execution": "anchor-execution"}, 2)
	var target benchmark.Model
	for _, model := range dataset.Models {
		if model.ID == "target" {
			target = model
		}
	}
	result := benchmark.SubstitutesFor(&target, dataset, "h1")
	if result.Kind != "nearest" {
		t.Fatalf("kind = %q, want nearest", result.Kind)
	}
	if len(result.Models) != 2 {
		t.Fatalf("nearest = %d models, want the cap of 2", len(result.Models))
	}
	if result.Models[0].Model.ID != "mid0" || result.Models[1].Model.ID != "mid1" {
		t.Fatalf("nearest order = %q,%q, want the id tiebreak after equal consensus",
			result.Models[0].Model.ID, result.Models[1].Model.ID)
	}
	uncapped := syntheticDataset(t, map[string]string{"ultra": "anchor-ultra", "planning": "anchor-planning", "execution": "anchor-execution"}, 4)
	full := benchmark.SubstitutesFor(&target, uncapped, "h1")
	want := []string{"mid0", "mid1", "mid2", "mid3"}
	if len(full.Models) != len(want) {
		t.Fatalf("uncapped nearest = %d models, want %d", len(full.Models), len(want))
	}
	for index, id := range want {
		if full.Models[index].Model.ID != id {
			t.Fatalf("nearest[%d] = %q, want %q", index, full.Models[index].Model.ID, id)
		}
	}
}

func TestMissingAnchorKeyFallsThroughTiers(t *testing.T) {
	t.Parallel()
	dataset := syntheticDataset(t, map[string]string{"planning": "anchor-planning", "execution": "anchor-execution"}, 2)
	var target benchmark.Model
	for _, model := range dataset.Models {
		if model.ID == "target" {
			target = model
		}
	}
	if got := dataset.ConsensusOf(&target); got.Tier != "planning" || got.Agreeing != 2 {
		t.Fatalf("consensus with missing ultra anchor key = %+v, want planning 2 of 2", got)
	}
}

func TestMissingAnchorFallsThroughTiers(t *testing.T) {
	t.Parallel()
	dataset := syntheticDataset(t, map[string]string{"ultra": "ghost", "planning": "anchor-planning", "execution": "anchor-execution"}, 2)
	var target benchmark.Model
	for _, model := range dataset.Models {
		if model.ID == "target" {
			target = model
		}
	}
	if got := dataset.ConsensusOf(&target); got.Tier != "planning" || got.Agreeing != 2 {
		t.Fatalf("consensus with missing ultra anchor = %+v, want planning 2 of 2", got)
	}
}

func TestFrontierModelsBreakDisplayTies(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	models := []benchmark.Model{
		{ID: "b2", Name: "beta", Vendor: "Anthropic"},
		{ID: "b1", Name: "Beta", Vendor: "Anthropic"},
		{ID: "a", Name: "alpha", Vendor: "Anthropic"},
		{ID: "s2", Name: "Same", Vendor: "Anthropic"},
		{ID: "s1", Name: "Same", Vendor: "Anthropic"},
		{ID: "zzz", Name: "zzz", Vendor: "Other"},
	}
	frontier := benchmark.FrontierModels(models, dataset)
	want := []string{"a", "b1", "b2", "s1", "s2"}
	if len(frontier) != len(want) {
		t.Fatalf("frontier = %d models, want %d", len(frontier), len(want))
	}
	for index, id := range want {
		if frontier[index].ID != id {
			t.Fatalf("frontier[%d] = %q, want %q", index, frontier[index].ID, id)
		}
	}
}

func TestBenchmarkTierRejectsUnknownBenchmark(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	model := modelByID(t, dataset, "claude-opus-5")
	if got := dataset.BenchmarkTier(model, "no-such-benchmark"); got != "unranked" {
		t.Fatalf("unknown benchmark tier = %q, want unranked", got)
	}
	if got := benchmark.ConsensusRank("no-such-tier"); got != -1 {
		t.Fatalf("unknown consensus rank = %d", got)
	}
	if got := benchmarkpage.FormatIndex(-2.5, "en"); got != "-2.5" {
		t.Fatalf("negative index = %q", got)
	}
}

func TestSubstitutesSweepStaysConsistent(t *testing.T) {
	t.Parallel()
	dataset := loadDataset(t)
	frontier := benchmark.FrontierModels(dataset.Models, dataset)
	if len(frontier) == 0 {
		t.Fatal("frontier roster is empty")
	}
	for _, target := range frontier[:10] {
		for _, harness := range dataset.Config.SubstituteHarnesses {
			result := benchmark.SubstitutesFor(&target, dataset, harness)
			checkSubstituteResult(t, result, dataset.ConsensusOf(&target).Tier, dataset.Config.NearestOptionCount)
		}
	}
}

// requireMatchesAtOrAbove fails unless matches list at least one model and none below the target tier.
func requireMatchesAtOrAbove(t *testing.T, models []benchmark.ScoredModel, targetTier string) {
	t.Helper()
	if len(models) == 0 {
		t.Fatal("matches must list models")
	}
	for _, entry := range models {
		if benchmark.ConsensusRank(entry.Tier) < benchmark.ConsensusRank(targetTier) {
			t.Fatalf("match %+v below target tier %q", entry, targetTier)
		}
	}
}

// checkSubstituteResult checks one substitute answer against its kind: matches list models at or above the target
// tier, nearest lists between one and the nearest-option count, and insufficient lists none.
func checkSubstituteResult(t *testing.T, result benchmark.SubstituteResult, targetTier string, nearestCount int) {
	t.Helper()
	switch result.Kind {
	case "matches":
		requireMatchesAtOrAbove(t, result.Models, targetTier)
	case "nearest":
		if len(result.Models) == 0 || len(result.Models) > nearestCount {
			t.Fatalf("nearest holds %d models", len(result.Models))
		}
	case "insufficient":
		if len(result.Models) != 0 {
			t.Fatal("insufficient must list no models")
		}
	default:
		t.Fatalf("unknown kind %q", result.Kind)
	}
}
