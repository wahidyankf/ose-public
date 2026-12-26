---
title: "Stack Adoption"
description: Each language the repository uses, its pinned tools, the gates that run them, and every deviation from the shared standards with its reason
category: reference
tags: [stack, languages, gates, pins, deviations]
created: 2026-12-26
---

# Stack Adoption

This record lists the languages of the repository, the tools each one pins, the gates that run them, and each deviation
from the shared standards. A deviation has a date and a reason. The pins are the ones the repository's files declare:
`.mise.toml`, the setup actions under `.github/actions/`, and each project's manifest. The gate ids are the rows of the
[gate inventory](gate-inventory.md). The dated dependency waivers are in [security waivers](security-waivers.md).

## Pins by Language

| Language               | Where                                            | Tool               | Pin                                                             | Gates                                                  |
| ---------------------- | ------------------------------------------------ | ------------------ | --------------------------------------------------------------- | ------------------------------------------------------ |
| Go                     | `apps/ayokoding-www`                             | Go toolchain       | 1.27.5 (`.mise.toml`, `setup-go`)                               | `go-vulncheck`, `go-gosec`, Nx `lint` and `typecheck`  |
| Go                     | `apps/ayokoding-www`                             | golangci-lint      | v2.16.0 (`go` tool directive)                                   | `go-gosec`, Nx `lint`                                  |
| Go                     | `apps/ayokoding-www`                             | govulncheck        | v1.9.0 (`go` tool directive)                                    | `go-vulncheck`                                         |
| Go                     | `apps/ayokoding-www`                             | golang.org/x/tools | v0.54.0                                                         | Nx `lint` (goimports)                                  |
| Go                     | `apps/ayokoding-www`                             | shfmt              | v3.13.1 (`setup-go`)                                            | `format-staged`                                        |
| TypeScript, JavaScript | repository                                       | Node.js            | 24.24.0 (`.mise.toml`)                                          | every JavaScript gate                                  |
| TypeScript, JavaScript | repository                                       | pnpm               | 12.29.0 (`packageManager`)                                      | every JavaScript gate                                  |
| TypeScript, JavaScript | repository                                       | TypeScript         | 7.0.2                                                           | `js-typecheck`, `js-project-typecheck`                 |
| TypeScript, JavaScript | repository                                       | oxlint             | 1.97.0                                                          | `js-lint`                                              |
| TypeScript, JavaScript | repository                                       | oxfmt              | 0.82.0                                                          | `format-staged`, `format-check`                        |
| TypeScript, JavaScript | repository                                       | markdownlint-cli2  | 0.21.0                                                          | `markdownlint`                                         |
| TypeScript, JavaScript | e2e and library packages                         | @playwright/test   | 1.66.1 (see deviations)                                         | Nx `test:integration`                                  |
| TypeScript, JavaScript | repository                                       | Semgrep            | 1.189.0 (`pyproject.toml`)                                      | `semgrep`, `semgrep-rules-test`                        |
| Elixir                 | `apps/ose-www`                                   | Elixir             | 1.20.5 (`.mise.toml`, `setup-elixir`)                           | Nx `lint`, `typecheck`                                 |
| Elixir                 | `apps/ose-www`                                   | Erlang/OTP         | 29.2 (`.mise.toml`, `setup-elixir`)                             | the same                                               |
| Elixir                 | `apps/ose-www`                                   | Sobelow            | 0.16.0 (`mix.exs`)                                              | `sobelow`                                              |
| Elixir                 | `apps/ose-www`                                   | dialyxir           | 1.4.9 (`mix.exs`)                                               | Nx `typecheck`                                         |
| Python                 | `scripts/`                                       | Python             | 3.14.11 (`.mise.toml`, `setup-python`)                          | every Python gate                                      |
| Python                 | `scripts/`                                       | uv                 | 0.13.1 (`setup-python`, digest-checked)                         | every Python gate                                      |
| Python                 | `scripts/`                                       | Ruff               | 0.17.6 (`pyproject.toml`, digest-checked in `setup-lint-tools`) | `python-format`, `python-lint`, `python-security-lint` |
| Python                 | `scripts/`                                       | Pyright            | 1.1.414                                                         | `python-typecheck`                                     |
| Python                 | `scripts/`                                       | pytest             | 9.2.0                                                           | `python-tests`                                         |
| Python                 | `scripts/`                                       | coverage           | 7.18.0                                                          | `python-tests` (floor 99 percent)                      |
| Python                 | `scripts/`                                       | pip-audit          | 2.10.1                                                          | `pip-audit`                                            |
| Shell                  | `scripts/`, `.github/scripts/`, `apps/*/scripts` | shellcheck         | 0.11.0 (`.mise.toml`, `setup-lint-tools`)                       | `shellcheck`                                           |
| Shell                  | the same                                         | actionlint         | v1.7.12 (`setup-lint-tools`)                                    | `actionlint`                                           |
| Dockerfiles            | the repository                                   | hadolint           | v2.15.1 (`setup-lint-tools`)                                    | `hadolint`                                             |
| OpenTofu               | `infra/`                                         | tofu               | v1.13.1 (`setup-lint-tools`)                                    | `format-staged`                                        |
| Rust                   | `setup-rust`                                     | Rust toolchain     | 1.99.1 (rustfmt only)                                           | `format-staged`                                        |
| Dart                   | none                                             | Flutter            | 3.41.5 (`.fvmrc`)                                               | the flutter lane, when a Dart project is affected      |

