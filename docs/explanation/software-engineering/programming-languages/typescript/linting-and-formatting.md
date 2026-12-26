---
title: "TypeScript Linting and Formatting"
description: Code quality with type-aware oxlint, oxfmt and TypeScript
category: explanation
subcategory: prog-lang
tags:
  - typescript
  - oxlint
  - oxfmt
  - code-quality
  - formatting
  - linting
related:
  - ./best-practices.md
  - ./test-driven-development.md
principles:
  - automation-over-manual
  - explicit-over-implicit
---

# TypeScript Linting and Formatting

**Quick Reference**: [Overview](#overview) | [Linting](#oxlint) | [Formatting](#oxfmt) |
[TSConfig](#tsconfig-strict-mode) | [Pre-commit Hooks](#pre-commit-hooks)

## Overview

The repository's three quality checks cover complementary properties. oxlint detects code problems, oxfmt
enforces consistent formatting, and the TypeScript compiler checks type correctness. The
[JavaScript Toolchain Convention](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/structure/javascript-toolchain.md)
defines the shared toolchain and the enforcement rules.

The root manifest pins oxlint 1.97.0, oxlint-tsgolint 7.0.2009, oxfmt 0.82.0 and TypeScript 7.0.2.
mise provisions Node.js 24.24.0 and pnpm 12.29.0. The shared CI setup action uses mise 2026.12.6.

```mermaid
flowchart TD
  accTitle: TypeScript Quality Tools
  accDescr: Source files are checked for lint findings, formatting differences and type errors before changes pass the pull-request gate.
  Code[Source code]:::blue --> Lint[Type-aware oxlint]:::orange
  Code --> Format[oxfmt check]:::orange
  Code --> TypeCheck[TypeScript compiler]:::orange
  Lint --> Gate[Pull-request gate]:::teal
  Format --> Gate
  TypeCheck --> Gate
  classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF,stroke-width:2px
  classDef orange fill:#DE8F05,stroke:#000000,color:#000000,stroke-width:2px
  classDef teal fill:#029E73,stroke:#000000,color:#000000,stroke-width:2px
  classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

## oxlint

The root `.oxlintrc.json` declares the strict lint profile. It enables type-aware checks using oxlint-tsgolint and
sets every category to error.

| Category    | Severity |
| ----------- | -------- |
| correctness | error    |
| suspicious  | error    |
| pedantic    | error    |
| perf        | error    |
| style       | error    |
| restriction | error    |
| nursery     | error    |

The root lint command selects the configuration, denies warnings and reports unused disable directives.

```bash
pnpm run lint
```

Fix findings in the affected source code. Review any safe automatic fix to confirm that it preserves behavior.
The formatter owns layout, while lint rules catch issues such as floating promises, unsafe use of untyped values and
unused code. When organizing imports, respect the existing architectural boundaries and preserve intentional
side-effect order.

The canonical configuration records the reason for each allowed disabled rule under its applicable class. Where
JavaScript cannot run the entire typed profile, the compiler's `checkJs` check owns type soundness. The toolchain
convention defines the permitted scope of lint exceptions and requires specific reasons on line-level disables.

## oxfmt

oxfmt formats JavaScript, TypeScript, JSON and Markdown. The root `.oxfmtrc.json` sets the width to 120 columns,
preserves prose wrapping and declares ignored paths. Run a read-only formatting check or format files deliberately
with the existing scripts.

```bash
pnpm run format:check
pnpm run format
```

The second command writes formatted files in the working tree. Use it when the entire tree is in scope.
The pre-commit gate formats only staged paths. The pull-request gate checks formatting without writing any files.

## TSConfig Strict Mode

The TypeScript compiler checks the type correctness of repository tooling without emitting JavaScript. The project
compiler configurations define the types, module settings and source files appropriate to each project.

The repository TypeScript configurations apply these strict options to the relevant source scope.

```json
{
  "compilerOptions": {
    "strict": true,
    "allowJs": true,
    "checkJs": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true
  }
}
```

`strict` enables the strict compiler checks. `noUncheckedIndexedAccess` requires callers to handle potentially
missing indexed values, and `checkJs` checks JavaScript sources included in the configuration.

```bash
pnpm exec nx run-many -t typecheck
```

This check complements type-aware linting. It reports type errors in the full compiler scope.

## Pre-commit Hooks

Husky installs the repository's lifecycle shims during the `prepare` script. Each shim runs its declared Rhino gate
surface through HIPPO.

### Hook Shim

The repository's `.husky/pre-commit` uses the following adapter.

```bash
#!/usr/bin/env sh
set -eu

# Thin lifecycle adapter. Rhino applies declared mutations to the Git index.
export RHINO_GATE_SURFACE=pre-commit
exec ./hippo run --class transactional --resource-tier standard --disk-path . -- \
  ./rhino gate run --surface pre-commit
```

### Staged-File Formatting

The `format-staged` gate passes staged paths to `scripts/format-staged`, which runs oxfmt for the supported file
types. Rhino applies the declared formatting changes to the Git index. The pull-request gate runs `js-lint`, `js-typecheck`, `js-project-typecheck` and
`js-ose-www-typecheck` from `repo-config.yml`. As applicable, Nx project targets
add their own build, test and type checks.

### Example Workflow

For example, when a developer stages a TypeScript service and commits it, the pre-commit gate formats the staged
file. The pull-request gate then checks lint findings, compiler errors, formatting and dependency vulnerabilities
before merging.

## Related Documentation

- [TypeScript Best Practices](best-practices.md) — coding standards
- [TypeScript TDD](test-driven-development.md) — testing practices
- [JavaScript Toolchain Convention](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/structure/javascript-toolchain.md) —
  binding toolchain and enforcement rules
