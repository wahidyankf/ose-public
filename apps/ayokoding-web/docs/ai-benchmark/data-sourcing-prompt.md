---
title: "AI Benchmark — Data-Sourcing Prompt"
description: >-
  Copy-paste prompts to research the AI benchmark roster, independent results, and API prices for
  libs/ayokoding-data/data/ai-benchmark.json.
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
Read the complete leaderboard in a real browser or extract its public serialized data. Several boards
render figures client-side, and a summarizing fetch can omit rows or round scores. Verify the extracted
model identities and configurations against the displayed leaderboard.

| Output of the prompt          | Lands in (`ai-benchmark.json`)                                    |
| ----------------------------- | ----------------------------------------------------------------- |
| Roster (models × harnesses)   | `dataset.models[]` — `harnesses`, `line`, `releaseDate`, `access` |
| Independent benchmark results | `dataset.models[].figures`, `dataset.models[].costPerTask`        |
| Standard API prices           | `dataset.models[].price`                                          |

## Rules every refresh must follow

The Go tests in `apps/ayokoding-web/tests/integration/benchmark_vectors_test.go` and
`apps/ayokoding-web/internal/application/benchmarkpage/edges_test.go` check the schema and invariants.

- **Roster**: every model from Anthropic, OpenAI, Google, and xAI, every model listed on the two
  catalog harnesses — OpenCode Go and Command Code — whose vendor is identified, and each listed
  harness's own in-house models (`Cursor Composer`, defined in `benchmarks.harnessInHouseLines`).
  Keep up to three generations of each line (the latest and the two before
  it), as long as the vendor's API or one of the harnesses still serves them; a catalog model outside
  that window stays out. Drop any model whose `releaseDate` is older than two years at refresh time,
  even if still served. Keep models with no stated release date while researching the missing date.
  A serving variant a catalog lists under its own
  id (a Fast, HighSpeed, UltraSpeed, Contributor, or dated snapshot) is its own row, with figures
  only from an operator that ran that variant. Models a catalog lists with no identified vendor
  (stealth models) or that are not selectable chat models (Command Code's Jev decision model and
  `taste-1`) stay out.
  Tier anchors (`benchmarks.benchmarkTierAnchors`) stay in the roster even when they fall out of that window,
  and are exempt from the two-year rule. Replacing an anchor requires a methodology decision.
  Keep invitation-only or staged-rollout models with
  `access: "limited"` and a `note`.
- **Harness ids**: `claude-code`, `codex-cli`, `command-code`, `command-code-pro`, `cursor`, `muse-code`,
  `opencode-go`, `opencode-zen` — native pickers only (Claude Code lists Anthropic models, Codex CLI
  lists OpenAI models). `command-code` is Command Code's whole catalog
  (`https://api.commandcode.ai/provider/v1/models`); `command-code-pro` is the model list on its Pro
  plan page (`https://commandcode.ai/docs/plans/pro`), read from the list itself rather than its prose.
- **Model ids**: the vendor's or OpenCode's own API id (`gpt-5.6-terra`, `glm-5.3`, `claude-opus-5`);
  for a model only Command Code carries, its Command Code id without the provider prefix, lowercased
  (`mistral-large-4`).
- **Benchmarks** (versions pinned in `benchmarks.specs`): DeepSWE **1.1**, Terminal-Bench **4.1**,
  SWE-Atlas **QnA-AA**, FrontierCode-AA **2.0**. Record results only on these pinned versions.
- **Independent results only**: a figure must come from an operator that ran the model itself.
  Vendor launch posts, model cards, and vendor blogs are never recorded — not even for display.
- **Operator order per (model, benchmark)** — the first available wins:
  1. Artificial Analysis Coding Agent Index v2.1 provides FrontierCode-AA 2.0, Terminal-Bench 4.1, and
     SWE-Atlas QnA-AA. Select the model's best published configuration in its own harness (highest index).
     Exclude routers and multi-model combinations such as Devin Fusion.
  2. DeepSWE 1.1 uses the Datacurve board at the best published effort level. For Terminal-Bench 4.1,
     use the Artificial Analysis evaluation page, then the official board, then Vals AI. Confirm that the
     official board's result comes from an independent run. SWE-Atlas QnA-AA and FrontierCode-AA 2.0 use the
     Artificial Analysis index alone. The original Scale AI QnA grades use a different methodology and are
     outside the QnA-AA pin.
     Use current publications first. Keep a historical figure only where no current pinned-version figure
     exists for that model.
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
- **Dates**: set `dataset.lastUpdated` and each verified source's `checkedOn` in `operators` and
  `priceSources` of `libs/ayokoding-data/data/ai-benchmark.json`.

## Prompt 1 — Roster

```text
You are a coding-model roster researcher. As of today, list:
1. Every model selectable on OpenCode Go (https://opencode.ai/inference/go/v1/models) and on Command Code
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
4. For every model above, whether it is selectable in Claude Code, Codex CLI, Cursor, Muse Code,
   OpenCode Zen (https://opencode.ai/docs/console/models/), OpenCode Go, and Command Code (and its Pro plan),
   citing each harness's docs.
State the date each page says it was last updated. Do not invent entries; say when a page could not
be fetched.
```

## Prompt 2 — Independent benchmark results

