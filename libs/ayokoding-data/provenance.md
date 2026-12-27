# Provenance — ayokoding-data

How each dataset was sourced, when it was last checked, and the rules its
numbers obey. The JSON migration preserved the values and dates from the
former TypeScript data modules. Subsequent refreshes update each dataset
and its corresponding provenance below.

## AI benchmark — `data/ai-benchmark.json`

- **Last checked as a whole** on `2026-12-27` (`dataset.lastUpdated`). The
  2026-12-27 refresh is data-only. It adds Tencent Hy4.1 Flash (released
  2026-12-24) and removes SubQ Savant 1.4 Free, which no catalog or vendor serves
  now. Hy4 Flash takes its 2026-11-16 release date and leaves OpenCode Go, whose
  `hy4-flash` id now serves Hy4.1 Flash. SubQ Savant 1.4 and 1.5 join OpenCode
  Go. Kimi K3.2 Flash's price now comes from the vendor page at the same rates.
  Mistral 5 Flash and Mistral 5 Nano take new Artificial Analysis values and
  costs per task, and Gemini 4 Neon takes a new cost per task. Qwen3.8 Max gains
  Terminal-Bench 4.1 and SWE-Atlas QnA-AA values from Artificial Analysis. Qwen4
  Max, MiniMax M4, and Inkling 2 Small take new Terminal-Bench values from the
  Artificial Analysis evaluation page, and Amazon Ergo 1.0 moves from the official
  board to that page at 50. Gemini 3.1 Pro (preview), DeepSeek V4 Pro, and Hy4
  Flash gain Terminal-Bench values from the official board. The OpenCode GLM-5.3
  Flash run stays unchanged. Benchmark pins, tier anchors, and tier rules are
  unchanged. The roster holds 123 models: one added, one removed. Hy4.1 Flash is
  the only model released after 2026-12-22 among the frontier vendors and catalog
  harnesses, and no independent result exists for it yet. The refreshed roster
  carries independent figures for 36 on DeepSWE, 67 on Terminal-Bench, 34 on
  SWE-Atlas, and 34 on FrontierCode-AA. The 2026-12-22 refresh added Claude Opus
  5.6, Claude Sonnet 5.6, Kimi K3.2 Flash, and SubQ Savant 1.5. Superseded
  figures were removed. Historical figures remain where no current result on the
  pinned version exists.
- **Roster rule.** Every model from the four frontier vendors (Anthropic,
  OpenAI, Google, xAI); every model on the catalog harnesses (OpenCode Go and
  Command Code) with an identified vendor; each listed harness's own in-house
  models (`Cursor Composer`), keeping up to three generations of each line
  that are still served. A serving variant a catalog lists under its own id
  is its own row.
