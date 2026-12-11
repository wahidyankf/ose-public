---
title: "AI Benchmark — Data-Sourcing Prompt"
description: Copy-paste prompts for a web-research tool that return roster, independent benchmark results, and API prices matching the AI Benchmark dataset schema, ready to drop into libs/ayokoding-data/data/ai-benchmark.json.
category: how-to
---

# AI Benchmark — Data-Sourcing Prompt

## Purpose

The AI Benchmark page is driven by one hand-curated dataset file, `libs/ayokoding-data/data/ai-benchmark.json`.
It is the **single source of truth** for the public `/tools/ai-benchmark` page of the Go app. The reference doc
`docs/reference/ai-model-benchmarks.md` no longer has a generator (its generator lived in the retiring Next.js app),
so this file does not feed it.

This page holds the prompts you paste into a web-research tool (the `web-researcher` agent,
Perplexity, a browsing chat) to refresh that data so the result drops straight into the schema.
Prefer reading leaderboards in a real browser: several boards render their tables client-side, and
a summarizing fetch can drop rows or digits.

| Output of the prompt          | Lands in (`ai-benchmark.json`)                                    |
| ----------------------------- | ----------------------------------------------------------------- |
| Roster (models × harnesses)   | `dataset.models[]` — `harnesses`, `line`, `releaseDate`, `access` |
| Independent benchmark results | `dataset.models[].figures`, `dataset.models[].costPerTask`        |
| Standard API prices           | `dataset.models[].price`                                          |

## Rules every refresh must follow

The schema and invariants behind these rules are checked by the Go tests in `apps/ayokoding-web/tests/integration/benchmark_vectors_test.go` and `apps/ayokoding-web/internal/application/benchmarkpage/edges_test.go`.

- **Roster**: every model from Anthropic, OpenAI, Google, and xAI, every model listed on the two
  catalog harnesses — OpenCode Go and Command Code — whose vendor is identified, and each listed
  harness's own in-house models (Cursor Composer; `benchmarks.harnessInHouseLines` in `libs/ayokoding-data/data/ai-benchmark.json`). Keep up to three generations of each line (the latest and the two before
  it), as long as the vendor's API or one of the harnesses still serves them; a catalog model outside
  that window stays out. Drop any model whose `releaseDate` is older than two years at refresh time,
  even if still served (none affected as of 2026-11-15); models with no stated release date are kept
  while the refresh tries to source the missing date. A serving variant a catalog lists under its own
  id (a Fast, HighSpeed, UltraSpeed, Contributor, or dated snapshot) is its own row, with figures
  only from an operator that ran that variant. Models a catalog lists with no identified vendor
  (stealth models) or that are not selectable chat models (Command Code's Jev decision model and
  `taste-1`) stay out.
  Tier anchors (`benchmarks.benchmarkTierAnchors` in `libs/ayokoding-data/data/ai-benchmark.json`) stay in the roster even when they fall
  out of that window, and are exempt from the two-year rule — if an anchor ages out, its succession
  is a methodology change, not a data edit. Invitation-only or staged-rollout models are kept with
  `access: "limited"` and a `note`.
- **Harness ids**: `claude-code`, `codex-cli`, `command-code`, `command-code-pro`, `cursor`,
  `opencode-go`, `opencode-zen` — native pickers only (Claude Code lists Anthropic models, Codex CLI
  lists OpenAI models). `command-code` is Command Code's whole catalog
  (`https://api.commandcode.ai/provider/v1/models`); `command-code-pro` is the model list on its Pro
  plan page (`https://commandcode.ai/docs/plans/pro`), read from the list itself rather than its prose.
- **Model ids**: the vendor's or OpenCode's own API id (`gpt-5.6-terra`, `glm-5.3`, `claude-opus-5`);
  for a model only Command Code carries, its Command Code id without the provider prefix, lowercased
  (`mistral-large-4`).
- **Benchmarks** (versions pinned in `benchmarks.specs`): DeepSWE **1.1**, Terminal-Bench **4.0**,
  SWE-Atlas **QnA**, FrontierCode-AA **2.0**. A result on any other version is not recorded.
