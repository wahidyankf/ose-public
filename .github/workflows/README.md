# GitHub Actions workflow map

These workflows continuously check that OSE stays buildable and that its
delivery paths remain healthy. They are here for orientation: product readers
can see how quality is protected, while early engineers can find the workflow
that explains a run they encounter. 🚦

Use the [root README](../../README.md) to run the product locally. Do not
trigger, edit, or copy a workflow as a substitute for the documented local
development path.

## Start with the workflow family

| Family                       | What it does                                                                                         | Where to look                                                                           |
| ---------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Pull-request and main checks | Validates affected workspace quality and environment contracts                                       | `pr-quality-gate.yml`, `validate-env.yml`                                               |
| Dependency audit             | Looks for dependency risk                                                                            | `dependency-vulnerability-audit.yml`                                                    |
| Non-product full quality     | Runs complete library and executable-tool test layers twice daily or on demand                       | `non-product-full-quality.yml`                                                          |
| Website delivery             | Tests each public website before its managed delivery step                                           | `organiclever-www-test-local-deploy-prod.yml` and `_reusable-www-test-local-deploy.yml` |
| VM-served site delivery      | Tests a site twice daily and, only when every test passes, asks the private repository to deploy it  | `ayokoding-web-test-deploy-prod.yml`, `ose-web-test-deploy-prod.yml`                    |
| UI artifacts                 | Builds the web UI artifact when its inputs change                                                    | `web-ui-build-deploy-prod.yml`                                                          |
| Pinned local tools           | Proves the pinned HIPPO and RHINO consumer contracts on Linux and macOS before merge and twice daily | `hippo-consumer-smoke.yml`, `rhino-consumer-smoke.yml`                                  |

The workflow filenames are the authoritative inventory. This map names stable
families rather than maintaining a fragile duplicate list.

## Reading a workflow run

1. Open the run in GitHub and identify the workflow filename and triggering
   event.
2. Read the workflow’s `name`, `on`, permissions, and reusable-workflow call
   before assuming what it changed.
3. For a failed quality check, reproduce the named local command from the
   [development guides](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/README.md).
4. Treat a queued run as a capacity signal first. OSE repositories share a
   limited runner pool; follow the
   [CI monitoring guidance](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/workflow/ci-monitoring.md)
   before changing code or configuration.

## Maintenance boundaries

- Reusable workflows hold shared behaviour; callers provide the product-specific
  inputs.
- Keep secrets in GitHub’s protected configuration. Never copy them into YAML,
  logs, issues, or documentation.
- The VM-served site workflows hold no deploy credential and no `write` permission. Their last job,
  `deploy-request`, runs in the `ayokoding-prod-dispatch` environment (`main` only) and sends the tested commit and
  run id to the private repository, which decides whether to deploy. While that environment's secret is absent the job
  sends nothing. Their jobs are their own, not a reusable workflow, and their `quick`, `integration` and `e2e` job
  names are a contract with the private repository.
- A workflow can run scheduled or managed delivery work; that does not make it
  the local onboarding route.
- Follow the [CI conventions](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/infra/ci-conventions.md)
  and [workflow naming convention](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/infra/github-actions-workflow-naming.md)
  when changing automation.

## Related guides

- [Composite Actions](../actions/README.md) — shared toolchain setup
- [CI/CD reference](../../docs/reference/system-architecture/ci-cd.md) — how
  quality and delivery fit together
- [Repository validation](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/quality/repository-validation.md)
  — local checks and their purpose