- **Figure priority.** Use independent runs only, choosing the first available
  source in the following order for each model and benchmark.
  1. [Artificial Analysis Coding Agent Index v2.1](https://artificialanalysis.ai/agents/coding-agents),
     the model's best published configuration in its own harness (highest
     index). Exclude routers and multi-model combinations.
  2. [Datacurve's DeepSWE 1.1 board](https://deepswe.datacurve.ai/) at the best
     published effort level. For Terminal-Bench 4.1, use the
     [Artificial Analysis evaluation page](https://artificialanalysis.ai/evaluations/terminalbench-4-1),
     then the [official board](https://www.tbench.ai/leaderboard), then
     [Vals AI](https://www.vals.ai/benchmarks/terminal-bench-4-1).
     SWE-Atlas QnA-AA and FrontierCode-AA 2.0 use the Artificial Analysis index alone.

  Use the published index only to select a run configuration. Record that run's
  individual benchmark results. Extract exact published scores from the public leaderboard data, identifying
  serving variants separately and retaining the run configuration and source
  for each result. The Terminal-Bench maintainers independently regraded the
  saved 4.0 runs for 4.1. The leaderboard accepts maintainer-run submissions as stated in its
  [submission policy](https://github.com/harbor-framework/terminal-bench/blob/main/leaderboard/SUBMIT.md).
  The [4.1 release notes](https://www.tbench.ai/news/terminal-bench-4-1) describe the regrade.
  The [maintainers' original run records](https://github.com/harbor-framework/terminal-bench/pull/1844)
  establish the Terminal-Bench anchor provenance.

- **Price fallback.** The vendor's standard API rate per 1M tokens; where the
  vendor publishes no reachable price page, the OpenCode-listed rate for a
  model an OpenCode harness sells (`listedBy: "opencode"`), else the Command
  Code-listed rate (`listedBy: "commandcode"`).
- **Operator checks.** The refresh read the current benchmark publications on
  `2026-12-27`. All four benchmark operators carry `checkedOn` `2026-12-27`.
  The official board reports an update on `2026-12-22`, Vals reports
  `2026-12-22`, and Datacurve still reports `2026-09-22`. All 23 pricing
  sources in `priceSources` carry `2026-12-27`.
- **Scoring configuration.** A model matches the highest anchor whose raw score
  it meets or exceeds on each pinned benchmark. Below the execution anchor it
  is fast. The model needs scores on at least two benchmarks to qualify for a
  consensus tier. It takes the tier held on the most benchmarks if that tier
  accounts for at least half of its scored benchmarks, with ties going to
  the higher tier. No composite or average score is computed. The price blend
  uses a 3:1 input-to-output token ratio.
- **Anchor recalibration.** The December upgrade retains the existing
  Terminal-Bench anchors on 4.1. The QnA-AA selection uses models that are
  still served with general access, have scores on the new pin, and have
  a newer model from the same vendor in the roster. Anchor scores must
  descend strictly. The selection preserves the most existing anchor ids, then
  minimizes the sum of absolute tier-rank changes on models with data on both
  the old and new versions. The model ids break ties lexicographically.

  | Benchmark           | Ultra               | Planning        | Execution          |
  | ------------------- | ------------------- | --------------- | ------------------ |
  | DeepSWE 1.1         | `claude-opus-5`     | `gpt-5.6-sol`   | `claude-sonnet-5`  |
  | Terminal-Bench 4.1  | `claude-opus-5`     | `gpt-5.6-sol`   | `claude-sonnet-5`  |
  | SWE-Atlas QnA-AA    | `claude-sonnet-5-5` | `gpt-6.1-terra` | `claude-haiku-5-5` |
  | FrontierCode-AA 2.0 | `claude-fable-5-1`  | `muse-wonder`   | `muse-spark-1.3`   |

- **Re-sourcing:** `apps/ayokoding-www/docs/ai-benchmark/data-sourcing-prompt.md`.

## Cost of living — `data/cost-of-living.json`

- **Snapshot date:** `2026-07-30` (countries/cities and role matrix alike).
- **Sources.** Numbeo (June–July 2026), PwC Worldwide Tax Summaries,
  national tax and social-security authorities, and official
  government/education sources, cited inline per field before migration.
- **Salary sources.** levels.fyi (March–July 2026), ravio.com 2026,
  japan-dev.com, tokyodev.com, highfive.global (ID/VN 2026), fullscale.io
  (PH), vietnamdevs.com 2026, nordictechjobs.com, ginitalent.com (BR),
  howdy.com (MX), devopswebdesigners.co.ke (KE), AmbitionBox (IN), SEEK
  (AU), and Glassdoor / Jobstreet / PayScale per-country figures. Proxy
  cells are derived from published multipliers, never fabricated.
- **Confidence tiers.** `high` = primary source, `moderate` = secondary or
  corroborated, `proxy` = derived.
- **Scope.** Tech-hub cities worldwide excluding Israel.
- **Re-sourcing:** `apps/ayokoding-www/docs/cost-of-living-calculator/data-sourcing-prompt.md`.

## FX — `data/fx.json`

- **Snapshot date:** `2026-07-29`, independent of the cost-of-living
  snapshot date above.
- **Sources.** ECB Euro reference rates `2026-07-29`, Xe.com mid-market
  `2026-07-29`, cross-checked against investing.com, exchange-rates.org, and
  tradingeconomics.com (`2026-07-24` to `2026-07-29`).
- **Semantics.** Each entry is the USD value of 1 unit of that currency. A
  city's USD rate is derived from this table via its `currency` field — no
  city stores its own rate.
- **Refresh policy.** This date tracks the FX snapshot alone; it must not be
  moved together with the dataset dates above.

## Format migration (this package)

- Extracted from the evaluated TypeScript objects (no re-sourcing, no value
  or date refresh): list order, numbers, policies, and source notes kept;
  optional fields that were `undefined` (no price, no note, no release date,
  no sub-national block) became absent JSON keys.
- The old cities `dataset` embedded `fx` by import; the JSON keeps fx only
  in `data/fx.json`, and the TypeScript adapter recomposes the same object.
- `test-vectors/*.json` are snapshots of the current implementation's
  outputs (scoring, cost, savings, minimum role, formatting, query encoding).
  During migration they serve as fixed expectations for every runtime. A value
  mismatch returns to extraction, never to an edited expectation. To re-source
  a dataset after migration, follow its sourcing prompt and re-derive the
  affected expectations from the verified refreshed dataset.

## Consumers

- Retired TypeScript adapters: the earlier TypeScript site imported these datasets through typed modules. Those
  modules are removed; the JSON files are the only source.
- Go readers: `apps/ayokoding-www` embeds the same JSON at build time and decodes it directly.
