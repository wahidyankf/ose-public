---
description: "Termination criteria (PASS, Partial, FAIL), Gherkin success criteria, and known pitfalls of the AI benchmark refresh."
when_to_use: "Use when deciding whether a refresh run is finished, or when a step misbehaves."
---

# Termination and Pitfalls

## Termination Criteria

- PASS: **Success**: clean-up passes and `final-status` is `deployed`, `no-change`, or
  `merged-not-deployed` after `deploy=false`, or while the release pipeline is not enabled
- **Partial**: `final-status` is `deploy-unverified`, or clean-up ended in RETAIN or failed; the report
  names what is missing. `deployed` needs both the release check of the release pipeline and the browser proofs of Step 6.
- FAIL: **Failure**: `final-status` is `failed` because a gate cannot be made green at the root cause, or
  the release check reports the release as failed. This workflow reports a failed release and never rolls it
  back; rolling back is outside this workflow.

`halted` from Step 2 is a valid stop awaiting the user, not a failure.

## Success Criteria

```gherkin
Scenario: Refresh lands and deploys
  Given research changed the dataset and no methodology trigger fired
  When the PR merges and the release pipeline's run for the merged SHA completes
  Then the release check reports the merged SHA as live
  And the en and id pages show the new last-updated date
  And clean-up leaves the primary checkout's main level with origin/main

Scenario: Research finds a methodology change
  Given a pinned benchmark version is superseded
  When the user chooses to change the methodology at Step 2
  Then final-status is halted
  And no methodology file is edited

Scenario: Nothing changed
  Given research matches the current dataset
  When Step 3 produces no edit
  Then final-status is no-change
  And the run goes straight to clean-up

Scenario: Prices-only refresh
  Given scope is prices
  When Step 1 runs
  Then no results research runs
  And benchmark figures stay unchanged

Scenario: Verification fails
  Given a Step 4 check cannot pass at the root cause
  When the run evaluates Step 4
  Then final-status is failed
  And no PR merges

Scenario: Release not requested
  Given deploy is false
  When the PR has merged
  Then final-status is merged-not-deployed
  And clean-up still runs

Scenario: Release pipeline not enabled
  Given the independent release pipeline is not enabled
  When the PR has merged
  Then final-status is merged-not-deployed
  And clean-up still runs

Scenario: Release cannot be verified
  Given the PR has merged and the release has not happened or the release check cannot confirm the merged SHA
  When Step 6 reads the release check and the live pages
  Then final-status is deploy-unverified
  And the outcome is Partial

Scenario: Release fails
  Given the release check reports the merged SHA's release as failed
  When Step 6 reads the release check
  Then final-status is failed
  And the failed release is reported, not rolled back by this workflow

Scenario: Clean-up retains an artifact
  Given clean-up ends in RETAIN
  When the run reports
  Then the outcome is Partial
  And the report names the retained artifact
```

## Known Pitfalls

- **Wrong working directory.** The Go integration tests find `libs/ayokoding-data` by a path relative to
  `apps/ayokoding-web`. Fix: run them through `ayokoding-web:test:integration`, whose `cwd` is that directory.
- **A fetched page is not the rendered page.** A `curl` of the HTML shows the server output, not what a browser
  shows after load. Fix: verify content in a browser.
- **The apex redirect drops the query string.** `ayokoding.com` redirects to `www` without it. Fix: verify
  shared URLs on `www.ayokoding.com`.
- **HIPPO sheds the `heavy` e2e run under host memory pressure.** Shedding is supervision, not a defect.
  Fix: recover per
  [Recovery and Safe Retry](../../../development/practice/resource-aware-development/recovery-and-safe-retry.md)
  and rerun the same target; never swap the system under test. When it still cannot run, the run ends as
  `failed`.
- **A plan page's prose understates its model list.** A plan-scoped harness takes its members from the
  plan page's own model list, not from the sentence naming which models need a higher plan. Fix: diff the
  catalog against that list and record every model it leaves out.
