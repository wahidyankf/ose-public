---
description: The canonical workflow-file set established by the standardize-github-actions-pipeline-naming plan, organized by tier.
when_to_use: Use when checking whether a workflow filename already exists in the canonical set, or when adding a new filename to it.
---

# Target File Set

The workflow files that the `standardize-github-actions-pipeline-naming` plan establishes as the
canonical set, organized by tier:

## Reusable workflows (`_reusable-` prefix)

| Filename                                   | Purpose                                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `_reusable-www-test-local-deploy.yml`      | Shared job graph for www-tier: lint → unit → specs-coverage → integration → e2e → deploy (prod branch) |
| `_reusable-app-test-local-deploy-stag.yml` | Shared job graph for app-tier local test + dual-branch staging deploy (web + be)                       |
| `_reusable-app-test-stag.yml`              | Shared staging e2e job: runs fe-e2e against deployed staging URL; stops on pass                        |
| `_reusable-be-build-deploy.yml`            | Shared GHCR build+push job for non-Vercel backends; inputs: `be-project`, `image-name`, `environment`  |

## www tier — callers of `_reusable-www-test-local-deploy.yml`

| Filename                                      | Domain             | Deploys to              |
| --------------------------------------------- | ------------------ | ----------------------- |
| `organiclever-www-test-local-deploy-prod.yml` | `organiclever-www` | `prod-organiclever-www` |

## VM-served site workflows — own jobs, deploy by dispatch

Their shape rules are in [Scheduled Test-and-Request Workflows](../ci-conventions/github-actions-reusable-workflows-and-cron-scheduling.md#scheduled-test-and-request-workflows).

| Filename                             | Domain          | Purpose                                                                                                 |
| ------------------------------------ | --------------- | ------------------------------------------------------------------------------------------------------- |
| `ayokoding-web-test-deploy-prod.yml` | `ayokoding-web` | Twice daily: test the Go site in order, then request its verified VM deploy from the private repository |
| `ose-web-test-deploy-prod.yml`       | `ose-web`       | Twice daily, one hour later: the same order and request for the Phoenix site                            |

## Library deploy workflows

| Filename                       | Domain   | Purpose                                                                                |
| ------------------------------ | -------- | -------------------------------------------------------------------------------------- |
| `web-ui-build-deploy-prod.yml` | `web-ui` | Daily/on-demand: build Storybook and force-push `prod-web-ui` only when inputs changed |

## Cross-cutting workflows

| Filename                             | Domain       | Purpose                                                                        |
| ------------------------------------ | ------------ | ------------------------------------------------------------------------------ |
| `dependency-vulnerability-audit.yml` | `dependency` | Scheduled dependency-vulnerability audit, outside registry gate surfaces       |
| `pr-quality-gate.yml`                | `pr`         | PR gate: typecheck, lint, and test:quick, which owns Unit plus static coverage |
| `validate-env.yml`                   | `validate`   | `.env.example` contract check (`./rhino env validate`)                         |

That lookup is **unenforced by decision**: the README-index validator checks only that declared
documentation trees carry a README linking every direct child, not this table, and no check reads
`.github/workflows/` against it.

Workflows the set above omits are a separate backlog item; adding one
here is not a licence to backfill them in an unrelated change.