- **Independent results only**: a figure must come from an operator that ran the model itself.
  Vendor launch posts, model cards, and vendor blogs are never recorded — not even for display.
- **Operator order per (model, benchmark)** — the first available wins:
  1. Artificial Analysis Coding Agent Index — the model's best published configuration in its own
     harness (highest index); multi-model combinations (e.g. Devin Fusion) are excluded. Since the
     v2.0 index the board no longer publishes DeepSWE, and v2.1 publishes Terminal-Bench 4.1 and
     re-graded QnA instead of the pinned versions, so the index currently feeds only FrontierCode-AA
     2.0 figures (plus cost per task).
  2. DeepSWE → Datacurve board (best effort level). Terminal-Bench → Artificial Analysis evaluation
     page (top rows named) → official tbench.ai board (moved to 4.1, unusable for 4.0) → Vals AI
     (top rows named). SWE-Atlas QnA → Scale AI board.
     Figures come from the operators' current publications; a historical figure stays only where no
     current pinned-version figure exists for that model.
- **Record per figure**: value (0–100), version, operator, configuration (harness + effort, and any
  provider fallback the operator reports), source URL. One figure per benchmark per model.
- **Cost per task**: only from Artificial Analysis, and only for a model it scored.
- **Prices**: one standard API price per model, USD per 1M tokens, from the vendor's own pricing
  page (`listedBy: "vendor"`). Only where no vendor page is reachable, use the OpenCode-listed rate
  (`listedBy: "opencode"`) for a model an OpenCode harness sells at a paid rate, otherwise the rate
  Command Code lists at `https://commandcode.ai/models` (`listedBy: "commandcode"`). Record the
  price that applies today; dated promotions, peak/off-peak schedules, and long-context surcharges go
  in `note`. No subscriptions.
- **Never invent a number** not present in a cited source; leave a figure or price out instead.
- **Dates**: set `dataset.lastUpdated` and each source's `checkedOn` in `operators` and `priceSources` of `libs/ayokoding-data/data/ai-benchmark.json`.

## Prompt 1 — Roster

```text
You are a coding-model roster researcher. As of today, list:
1. Every model selectable on OpenCode Go (https://opencode.ai/docs/go/) and on Command Code
   (https://api.commandcode.ai/provider/v1/models, prices at https://commandcode.ai/models), with its
   vendor, harness id, and per-1M-token price as listed there. Flag entries with no identified vendor
   and entries that are not selectable chat models. For each of those model lines, also find up to two
   older generations still served by the vendor's API or a harness. Separately, list exactly which
   catalog models the model list on Command Code's Pro plan page (https://commandcode.ai/docs/plans/pro)
   includes.
2. For Anthropic, OpenAI, Google, and xAI: up to three generations of each model line (the latest
   and the two before it) that the vendor's API or a harness still serves,
   with API id, release date, standard API input/output price per 1M tokens, and whether access is
   general or limited (invitation-only or staged rollout). Cite the vendor's models and pricing pages.
3. Each listed harness's own in-house models (Cursor Composer today): up to three generations of
   each line still served, with release date, the harness vendor's own per-1M-token price, and
   where the model can be used. Cite the harness's models and pricing page.
4. For every model above, whether it is selectable in Claude Code, Codex CLI, Cursor, OpenCode
   Zen (https://opencode.ai/docs/zen/), OpenCode Go, and Command Code (and its Pro plan), citing each
   harness's docs.
State the date each page says it was last updated. Do not invent entries; say when a page could not
be fetched.
```

## Prompt 2 — Independent benchmark results

