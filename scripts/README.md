---
title: "Repository Shell Scripts"
description: The formatter entry point and wrapper scripts that the gate registry invokes, why each wrapper cannot be replaced by a direct CLI call, and the adopted public-safety gate
when_to_use: Read this before adding a script here, or when tracing which gate invokes one of these wrappers.
---

# Repository Shell Scripts

Wrapper scripts invoked by entries in [`repo-config.yml`](../repo-config.yml)'s `gates:`
registry. Every file here exists because the underlying tool cannot be called directly with
the file paths a gate hands it — a wrapper that merely renames a working command does not
belong here.

- [`format-staged`](./format-staged) — The `format-staged` gate's command. Rhino hands it the
  staged (pre-commit) or changed (pull-request) paths, and it picks each path's formatter by
  extension; see
  [Formatting and File-Type Linting](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/infra/nx-targets/formatting-and-file-type-linting.md).
- [`format-elixir.sh`](./format-elixir.sh) — Runs `mix format` from the nearest `mix.exs`
  ancestor of each file. Use when formatting or checking `*.{ex,exs}`; `mix format` resolves
  `.formatter.exs` and `import_deps` relative to the current directory, so it must `cd` into
  the project root, while `format-staged` passes paths relative to the monorepo root. Pass
  `--check` for the non-mutating form.
- [`check-exemption-proofs.mjs`](./check-exemption-proofs.mjs) — The `exemption-proof` gate. It checks that every
  `# Exemption(<level>): ...; alternative-proof: ...` line names a test that exists at that level, and that the e2e
  reasons in `specs/e2e-exemption-reasons.tsv` match the features.
- [`check-script-coverage.mjs`](./check-script-coverage.mjs) — The per-script check of the `scripts-coverage` gate. It
  fails when a tracked `scripts/*.mjs` production file is absent from the Node coverage report, or has under 99
  percent of its lines, branches, or functions covered.
- [`source-scan.mjs`](./source-scan.mjs) — Not a gate. `check-exemption-proofs.mjs` imports it to tell test code from
  comments, strings, and regex literals.
- [`entry-point.mjs`](./entry-point.mjs) — Not a gate. The checkers above and `check-js-toolchain.mjs` import it to run
  their command line only when node started them, through a symlink or not.
- [`vercel-toolchain.sh`](./vercel-toolchain.sh) — Verifies the pinned mise release and runs the frozen install,
  OrganicLever build, or Web UI Storybook build with the pinned Node.js and pnpm versions.

The `js-toolchain` gate runs `scripts/check-js-toolchain.mjs`; its regression tests run in the `scripts-coverage` gate,
which runs every Node test under `scripts/` with a coverage floor.

## The lint gate wrappers

Rhino hands a lint gate every staged or changed path, so each wrapper selects its own file type
before calling the tool; the tool itself cannot be pointed at an arbitrary path list.

- [`lint-shell`](./lint-shell) — Runs `shellcheck --severity=warning` over `*.sh`, `*.bash`, and
  extensionless files whose shebang names `sh`, `bash`, `dash`, or `ksh`. Use when tracing the
  `shellcheck` gate.
- [`lint-dockerfiles`](./lint-dockerfiles) — Runs `hadolint --failure-threshold warning` over
  `Dockerfile`, `Dockerfile.*`, and `*.Dockerfile` paths. Use when tracing the `hadolint` gate.
- [`lint-workflows`](./lint-workflows) — Runs `actionlint` over every workflow when any workflow
  or local composite action path changed, because a caller can break against an unchanged file.
  Use when tracing the `actionlint` gate.

`lint-gates.test.mjs` proves each selector in both directions and runs in the `scripts-coverage` gate and in
`pnpm run test:validators`.

## The public-safety gate

[`public-safety/`](./public-safety/README.md) is not a wrapper. It is the outbound public-safety gate, copied byte for
byte from the [ose-rules](https://github.com/wahidyankf/ose-rules) catalog at published `main` commit
`0d38b3e387b0d73e4bff3b8ccafabab6bbce8ccd`. This repository owns the copy and takes a later version only by explicit
copy from a resolved full `main` commit; its history-aware range screen was ported from commit
`a1f06093d3bf18f18d84feb99227d87946575b4a`. Its README says what it screens, what it prohibits, and how to run its tests.

## Which gates invoke these

| Gate id         | Command                                                      | Surface                                     |
| --------------- | ------------------------------------------------------------ | ------------------------------------------- |
| `format-staged` | `scripts/format-staged` (calls the Elixir formatter wrapper) | pre-commit (staged), pull-request (changed) |

At pre-commit Rhino applies the formatted bytes to the index; on the pull-request surface it
replays `format-staged` and fails on any change, so no separate verify gate exists.

`format-staged` skips the teaching corpus under `apps/ayokoding-www/content/**` to preserve the original bytes.
Operational JavaScript, TypeScript, Markdown and supported web formats use Oxfmt through the checked-in safe wrapper.
SQL uses the locked `sql-formatter` package.
The staged gate retains the other existing language formatters.

## Adding a script here

Every other formatter in the map accepts bare file-path arguments and is called directly by
`scripts/format-staged` — see
[Formatting and File-Type Linting](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/infra/nx-targets/formatting-and-file-type-linting.md)
for the canonical `extension → formatter` map. Add a wrapper only when the tool itself makes the
direct call impossible, and say why in a comment at the top of the script, as both files here
do. Scripts are formatted by `shfmt` at pre-commit and linted by `shellcheck --severity=warning` on the
pull-request surface.