```text
You are an LLM-benchmark researcher. Read these leaderboards in full, including hidden rows.
Use a real browser or the published serialized data when a fetch drops rows or rounds scores.
Return every row as JSON with model identity, harness/agent, effort setting, score (0-100,
two decimals), benchmark version, source URL, and any reported provider fallback or cost per task.
Convert fractions to percentages before rounding and distinguish separately served model snapshots.
- Artificial Analysis Coding Agent Index: https://artificialanalysis.ai/agents/coding-agents
  (per-row FrontierCode-AA 2.0, Terminal-Bench 4.1, SWE-Atlas QnA-AA, index, cost per task;
  DeepSWE is no longer included)
- Artificial Analysis Terminal-Bench 4.1 evaluation: https://artificialanalysis.ai/evaluations/terminalbench-4-1
- Datacurve DeepSWE v1.1: https://deepswe.datacurve.ai/
- Terminal-Bench 4.1 official board: https://www.tbench.ai/leaderboard
  (confirm the displayed version and independent run provenance before recording the result)
- Vals AI Terminal-Bench 4.1: https://www.vals.ai/benchmarks/terminal-bench-4-1
Report only what each board publishes. Never substitute a vendor-reported score. State each board's
own "last updated" date, and the benchmark version each score belongs to.
```

## After you get the data

1. Write the rows into `dataset.models` of `libs/ayokoding-data/data/ai-benchmark.json`, in the shape the existing
   rows use: a figure carries `benchmark`, `version`, `value`, `operator`, `config`, and `source`; a price carries
   `input`, `output`, `source`, `listedBy`, and `note`; `costPerTask` carries `usd`, `operator`, and `source`.
2. Update `dataset.lastUpdated` and the `checkedOn` date of each source you verified in `operators` and
   `priceSources`.
3. Keep the Indonesian notes in step: add, change, or remove the `idNotes` entry in
   `apps/ayokoding-web/internal/application/benchmarkpage/note_text.go` for every model or price `note` you added,
   changed, or dropped. The map uses the English note text verbatim as its key. A note with no entry reads in English.
4. When a catalog harness's roster changes, check the Go tests in `apps/ayokoding-web/internal/domain/benchmark` and
   `apps/ayokoding-web/internal/application/benchmarkpage` for a
   hard-coded model count for OpenCode Go, Command Code, or Command Code Pro, and update it.
5. Enforce the two-year age cap: drop every model whose `releaseDate` is older than
   `dataset.lastUpdated` minus two years. Keep rows with no stated release date while researching the missing date.
   An anchor that ages out needs a successor through a methodology decision. Keep it until that decision is made.
6. Add a benchmark or change a version pin only on explicit user direction. Update its spec (id, name, version,
   weight, operatorOrder, url) in `benchmarks.specs` and the methodology copy in
   `apps/ayokoding-web/internal/application/benchmarkpage/copy.go` for both locales. Preserve existing benchmark ids
   when changing versions and remove the superseded figures. Preserve valid tier anchors where possible. If an
   anchor needs replacing, use the approved recalibration method and record the decision in the provenance.
   Keep weights for shared-config compatibility. The page computes no weighted score. Extend the version-pin
   regression checks for the new id and version.
7. Re-derive the shared vectors in `libs/ayokoding-data/test-vectors/` and review every diff: `filterCounts` per harness
   (tier counts now follow consensus tiers — verify, don't assume), per-model `scoredBenchmarks` / `blendedPrice` /
   `priceRatio` entries (unchanged prices mean unchanged price vectors — verify, don't assume). The `compositeIndex`,
   `tiers`, and `substitutes` vectors belong to the retired composite scoring and are not re-derived. Then update every
   hard-coded consumer of the old numbers: the Go benchmark fragment order and marker test, the Go and e2e
   empty-combination URLs (recompute the harness×tier matrix and pick a combo with zero models), the e2e `benchNames` /
   `benchPrices` plus its order assertion, and the usability aria-label figure test.
8. Check the tier invariants. Each per-benchmark anchor must be a general-access model with a score on that
   benchmark and a newer model from the same vendor in the roster. The anchor scores must descend strictly,
   and every anchor must land in its own benchmark tier. Explain any model's consensus-tier change from its
   per-benchmark tiers.
9. Run the guards. The integration tests decode the real file and check the embedded copy.

   ```bash
   ./hippo run --class ephemeral --resource-tier standard --disk-path . -- \
     pnpm exec nx run ayokoding-web:test:quick
   ./hippo run --class ephemeral --resource-tier standard --disk-path . -- \
     pnpm exec nx run ayokoding-web:test:integration
   ```

   Follow the [benchmark refresh verification workflow][verify] for the source spot-check, front-end
   checks, end-to-end scenarios, and browser verification in English and Indonesian.
   The Go app has no generator for `docs/reference/ai-model-benchmarks.md`.

## See also

- Schema: [`dataset.go`](../../internal/domain/benchmark/dataset.go).
- Scoring constants (benchmarks, versions, weights, anchors): the `benchmarks` object of
  [`ai-benchmark.json`](../../../../libs/ayokoding-data/data/ai-benchmark.json).
- Sources and checked dates: `operators` and `priceSources` in the same file.

[verify]: https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/maintenance/ayokoding-web-ai-benchmark-refresh/003-verification.md