```text
You are an LLM-benchmark researcher. Read these leaderboards in full (expand hidden rows, including
client-rendered tables — use a real browser where a fetch drops rows) and return
every row as JSON with: model, harness/agent, effort setting, score (0-100, two decimals), and any
reported provider fallback or cost per task.
- Artificial Analysis Coding Agent Index: https://artificialanalysis.ai/agents/coding-agents
  (per-row FrontierCode-AA 2.0 scores, index, cost per task; the index no longer publishes DeepSWE,
  and its Terminal-Bench and QnA columns are newer versions — record those versions but do not use
  them as pinned-version figures)
- Artificial Analysis Terminal-Bench 4.0 evaluation: https://artificialanalysis.ai/evaluations/terminalbench-4-0
  (top rows named; the full per-model table is client-rendered)
- Datacurve DeepSWE v1.1: https://deepswe.datacurve.ai/
- Terminal-Bench 4.0 official board: https://www.tbench.ai/leaderboard (moved to 4.1 — confirm which
  version is served before recording anything from it)
- Vals AI Terminal-Bench 4: https://www.vals.ai/benchmarks/terminal-bench-4 (top rows named with scores)
- Scale AI SWE-Atlas QnA: https://labs.scale.com/leaderboard/sweatlas-qna
Report only what each board publishes. Never substitute a vendor-reported score. State each board's
own "last updated" date, and the benchmark version each score belongs to.
```

## After you get the data

1. Write the rows into `dataset.models` of `libs/ayokoding-data/data/ai-benchmark.json`, in the shape the existing
   rows use: a figure carries `benchmark`, `version`, `value`, `operator`, `config`, and `source`; a price carries
   `input`, `output`, `source`, `listedBy`, and `note`; `costPerTask` carries `usd`, `operator`, and `source`.
2. Update `dataset.lastUpdated` and each `checkedOn` in `operators` and `priceSources`.
3. Keep the Indonesian notes in step: add, change, or remove the `idNotes` entry in
   `apps/ayokoding-web/internal/application/benchmarkpage/note_text.go` for every model or price `note` you added, changed, or
   dropped. The map is keyed by the English note text verbatim; a note with no entry reads in English.
4. When a catalog harness's roster changes, check the Go tests in `apps/ayokoding-web/internal/domain/benchmark` and
   `apps/ayokoding-web/internal/application/benchmarkpage` for a
   hard-coded model count for OpenCode Go, Command Code, or Command Code Pro, and update it.
5. Enforce the two-year age cap: drop every model whose `releaseDate` is older than
   `dataset.lastUpdated` minus two years (none affected as of 2026-11-15). Keep rows with no stated
   release date while trying to source the missing date. Never drop a tier anchor for age — an anchor
   that ages out needs a successor, which is a methodology change, not a data edit.
6. When adding a benchmark parameter (only on explicit user direction, never silently): append its spec (id, name,
   version, weight, operatorOrder, url) to `benchmarks.specs` in `libs/ayokoding-data/data/ai-benchmark.json`, and
   update the methodology copy in `apps/ayokoding-web/internal/application/benchmarkpage/copy.go` for both locales. Weight stays in
   the spec for the shared config's other consumers; the page computes no weighted score and shows no worked example.
   The Go code reads specs generically, so no id type needs extending; extend `pinned_version_test.go` to the new id and
   version.
7. Re-derive the shared vectors in `libs/ayokoding-data/test-vectors/` and review every diff: `filterCounts` per harness
   (tier counts now follow consensus tiers — verify, don't assume), per-model `scoredBenchmarks` / `blendedPrice` /
   `priceRatio` entries (unchanged prices mean unchanged price vectors — verify, don't assume). The `compositeIndex`,
   `tiers`, and `substitutes` vectors belong to the retired composite scoring and are not re-derived. Then update every
   hard-coded consumer of the old numbers: the Go benchmark fragment order and marker test, the Go and e2e
   empty-combination URLs (recompute the harness×tier matrix and pick a combo with zero models), the e2e `benchNames` /
   `benchPrices` plus its order assertion, and the usability aria-label figure test.
8. Check the tiers still make sense: every per-benchmark anchor must land in its own benchmark tier
   (an invariant test), and any model that moves consensus tier should be explainable from its
   per-benchmark tiers.
9. Run the guards: `./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-web:test:quick`,
   then `./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-web:test:integration`,
   which decodes the real file and checks the embedded copy. There is no regeneration step: the Go app has no generator
   for `docs/reference/ai-model-benchmarks.md`.

## See also

- Schema: [`dataset.go`](../../internal/domain/benchmark/dataset.go).
- Scoring constants (benchmarks, versions, weights, anchors): the `benchmarks` object of
  [`ai-benchmark.json`](../../../../libs/ayokoding-data/data/ai-benchmark.json).
- Sources and checked dates: `operators` and `priceSources` in the same file.
