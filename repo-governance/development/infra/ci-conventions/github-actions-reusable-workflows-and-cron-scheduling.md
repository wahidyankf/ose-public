---
description: Reusable workflow structure, the staggered CRON tracks, and the shape rules of the scheduled test-and-request workflows.
when_to_use: Use when writing a reusable workflow, scheduling a CRON job, or writing or editing a `*-test-deploy-prod` workflow.
---

# GitHub Actions Conventions — Reusable Workflows and CRON Scheduling

## Reusable Workflows

Reusable workflows live in `.github/workflows/_reusable-{purpose}.yml` and are called via
`workflow_call`. They contain the actual job definitions (checkout, setup, test execution, artifact
upload). Per-variant test workflows stay thin (~40 lines) by calling these reusable workflows with
variant-specific inputs, except the VM-served workflows (see
[Scheduled Test-and-Request Workflows](#scheduled-test-and-request-workflows)).

**Examples**:

```
.github/workflows/_reusable-www-test-local-deploy.yml
.github/workflows/_reusable-app-test-local-deploy-stag.yml
.github/workflows/_reusable-app-test-stag.yml
.github/workflows/_reusable-be-build-deploy.yml
```

## CRON Schedule

Scheduled full-quality workflows run twice daily aligned to WIB (UTC+7). The app tier uses a
**staggered** schedule — `*-app-test-local-deploy-stag` fires first to produce the staging deploy,
then `*-app-test-stag` fires **2.5 hours later** once Vercel and the backend rollout have settled. The
www tier is independent and runs after both app-tier passes. The two VM-served sites each run a
scheduled test-and-request workflow of their own, one hour apart, ahead of the www tier.

`*-be-build-deploy-stag` is **not** scheduled — it fires on push to the `stag-*-be` branch, which
the `*-app-test-local-deploy-stag` deploy job force-pushes on success.

| Pipeline                         | WIB           | UTC           | Rationale                                                                                   |
| -------------------------------- | ------------- | ------------- | ------------------------------------------------------------------------------------------- |
| `*-app-test-local-deploy-stag`   | 03:00 / 15:00 | 20:00 / 08:00 | Earliest — produces the staging deploy the later stag-gate verifies                         |
| `ayokoding-web-test-deploy-prod` | 04:00 / 16:00 | 21:00 / 09:00 | Tests the Go site, then requests the verified VM deploy from the private repository         |
| `ose-web-test-deploy-prod`       | 05:00 / 17:00 | 22:00 / 10:00 | **+1 h** after `ayokoding-web`, so the two test runs never share a start; same request path |
| `*-app-test-stag`                | 05:30 / 17:30 | 22:30 / 10:30 | **+2.5 h** after staging, so Vercel + the backend rollout have settled                      |
| `*-www-test-local-deploy-prod`   | 06:00 / 18:00 | 23:00 / 11:00 | Independent of the app tier (direct www test → prod deploy)                                 |
| `non-product-full-quality`       | 08:00 / 20:00 | 01:00 / 13:00 | Full library and executable-tool layers outside deployment flows                            |

Enforcement: the two `*-test-deploy-prod` rows are **Gated** by the `scheduled-workflow-contracts` check in
`repo-config.yml`, whose tests pin each workflow's cron expression. The other rows are **Unenforced by decision**: no check
compares their cron expressions with this table, and the stagger rationale is prose a check cannot judge. Review catches a
drifted expression.

## Scheduled Test-and-Request Workflows

`ayokoding-web-test-deploy-prod.yml` and `ose-web-test-deploy-prod.yml` serve sites that run on a VM, so they force-push
no `prod-*` branch and call no reusable workflow. Each defines its own jobs: `guard`, then `quick`, `integration`
and `e2e` in the order below, then `deploy-request`. The job names `quick`, `integration` and `e2e` are a one-way
contract: this repository only publishes them, and renaming one needs no notice to a consumer. The dispatch
interface (target repository, workflow file, input names) is this repository's contract, pinned by the
`scheduled-workflow-contracts` check. The rules are:

- No job holds a `write` permission. The workflow reads `contents` only.
- The deploy credential never lives in this repository. `deploy-request` is the only job with an `environment`
  (`ayokoding-prod-dispatch`, limited to `main`) and the only reader of its one secret, a token that can start a
  workflow in the private repository and do nothing else. The job sends the tested commit and run id, and ends
  successfully with "dispatch token not configured; nothing requested" while the secret is absent.
- The consumer of the request, in another repository, decides whether to deploy and what to check in the finished run
  and its job names. This repository does not read or depend on that decision.
- Both workflows share that environment and secret. A separate environment per site would need a second token that
  only the owner can create. The trade-off: one token scope serves both sites, so a consumer's per-site switches are the
  gate for each host. Split the environment when a site needs its own token.
- `ayokoding-web-test-deploy-prod` also runs `post-deploy-crawl`, a read-only crawl of the public site through the
  `ayokoding-web-be-e2e` crawler. It starts beside the tests and never gates the request, because a consumer
  reads the finished run: a check that waited for the deploy would stall that run. It checks
  what the previous deploy left live.

## Full-Quality Test Order

Every scheduled or manually dispatched full-quality test path preserves this dependency order:

| Order | Nx target          | Obligation                                                                                 |
| ----- | ------------------ | ------------------------------------------------------------------------------------------ |
| 1     | `test:quick`       | Typecheck/lint where applicable, complete Unit runtime, and all applicable static coverage |
| 2     | `test:integration` | Complete applicable non-networked local-resource suites after Unit/static proof succeeds   |
| 3     | `test:e2e`         | Complete unfiltered public-boundary suites only after applicable Integration succeeds      |

Projects may run in parallel within one ordered layer, but no Integration job may bypass a failed
quick/static predecessor and no E2E job may bypass an applicable failed Integration predecessor.
The non-product workflow applies the same order to libraries and executable tools.