## Deviations

Each deviation is dated 2026-12-26, the date this record was adopted.

- **Go linters disabled in `apps/ayokoding-www/.golangci.yml`.** The file enables every linter, then disables
  `wsl_v5`, `lll`, `nlreturn`, `noinlineerr`, `funcorder`, and `tagliatelle`. Reasons, as the file states them:
  blank-line cuddling is style churn, and gofumpt owns whitespace (`wsl_v5`); gofmt does not wrap lines (`lll`); the
  rule has no signal (`nlreturn`); an inline error check keeps the error in its smallest scope (`noinlineerr`);
  methods are ordered by flow (`funcorder`); JSON names are wire contracts (`tagliatelle`). The deprecated
  `exhaustruct`, `gomodguard`, and `wsl` are disabled in favour of their successors. These are existing
  organisation-wide disables; this record adds none.
- **Playwright 1.66.1.** The e2e and library packages pin this release. It was released on 2026-12-17, nine days
  before this review, so it is younger than the 14-day rule for a new or bumped dependency. This step does not bump
  it. Its browser roll carries the Chromium fix for CVE-2026-155242, which the register records in [security
  waivers](security-waivers.md).
- **The long-lived production deploy branches.** The `prod-*` branches named in [web sites](web-sites.md) are deploy
  targets that the production workflows read, so they stay as long-lived branches. This departs from the trunk-only
  rule for `main`. Nothing is committed to them by hand.
- **Dart.** No Dart project exists in the repository; the Dart files are course content. The flutter lane stays
  declared, and it runs only when a project tagged `lang:dart` is affected.
- **React peer range in `libs/ts-web-ui`.** Its `peerDependencies` declare `react` and `react-dom` as
  `^19.0.0`, the one ranged version left. A peer range states which versions a consumer may bring; the exact version
  installed is pinned by each app and the lockfile.
- **Hold libraries.** The FUNCTIONAL-HOLD dependency entries and the hold libraries of the plan are left to later
  steps of WKFP-GEN-PP-2026-0001. This record does not list them.
- **Dependency waivers.** The pins younger than 60 days, and the resolver overrides that carry CVE fixes past the
  Semgrep pins, are dated waivers in [security waivers](security-waivers.md) (revisit 2027-03-26).
