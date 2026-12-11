---
description: "Step 4 of the AI benchmark refresh: spot-check changed figures against their sources, run the quality commands and e2e scenarios, and check the page in a real browser."
when_to_use: "Use when proving a refreshed dataset is correct before it is committed."
---

# Verification

## 4. Verify (Sequential)

Run four checks in order; all must pass before Step 5.

- **Depends on**: Step 3

### a. Source spot-check

Compare at least 10 changed figures or prices with their cited sources, or every change when fewer
changed. The floor of 10 is this workflow's choice.

**Agent**: `content-checker`, scoped to the changed rows of `dataset.models` and `operators` in `libs/ayokoding-data/data/ai-benchmark.json` rather than tutorial content. It fetches pages only, so the main thread reads any
client-rendered board in a real browser.

**Agent**: `content-fixer`, only when the checker reports errors; then re-check, bounded
as [Check-Fix Required Steps](../../../development/workflow/quality-gate-contract.md) sets.

### b. Quality commands

Run in this order from the worktree root:

```bash
./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-web:test:quick
./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-web:test:integration
./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-web-fe-e2e:test:quick
```

The schema check runs in `ayokoding-web:test:integration`: `TestLoadDatasetPreservesOrderDatesAndProvenance` (in
`apps/ayokoding-web/tests/integration/benchmark_vectors_test.go`) decodes the real
`libs/ayokoding-data/data/ai-benchmark.json` through `LoadDataset`, which rejects a defective file, and
`TestEmbeddedMatchesSource` (in `shareddata_drift_test.go`) fails when the embedded copy drifts from it. The defect
cases run in `ayokoding-web:test:quick` as `TestDatasetValidationRejectsEachDefect` in
`internal/application/benchmarkpage/edges_test.go`.

No `ayokoding-web` target generates or validates `docs/reference/ai-model-benchmarks.md`: its generator lived in the
Next.js app, which is deleted in the PR that retired it. The page is now a frozen snapshot, so this workflow neither
regenerates nor edits it.

### c. End-to-end scenarios

Run the
[`ai-benchmark.feature`](../../../../specs/apps/ayokoding/web/behaviours/tools/ai-benchmark.feature)
scenarios through the `heavy` tier, because this Playwright project starts the built ayokoding-web server and a browser behind it, as
[Guarded Admission and Parallelism](../../../development/practice/resource-aware-development/guarded-admission-and-parallelism.md)
describes:

```bash
./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run ayokoding-web-fe-e2e:test:e2e
```

### d. Manual real-browser check

Per
[Manual Behavioural Verification](../../../development/quality/manual-behavioural-verification.md), open
the page in a real browser, in both `en` and `id`, and check the tier map, the substitute finder, and the
table: refreshed values, the new last-updated date, and no layout breakage.

- **Output**: verification results, recorded in the PR body at Step 5

**Success criteria**: all four checks pass.

**On failure**: fix at the root cause per
[CI Blocker Resolution](../../../development/quality/ci-blocker-resolution.md), then rerun from the failing
check; a check that cannot pass ends the run as `failed`.
