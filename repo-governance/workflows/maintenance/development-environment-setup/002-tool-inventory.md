---
description: "Table of every toolchain ./rhino toolchain validate probes, as declared under repo-config.yml toolchains, with the phase or manager that installs each."
when_to_use: "Use as a quick reference for which tools pnpm run doctor checks, where a version is pinned, or which manager installs a reported tool."
---

# Tool Inventory

`pnpm run doctor` runs `./rhino toolchain validate`, which probes exactly the entries under
`toolchains.entries` in `repo-config.yml`, in declaration order. There is no built-in inventory and
no scope flag: the declaration is the whole set, and every entry is `required`, so a tool that is
missing or whose probe fails is a finding. No entry declares a `version` constraint, so doctor
proves presence only; the pins below are enforced by the named manager or project, not by doctor.
No entry declares a provision vector either, so `./rhino toolchain provision --apply` installs
nothing here — install a reported tool through the phase or manager listed, then run doctor again.

| #   | Tool           | Needed by                                       | Pinned by                         | Install                     |
| --- | -------------- | ----------------------------------------------- | --------------------------------- | --------------------------- |
| 1   | git            | everything                                      | —                                 | Phase 2                     |
| 2   | mise           | Node.js pinning                                 | 2026.12.6                         | Phase 3                     |
| 3   | node           | Nx, hooks, TypeScript projects                  | `.mise.toml`                      | Phase 3                     |
| 4   | pnpm           | dependency install, `pnpm exec`                 | `.mise.toml` and `package.json`   | Phase 3                     |
| 5   | go             | Go projects, `gofmt` in `format-staged`         | CI `setup-go` input               | Phase 4                     |
| 6   | golangci-lint  | Go project lint                                 | CI `setup-go` input               | Phase 4                     |
| 7   | java           | `openapi-generator-cli` (`codegen` targets)     | —                                 | SDKMAN or a JDK package     |
| 8   | podman         | dev stacks, E2E, container builds               | Ubuntu `setup-podman`; macOS none | Phase 2                     |
| 9   | podman-compose | dev stacks, E2E, container builds               | `1.6.0` (Phase 2 pipx)            | Phase 2                     |
| 10  | jq             | hooks, CI scripts                               | —                                 | Phase 2                     |
| 11  | bash           | every gate script                               | —                                 | Phase 2 (ships with the OS) |
| 12  | curl           | cold-cache `./rhino`, `./hippo`, safety scanner | —                                 | Phase 2 (ships with the OS) |
| 13  | rustfmt        | `format-staged` (`*.rs`)                        | —                                 | Phase 7                     |
| 14  | ruff           | `format-staged` (`*.py`)                        | —                                 | Phase 6                     |
| 15  | mix            | `format-staged` (`*.ex`, `*.exs`)               | —                                 | Phase 8                     |
| 16  | dart           | `format-staged` (`*.dart`)                      | `.fvmrc`                          | Phase 10                    |
| 17  | shfmt          | `format-staged` (`*.sh`)                        | CI `setup-go` input               | Phase 2                     |
| 18  | tofu           | `format-staged` (`*.tf`)                        | —                                 | Phase 2                     |
| 19  | clang-format   | `format-staged` (`*.c`, `*.h`)                  | —                                 | Phase 2                     |
| 20  | shellcheck     | `shellcheck` gate; `actionlint` `run:` checks   | CI `setup-lint-tools` input       | Phase 2                     |
| 21  | hadolint       | `hadolint` gate                                 | CI `setup-lint-tools` input       | Phase 2                     |
| 22  | actionlint     | `actionlint` gate                               | CI `setup-lint-tools` input       | Phase 2                     |

The Java and SQL formatting routes use native formatters with exact pins in the applicable toolchain
and gate declarations. Verify the declared commands against the actual tool inventory before delivery.

## Deliberately not declared

The [cross-language lint-strictness policy](../../../development/quality/cross-language-lint-strictness/policy.md)
exempts some binaries the gates call, and `repo-config.yml` records the same list beside the
declaration: `oxfmt`, `oxlint`, `oxlint-tsgolint`, `typescript`, `markdownlint-cli2`, `stylua`, and `buildifier` come from the pnpm lockfile
through the guarded `pnpm install --frozen-lockfile`; `gofmt` ships with `go`; the public-safety scanner downloads and verifies
its own pinned release; and base utilities (`awk`, `sed`, `tar`, `shasum`) are assumed.

Playwright browsers are installed by Phase 12 and are not a doctor probe.

## Adding a tool

Declare it in the same change that adds the gate or project needing it, as an entry with `id`,
`executable`, a non-empty `probe` argv that exits 0, and `required: true`; `./rhino repo-config
validate` checks the shape. Add a `provision` vector only when a non-interactive, idempotent install
command exists for each platform, because `provision --apply` refuses when any entry that declares
provisioning lacks a vector for the current platform.
