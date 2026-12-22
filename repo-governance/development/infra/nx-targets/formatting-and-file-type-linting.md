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

| Paths                                                      | Formatter                                                       |
| ---------------------------------------------------------- | --------------------------------------------------------------- |
| `*.{md,js,jsx,ts,tsx,mjs,cjs,json,yml,yaml,css,scss,html}` | `oxfmt`                                                         |
| `*.sql`                                                    | pinned native SQL formatter                                     |
| `*.rs`                                                     | `rustfmt --edition 2024`                                        |
| `*.py`                                                     | `ruff format --no-cache`                                        |
| `*.go`                                                     | `gofmt -w`                                                      |
| `*.{ex,exs}`                                               | `scripts/format-elixir.sh` (CWD-aware wrapper for `mix format`) |
| `*.dart`                                                   | `dart format`                                                   |
| `*.java`                                                   | pinned `google-java-format` 2.0.0                               |
| `*.sh`                                                     | `shfmt -w`                                                      |
| `*.tf`                                                     | `tofu fmt`                                                      |
| `*.lua`                                                    | `stylua`                                                        |
| `*.{c,h}`                                                  | `clang-format -i`                                               |
| `BUILD`, `BUILD.bazel`, `*.bzl`                            | `buildifier`                                                    |

The per-project `format` and `format:check` Nx targets are **not standard lifecycle targets** and
**must not be added**. One language uses a wrapper script because its formatter is invoked from a
project root rather than on bare file paths: `mix format` needs the root that resolves
`.formatter.exs`. Every other formatter accepts bare file-path arguments and is invoked directly. To
format a new file type, add its extension and formatter to `scripts/format-staged`; do not add a new
gate or Nx target.

The Java route uses `google-java-format` 2.0.0 with Guava 33.8.0-jre and Error Prone annotations 2.52.0.
The [installer](../../../../scripts/install-google-java-format.py) builds the pinned composition. SQL uses its own
pinned native formatter.
Preserve the staged-path formatter coverage for all existing language extensions. Confirm the selected
formatter supports each routed extension and runs without changing unrelated paths. Keep the AyoKoding
teaching artifacts unchanged during this toolchain migration, including their Java and SQL examples.
The operational gate continues to route supported changed files to their applicable formatter.

The pull-request surface also runs the oxfmt check required by the
[JavaScript Toolchain Convention](../../../conventions/structure/javascript-toolchain.md). This check does
not write files.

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
