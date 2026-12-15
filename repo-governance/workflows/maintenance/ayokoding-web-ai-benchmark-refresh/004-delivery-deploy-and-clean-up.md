---
description: "Steps 5-7 of the AI benchmark refresh: deliver the PR and merge it, wait for and verify the production release, then clean up."
when_to_use: "Use when landing a verified refresh, releasing it to production, or tearing down the work."
---

# Delivery, Deploy, and Clean-Up

## 5. Deliver (Sequential)

**Procedure**: Commit per [Commit Messages](../../../development/workflow/commit-messages.md), push, and
open the PR as a draft per [Draft PR Lifecycle](../../../development/workflow/pr-merge-protocol/draft-pr-lifecycle.md),
from the [PR template](../../../../.github/pull_request_template.md). The body records the sources checked,
each board's last-updated date, and the Step 4 results, because the working notes are removed at Step 7.
Watch CI per [CI Monitoring](../../../development/workflow/ci-monitoring.md) and resolve failures per
[CI Blocker Resolution](../../../development/quality/ci-blocker-resolution.md).

**Workflow**: `quality/pr-leak-review`

- **Args**: `pr: <the PR number>`, on the PR's exact current head

**Procedure**: Merge per the [PR Merge Protocol](../../../development/workflow/pr-merge-protocol.md), then
confirm the merge commit is on `origin/main`.

- **Depends on**: Step 4
- **Output**: `pr-url`
- **On failure**: a gate that cannot be made green ends the run as `failed`

## 6. Release (Conditional, Wait and Verify)

- **Condition**: `deploy` is `true`; with `deploy=false` the run skips to Step 7 and ends as `merged-not-deployed`
- **Depends on**: Step 5

**Procedure**: This step pushes nothing, and this repository has no workflow that releases. The production release
belongs to the private repository's deploy pipeline, which starts only when this repository's scheduled
`ayokoding-web-test-deploy-prod` workflow requests it, per
[Scheduled Test-and-Request Workflows](../../../development/infra/ci-conventions/github-actions-reusable-workflows-and-cron-scheduling.md#scheduled-test-and-request-workflows)
on the [CRON Schedule](../../../development/infra/ci-conventions/github-actions-reusable-workflows-and-cron-scheduling.md#cron-schedule).
A merge therefore waits for the next scheduled request. This workflow ends at the merge unless that pipeline is enabled.
Record the merged commit SHA from Step 5; it is the SHA to verify.

- **Wait**: poll the run's state every 2 minutes, per [CI Monitoring](../../../development/workflow/ci-monitoring.md);
  never watch it with `gh run watch`.
- **Verify**: read the release check that the release pipeline publishes, which must report the merged SHA as
  live. Then load `https://www.ayokoding.com/en/tools/ai-benchmark` and
  `https://www.ayokoding.com/id/tools/ai-benchmark` in a real browser and confirm each shows the new last-updated date.
- **Output**: `deployed-sha`
- **Not enabled**: while the release pipeline is not enabled, nothing releases the merge; the run ends at the merge,
  `final-status` is `merged-not-deployed`, and clean-up still runs.
- **On unverified**: the release has not happened, or the release check cannot confirm the merged SHA, or the browser check
  cannot confirm the date; `final-status` is `deploy-unverified`
- **On failure**: a release the release check reports as failed ends the run as `failed`. This workflow reports the failed
  release and does not roll it back; rolling back is outside this workflow.

## 7. Clean-Up (Sequential)

**Workflow**: `dev-artifact-clean-up`, per [Dev Artifact Clean-Up](../dev-artifact-clean-up.md), ending
with the primary checkout's `main` level with `origin/main` per
[Terminal Reconcile](../../../development/workflow/bare-repo-landing-method/terminal-reconcile.md).

- **Depends on**: Step 6, or Step 5 when `deploy=false`; also reached directly
  from Step 3 on `no-change`
- **Success criteria**: clean-up PASS; RETAIN is a valid terminal state that maps to Partial
- **On failure**: report the artifacts left behind; the run ends as Partial
