---
title: "Gate Inventory"
description: Every gate id of the repo-config registry with its surface, scope, command and test location, the workflow jobs that run them, and the security checks' status
category: reference
tags: [gates, quality, security, ci]
created: 2026-11-22
---

# Gate Inventory

This page lists each gate id of the `gates` section of [`repo-config.yml`](../../repo-config.yml). That file is the only
declaration: `./rhino gate list --output text` prints the surfaces, and this page must agree with it. Each gate id has one
row. A change to a gate updates its row in the same change. The contract is the test and gate contract in
[`repo-governance/development/quality/checks/test-and-gate-contract.md`](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/quality/checks/test-and-gate-contract.md).

## Registry Checks

A surface is where the registry runs a check. `pre-commit`, `commit-msg`, and `pre-push` are the Husky hooks, and
`pull-request` is `pr-quality-gate.yml`. The scope is what the check reads: `global` is the whole repository, `changed
files` is the paths the change touches, and `the range` is the commits of the pull request or push. "none here" in the
test location means this repository keeps no test of that check; the check's rules are its configuration.

| Gate id                        | Surface                  | Scope         | Command                                                            | Test location                                                      |
| ------------------------------ | ------------------------ | ------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `public-safety-tree`           | pull-request             | global        | `bash scripts/public-safety/check.sh`                              | see the test location column notes                                 |
| `public-safety-commit-message` | pull-request             | the range     | `check-commit-message over the range messages`                     | see the test location column notes                                 |
| `commit-message`               | commit-msg, pull-request | the range     | `bash scripts/check-commit-message.sh`                             | see the test location column notes                                 |
| `commit-range-message`         | pull-request             | the range     | `bash scripts/check-commit-range.sh`                               | see the test location column notes                                 |
| `public-safety-range`          | pre-push, pull-request   | the range     | `bash scripts/public-safety/check.sh`                              | see the test location column notes                                 |
| `tracked-paths`                | pre-commit, pull-request | global        | `bash scripts/check-tracked-paths.sh`                              | see the test location column notes                                 |
| `machine-local-tooling`        | pull-request             | global        | `bash scripts/check-tracked-paths.test.sh`                         | see the test location column notes                                 |
| `scheduled-workflow-contracts` | pull-request             | global        | `node --test (three scheduled-workflow suites)`                    | the three scheduled-workflow suites it runs                        |
| `format-staged`                | pre-commit, pull-request | changed files | `./scripts/format-staged staged.paths`                             | see the test location column notes                                 |
| `repo-config`                  | pull-request             | global        | `./rhino repo-config validate`                                     | see the test location column notes                                 |
| `env-validate`                 | pull-request             | global        | `./rhino env validate`                                             | see the test location column notes                                 |
| `js-toolchain`                 | pull-request             | global        | `node scripts/check-js-toolchain.mjs`                              | see the test location column notes                                 |
| `js-toolchain-tests`           | pull-request             | global        | `node --test scripts/check-js-toolchain.test.mjs`                  | see the test location column notes                                 |
| `gate-contract-tests`          | pull-request             | global        | `node --test scripts/lint-gates.test.mjs`                          | scripts/lint-gates.test.mjs                                        |
| `oxfmt-safe-tests`             | pull-request             | global        | `node --test (oxfmt-safe suites), then python3 -I -B test`         | scripts/oxfmt-safe-*.test.mjs, scripts/test_oxfmt_safe_exchange.py |
| `js-lint`                      | pull-request             | global        | `pnpm exec oxlint --deny-warnings --type-aware (repository)`       | see the test location column notes                                 |
| `js-typecheck`                 | pull-request             | global        | `pnpm exec tsc -p tsconfig.scripts.json --pretty false`            | see the test location column notes                                 |
| `js-audit`                     | pull-request             | global        | `pnpm audit --audit-level=low`                                     | see the test location column notes                                 |
| `js-project-typecheck`         | pull-request             | global        | `pnpm exec nx run-many -t typecheck (ten projects)`                | see the test location column notes                                 |
| `js-ose-www-typecheck`         | pull-request             | global        | `pnpm exec nx run ose-www:typecheck:js`                            | see the test location column notes                                 |
| `markdownlint`                 | pull-request             | global        | `pnpm exec markdownlint-cli2 **/*.md`                              | see the test location column notes                                 |
| `md-mermaid`                   | pull-request             | changed files | `./scripts/validate-mermaid-files (changed files)`                 | see the test location column notes                                 |
| `md-mermaid-repository`        | pull-request             | changed files | `./rhino md mermaid validate`                                      | see the test location column notes                                 |
| `md-readme-index`              | pull-request             | global        | `./rhino md readme-index validate`                                 | see the test location column notes                                 |
| `md-internal-link`             | pull-request             | global        | `./rhino md internal-link validate`                                | see the test location column notes                                 |
| `word-budget`                  | pull-request             | global        | `./rhino governance word-budget validate`                          | see the test location column notes                                 |
| `shellcheck`                   | pull-request             | changed files | `./scripts/lint-shell staged.paths`                                | see the test location column notes                                 |
| `hadolint`                     | pull-request             | changed files | `./scripts/lint-dockerfiles staged.paths`                          | see the test location column notes                                 |
| `actionlint`                   | pull-request             | changed files | `./scripts/lint-workflows staged.paths`                            | see the test location column notes                                 |
| `md-heading-hierarchy`         | pull-request             | global        | `./rhino md heading-hierarchy validate`                            | see the test location column notes                                 |
| `md-naming`                    | pull-request             | global        | `./rhino md naming validate`                                       | see the test location column notes                                 |
| `md-frontmatter`               | pull-request             | global        | `./rhino md frontmatter validate`                                  | see the test location column notes                                 |
| `convention-emoji`             | pull-request             | global        | `./rhino convention emoji validate`                                | see the test location column notes                                 |
| `formatter-versions`           | pull-request             | global        | `node scripts/check-formatter-versions.mjs`                        | see the test location column notes                                 |
| `python-format`                | pull-request             | global        | `uv run ruff format --check scripts`                               | see the test location column notes                                 |
| `python-lint`                  | pull-request             | global        | `uv run ruff check scripts`                                        | see the test location column notes                                 |
| `python-security-lint`         | pull-request             | global        | `uv run ruff check --select S scripts`                             | see the test location column notes                                 |
| `python-typecheck`             | pull-request             | global        | `uv run pyright`                                                   | see the test location column notes                                 |
| `python-tests`                 | pull-request             | global        | `uv run coverage run -m pytest; uv run coverage report`            | scripts/test_*.py (collected by pytest)                            |
| `pip-audit`                    | pull-request             | global        | `uv export --locked \| uv run pip-audit --require-hashes --strict` | see the test location column notes                                 |
| `semgrep-rules-test`           | pull-request             | global        | `uv run semgrep --test (rules against tests)`                      | scripts/security-scanners/semgrep/tests                            |
| `semgrep`                      | pull-request             | global        | `uv run semgrep scan --config rules --error .`                     | see the test location column notes                                 |
| `go-vulncheck`                 | pull-request             | global        | `go tool govulncheck ./... (apps/ayokoding-www)`                   | see the test location column notes                                 |
| `go-gosec`                     | pull-request             | global        | `go tool golangci-lint --enable-only=gosec (apps/ayokoding-www)`   | see the test location column notes                                 |
| `mix-hex-audit`                | pull-request             | global        | `mix hex.audit (apps/ose-www)`                                     | see the test location column notes                                 |
| `mix-deps-audit`               | pull-request             | global        | `mix deps.audit (apps/ose-www, one advisory ignored)`              | see the test location column notes                                 |
| `sobelow`                      | pull-request             | global        | `mix sobelow --exit Low --skip (apps/ose-www)`                     | see the test location column notes                                 |
| `behaviour-coverage`           | pull-request             | global        | `./rhino behaviour coverage validate`                              | specs corpus; unit tests under apps/*/tests                        |

## Pull-Request Jobs

The `repository-policy` job replays every pull-request entry above except `behaviour-coverage` and `env-validate`, in
declaration order, from one list in `pr-quality-gate.yml`. The `gate-contract-tests` entry runs the contract test `lint-gates.test.mjs`, which fails when that list
drifts from the registry. The other jobs run the two entries they own, the Nx lanes, and the image and consumer checks.

| Job                                                                                    | Runs                                                                                 | Failure handling                                                                                        |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `detect`                                                                               | the affected projects, by language lane                                              | fails the aggregate; a language lane never starts without it                                            |
| `repository-policy`                                                                    | the 46 registry entries listed in its workflow                                       | a failed entry fails the job and the aggregate                                                          |
| `behaviour-coverage`                                                                   | the `behaviour-coverage` entry, over the whole specs corpus                          | fails the aggregate                                                                                     |
| `validate-env`                                                                         | the `env-validate` entry, from `validate-env.yml` (reusable, also on push to `main`) | fails the aggregate                                                                                     |
| `hippo-consumer-smoke`                                                                 | `hippo-consumer-smoke.yml` (reusable) on Ubuntu and macOS                            | fails the aggregate                                                                                     |
| `rhino-consumer-smoke`                                                                 | `rhino-consumer-smoke.yml` (reusable) on Ubuntu and macOS                            | fails the aggregate                                                                                     |
| `typescript`, `flutter`, `go`, `elixir`, `python`                                      | `nx affected -t typecheck,lint,test:quick` for the lane                              | fails the aggregate; a lane with no affected project reports success                                    |
| `typescript-integration`, `go-integration`, `elixir-integration`, `python-integration` | `nx affected -t test:integration` for the lane                                       | fails the aggregate                                                                                     |
| `organiclever-image-amd64`                                                             | `verify-organiclever-image.sh` on changed image inputs                               | fails the aggregate                                                                                     |
| `quality-gate`                                                                         | the aggregate check name the ruleset requires                                        | passes only when every needed job finished `success`; `skipped`, `cancelled`, and `failure` all fail it |

The OrganicLever image job checks its input paths against the pull request base. When affected, it verifies a native Linux
AMD64 runner, builds the image locally, checks ports 3200 and 3320, and scans the image for vulnerabilities at every
severity, unfixed findings included. It honours only the dated waivers in [security waivers](security-waivers.md). The
image stays on the runner. The job succeeds without a build when its inputs are unchanged.

## Owners and Failure Handling

These checks run outside the registry rows above, or run on a schedule. Owner is the maintainer group of this repository.

| Check                                       | Owner                  | Scope                                                                 | Failure handling                                                                                                                    |
| ------------------------------------------- | ---------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `js-audit` (gate)                           | repository maintainers | every lockfile package, on each pull request                          | blocks the pull request; a finding with no fix needs a dated entry in [security waivers](security-waivers.md)                       |
| `dependency-vulnerability-audit` (workflow) | repository maintainers | `deps:audit` of every project, nightly                                | fails the scheduled run and raises it to the maintainers; it does not block a pull request, and the fix is a bump or a dated waiver |
| `hippo-consumer-smoke` (workflow)           | repository maintainers | the pinned HIPPO bootstrap and consumer contract, on Ubuntu and macOS | blocks the pull request through `quality-gate`; the schedule reruns it twice daily from an empty cache                              |
| `rhino-consumer-smoke` (workflow)           | repository maintainers | the pinned RHINO bootstrap and consumer contract, on Ubuntu and macOS | blocks the pull request through `quality-gate`; the schedule reruns it twice daily from an empty cache                              |

## Security Checks

Each security check is marked `adopted` (run as declared), `adapted` (run with a narrower or local configuration, with the
reason beside it), or `not applicable` (with the reason).

| Check                                        | Status         | Where                             | Reason                                                                                           |
| -------------------------------------------- | -------------- | --------------------------------- | ------------------------------------------------------------------------------------------------ |
| Semgrep, JavaScript and TypeScript           | adapted        | `semgrep`, `semgrep-rules-test`   | local rules under `scripts/security-scanners/semgrep`; the narrowed rule scope is recorded there |
| Ruff S rules, Python                         | adopted        | `python-security-lint`            | the S rules of the pinned Ruff                                                                   |
| pip-audit, Python dependencies               | adopted        | `pip-audit`                       | every locked pin, against the advisory database                                                  |
| pnpm audit, JavaScript dependencies          | adopted        | `js-audit`                        | the lockfile, at low severity and above                                                          |
| govulncheck, Go dependencies                 | adopted        | `go-vulncheck`                    | reachable known vulnerabilities of the module                                                    |
| gosec, Go                                    | adopted        | `go-gosec`                        | through the pinned golangci-lint, with the module's own exclusions                               |
| `mix hex.audit` and `mix deps.audit`, Elixir | adopted        | `mix-hex-audit`, `mix-deps-audit` | retired packages, and advisories with one dated ignore                                           |
| Sobelow, Phoenix                             | adopted        | `sobelow`                         | every finding fails unless a `# sobelow_skip` comment or `.sobelow-conf` accepts it              |
| Trivy configuration scan                     | not applicable | none                              | no infrastructure tree is in this step; the scan belongs with the infrastructure gates           |

Performance: load testing: not applicable yet. The pull-request surface runs no service that a load target would measure,
and no deployed service has a load budget yet, so no gate runs one.

## Test Level Placement

| Level       | Where the tests sit                                                                       |
| ----------- | ----------------------------------------------------------------------------------------- |
| unit        | `tests/unit` of an app or library, and the BDD unit adapters; hermetic, no I/O            |
| integration | `tests/integration`, `tests/bdd-integration`, and the `*-e2e` homes run on the machine    |
| e2e         | the `*-e2e` homes against a deployed environment, `libs/*/tests/e2e`, scheduled workflows |

The behaviour corpus under `specs/` is checked by `./rhino behaviour coverage validate` (the `behaviour-coverage` gate, in
its own pull-request job): every scenario has a unit `@scenario` reference and an integration and an e2e reference or a
valid exemption with a reach reason.

## Exempt Layers and Infeasible Network Denial

| Item                           | Reason                                                              |
| ------------------------------ | ------------------------------------------------------------------- |
| e2e of `ayokoding-www-fe-e2e`  | no deployed variant exists; its integration target runs the suite   |
| e2e of `ayokoding-www-be-e2e`  | no deployed variant exists; its test:e2e target runs the suite      |
| network denial in `test:quick` | recorded per project in the hermetic proof until the host allows it |
