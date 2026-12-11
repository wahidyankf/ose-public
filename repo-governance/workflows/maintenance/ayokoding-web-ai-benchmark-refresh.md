---
description: "Refreshes the AyoKoding AI benchmark data (roster, independent results, API prices), lands it on main through one PR that ends at the merge (the independent release pipeline releases), and tears down the work's artifacts."
when_to_use: "Use when the AI benchmark data is stale, a model or price change must be published, or a scheduled dataset refresh is due."
---

# AyoKoding Web AI Benchmark Refresh

**Purpose**: Refresh the AyoKoding AI benchmark data (roster, independent results, API prices), land it
on `main` through one PR that ends at the merge, and tear down the work's artifacts. The independent release
pipeline, not this workflow, releases the merge.

This is an execution workflow, not a quality gate: it carries one dataset update from research to a
verified live page. It changes data only, never methodology. The sourcing rules stay in the
[Data-Sourcing Prompt](../../../apps/ayokoding-web/docs/ai-benchmark/data-sourcing-prompt.md), which
the steps follow and never restate.

## Goal and Termination

**Goal**: The refreshed dataset is merged on `main`; once the independent release pipeline has released it, the live AI
benchmark page shows the new last-updated date; and no artifact of the work remains.

**Termination**: PASS when clean-up passes and `final-status` is `deployed`, `no-change`, or
`merged-not-deployed` after `deploy=false`, or while the release pipeline is not enabled. A methodology change the user wants ends the run as
`halted`. See
[Termination and Pitfalls](./ayokoding-web-ai-benchmark-refresh/001-termination-and-pitfalls.md).

## Inputs

- **`scope`** (enum: full, prices, results, optional, default `full`) — Which parts to refresh: `prices`
  covers the roster, harness availability, and API prices; `results` covers independent benchmark results.
- **`deploy`** (boolean, optional, default `true`) — Wait for and verify the production release after the merge (Step 6). This workflow pushes nothing to production; the release pipeline does the release.
- **`max-concurrency`** (number, optional, default `3`) — Background agents run concurrently — the N in the
  N+1 model (1 main thread + N background agents = N+1 total). Raise only when independent work, machine
  capacity, and budget headroom all allow; lower under budget, runner, or disk pressure. Never
  self-promoted beyond the declared value.

## Outputs

- **`final-status`** (enum: deployed, deploy-unverified, merged-not-deployed, no-change, halted, failed) — Terminal state of the run
- **`pr-url`** (string) — URL of the delivering PR
- **`deployed-sha`** (string) — Merged commit that the production release reports live
- **`evidence`** (string) — Sources checked, board dates, and verification results, recorded in the PR
  body, or in the final report when no PR opens; the working notes under the worktree's
  `local-tmp/ayokoding-benchmark-refresh/` go at Step 7

## Contents

- [Research and Data Update](./ayokoding-web-ai-benchmark-refresh/002-research-and-data-update.md) — Steps 0-3
  open the worktree, research in parallel, hold the methodology checkpoint, and apply the data. Use when
  starting a refresh or working out what the research and data-edit steps require.
- [Verification](./ayokoding-web-ai-benchmark-refresh/003-verification.md) — Step 4 spot-checks changed
  figures, runs the quality commands and e2e scenarios, and checks the page in a real browser. Use when
  proving a refreshed dataset is correct before it is committed.
- [Delivery, Deploy, and Clean-Up](./ayokoding-web-ai-benchmark-refresh/004-delivery-deploy-and-clean-up.md) — Steps 5-7
  deliver and merge the PR, wait for and verify the production release, then clean up. Use when landing a verified
  refresh, releasing it to production, or tearing down the work.
- [Termination and Pitfalls](./ayokoding-web-ai-benchmark-refresh/001-termination-and-pitfalls.md) — The PASS,
  Partial, and FAIL criteria, Gherkin success criteria, and known pitfalls. Use when deciding whether a
  refresh run is finished, or when a step misbehaves.

## Example Usage

```text
Run ayokoding-web-ai-benchmark-refresh workflow
Run ayokoding-web-ai-benchmark-refresh workflow with scope=prices deploy=false
```

## Related Workflows

- [`pr-leak-review`](../quality/pr-leak-review.md) — the mandatory leak review Step 5 runs on the PR's exact
  current head.
- [`dev-artifact-clean-up`](dev-artifact-clean-up.md) — the teardown Step 7 runs.
- [`content-quality-gate`](../quality/content-quality-gate.md) — validates AyoKoding
  tutorial content; this workflow refreshes the benchmark dataset instead.

## Principles Implemented/Respected

- **[Explicit Over Implicit](../../principles/software-engineering/explicit-over-implicit.md)**: methodology
  changes stop at a human checkpoint, and the release is the pipeline's push, never this workflow's.
- **[Root Cause Orientation](../../principles/general/root-cause-orientation.md)**: failing checks are fixed,
  never skipped or swapped.
- **[Automation Over Manual](../../principles/software-engineering/automation-over-manual.md)**: research,
  spot-checks, and gates run through agents and pinned commands.
