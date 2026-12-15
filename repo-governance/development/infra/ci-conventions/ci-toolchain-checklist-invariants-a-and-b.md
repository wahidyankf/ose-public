---
description: Requirement tables for CI Workflow Shape and Git Hook Lifecycle.
when_to_use: Use when auditing a workflow's shape or a hook's steps.
---

# Toolchain Checklist — Invariants A and B

Seven invariants define this repository's CI and toolchain shape. Any deviation must be recorded here
with a justification; undocumented deviations are always bugs.

## Invariant A — CI Workflow Shape

| Requirement                                                                                                                                                 | Enforced by                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| All `checkout` steps use `actions/checkout@<full commit SHA> # v6`                                                                                          | `actionlint` + PR quality gate                                                                     |
| Workflow filenames follow the `{domain}-{action-chain}.yml` grammar (see [GitHub Actions Workflow Naming Convention](../github-actions-workflow-naming.md)) | `actionlint` syntax check; code review                                                             |
| Non-TypeScript projects use `nx affected` (not `run-many`) in PR gate                                                                                       | `pr-quality-gate.yml` structure                                                                    |
| Per-variant test workflows call reusable workflows (thin callers, ≤40 lines each), except the VM-served ones                                                | Code review; reusable workflow structure                                                           |
| All entry-point workflows carry a `concurrency` block: `${{ github.workflow }}-${{ github.ref }}`                                                           | `actionlint`; PR quality gate                                                                      |
| Lint gates named after the tool they run: `shellcheck`, `hadolint`, `actionlint`                                                                            | `repo-config.yml` gate ids; CI `repository-policy` job                                             |
| Affected quick runs `test:behaviour:coverage`; spec-file link targets are checked by the gate `md-internal-link` on PRs                                     | `pr-quality-gate.yml` affected quick job                                                           |
| Full quality gate runs on every PR event (`opened`/`synchronize`/`reopened`) and on no other event                                                          | `pr-quality-gate.yml` `on:` block; workflow lanes test                                             |
| App-tier scheduled workflows use staggered 2× WIB cadence: `*-app-test-local-deploy-stag` at 03:00/15:00, `*-app-test-stag` at 05:30/17:30 (+2.5 h)         | [Unenforced by decision](./github-actions-reusable-workflows-and-cron-scheduling.md#cron-schedule) |
| `organiclever-www` scheduled workflow runs at 06:00/18:00 WIB (23:00/11:00 UTC)                                                                             | [Unenforced by decision](./github-actions-reusable-workflows-and-cron-scheduling.md#cron-schedule) |
| The `*-test-deploy-prod` workflows run on the [CRON Schedule](./github-actions-reusable-workflows-and-cron-scheduling.md#cron-schedule)                     | `scripts/*-test-deploy-prod.test.mjs` pin the cron expressions                                     |

Note: the VM-served `*-test-deploy-prod` workflows call no reusable workflow and define their own jobs; see
[Scheduled Test-and-Request Workflows](./github-actions-reusable-workflows-and-cron-scheduling.md#scheduled-test-and-request-workflows).

Note: `pr-quality-gate.yml` has no `push` trigger. Protected `main` requires an up-to-date branch,
so the PR run tests the tree that merges and a push run would repeat it.
`scripts/workflow-language-lanes.test.mjs` fails if the trigger returns.

Note: the former `naming:workflows-validation` check, which once validated
`repo-governance/workflows/*.md` naming, was withdrawn — see
[repo-governance/workflows/README.md](../../../workflows/README.md) for the withdrawal record. No
current gate validates `.github/workflows/` filenames either; workflow-file naming is enforced by
code review only.

## Invariant B — Git Hook Lifecycle

Three Husky gate hooks, each with a fixed shape (`post-merge` and `post-checkout` only generate agent adapters):

| Hook         | Required steps (in order)                                                                                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `commit-msg` | `./rhino gate run --surface commit-msg --message-file "$1"` — the `commit-message` gate (Commitlint) only                                                                                                                                                                                                              |
| `pre-commit` | `./rhino gate run --surface pre-commit` — every registry-declared `pre-commit`-surface gate, in declaration order (today `tracked-paths` and `format-staged`); discover the live set with `gate list`                                                                                                                  |
| `pre-push`   | `./rhino gate run --surface pre-push --push-updates-stdin` — every registry-declared `pre-push`-surface gate, in declaration order (today the `public-safety-range` leak scan); see [Git Hook Lifecycle](../../workflow/git-hook-lifecycle.md) and discover the live set with `gate list` rather than a hardcoded list |
