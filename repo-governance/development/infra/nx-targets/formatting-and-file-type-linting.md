---
description: Explains why formatting and several file-type lint checks run as staged-path registry gates instead of Nx targets, with the path-to-tool tables.
when_to_use: Use when deciding whether a new file-type check belongs in a staged-path registry gate or as an Nx target.
---

# Formatting and File-Type Linting (Registry Gates, Not Nx Targets)

Formatting and several file-type lint checks are **not** Nx targets. They run as
[`repo-config.yml`](../../../../repo-config.yml) registry gates that take a `regular-files` input (existing paths only) — the
staged paths at `pre-commit` and the pull request's changed paths on the `pull-request` surface.
The membership rule: a check belongs in such a gate if and only if it is (a) file-type based
(selected from the handed paths by extension or name) and (b) per-file isolated — its result does
not depend on any other file's content. See the
[Staged-Path Gate Membership Rule](../nx-target-naming/staged-path-gate-membership-rule.md).

**Formatting** — one `mutation` gate, `format-staged`, whose `scripts/format-staged` picks each
path's formatter by extension (no per-project `format` or `format:check` Nx target). At
`pre-commit` Rhino applies the formatted bytes to the index; on the pull-request surface it replays
the formatter and fails if any byte would change:

| Paths                                                          | Formatter                                                       |
| -------------------------------------------------------------- | --------------------------------------------------------------- |
| `*.{md,js,jsx,ts,tsx,mjs,cjs,json,yml,yaml,css,scss,html,sql}` | `prettier --write`                                              |
| `*.rs`                                                         | `rustfmt --edition 2024`                                        |
| `*.fs`                                                         | `fantomas`                                                      |
| `*.py`                                                         | `ruff format --no-cache`                                        |
| `*.go`                                                         | `gofmt -w`                                                      |
| `*.{ex,exs}`                                                   | `scripts/format-elixir.sh` (CWD-aware wrapper for `mix format`) |
| `*.cs`                                                         | `csharpier format`                                              |
| `*.dart`                                                       | `dart format`                                                   |
| `*.java`                                                       | `prettier --write` with `prettier-plugin-java`                  |
| `*.sh`                                                         | `shfmt -w`                                                      |
| `*.tf`                                                         | `tofu fmt`                                                      |
| `*.lua`                                                        | `stylua`                                                        |
| `*.{c,h}`                                                      | `clang-format -i`                                               |
| `BUILD`, `BUILD.bazel`, `*.bzl`                                | `buildifier`                                                    |

The per-project `format` and `format:check` Nx targets are **not standard lifecycle targets** and
**must not be added**. One language uses a wrapper script because its formatter is invoked from a
project root rather than on bare file paths: `mix format` needs the root that resolves
`.formatter.exs`. Every other formatter accepts bare file-path arguments and is invoked directly. To
format a new file type, add its extension and formatter to `scripts/format-staged`; do not add a new
gate or Nx target.

Java has no wrapper and no build-tool formatter. `scripts/format-staged` sends each staged `*.java`
path through the same Prettier call as the other Prettier paths. `.prettierrc.json` loads
`prettier-plugin-java` only for `*.java`, through an `overrides` entry, so the plugin does not also
reformat the Java code fences in Markdown. The `.cs`, `.java`, and `.go` files this repository tracks are
AyoKoding course content under `apps/ayokoding-web/content/`, so `csharpier`, `prettier-plugin-java`, and
`gofmt` keep that content consistently formatted.

**Tool linting** — file-scoped registry gates in `repo-config.yml`, **not** Nx targets:

| Gate         | Selected paths                                                         | Tool                                   |
| ------------ | ---------------------------------------------------------------------- | -------------------------------------- |
| `shellcheck` | `*.sh`, `*.bash`, extensionless files with a shell shebang             | `shellcheck --severity=warning`        |
| `hadolint`   | `Dockerfile`, `Dockerfile.*`, `*.Dockerfile`                           | `hadolint --failure-threshold warning` |
| `actionlint` | every workflow, when a workflow or local composite action path changes | `actionlint`                           |

These are **not** Nx targets. Targets such as `shell:lint`, `dockerfiles:lint`, and `actions:lint`
**must not exist** as Nx targets — the gates run over the changed paths on the pull-request surface, through `scripts/lint-shell`,
`scripts/lint-dockerfiles`, and `scripts/lint-workflows`.

`actionlint` takes `regular-files` too, so a change that only deletes a workflow or a local composite action no longer triggers it; a change that adds or modifies one still does. The gap is recorded in `repo-config.yml` next to the gate.
