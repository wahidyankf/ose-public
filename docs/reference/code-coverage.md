---
title: "Test Coverage Reference"
description: "Runtime code-coverage ownership and the static Gherkin coverage check"
category: reference
tags: [coverage, testing, quality, gherkin]
created: 2026-03-22
updated: 2026-09-05
---

# Test Coverage Reference

OSE separates runtime code coverage from static test-contract coverage.

## Runtime Code Coverage

`test:unit`, `test:integration`, and `test:e2e` execute tests. If a layer records line, branch, or
function coverage, its native runner produces and enforces that measurement during the same runtime
target. A project documents its native tool, threshold, exclusions, and output artifact in its
README.

Every behaviour owner must collect and enforce at least 99% line coverage in `test:unit`. Dedicated
E2E projects do not own Unit, but never waive the source owner's threshold. A boundary-based
exclusion is valid only when another numeric runtime slice still measures the excluded retained
production code; exclusions cannot manufacture the percentage by leaving code unmeasured.

Do not create a second test invocation named `test:coverage`. Do not let a later static target rely
on a report from an earlier invocation: an Nx cache hit, changed execution order, or clean checkout
would make that dependency ambiguous.

## Static Test Coverage

| Target                    | Static proof                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| `test:behaviour:coverage` | Exact recursive corpus, valid scenarios, bindings, adapter completeness, and exemption syntax |

`test:behaviour:coverage` runs the shared check `./rhino behaviour coverage validate`. It scans each
`@scenario` reference in the test files against the corpus under `specs/`. A scenario needs a unit
reference, and an integration or e2e reference or an exemption with a stated reason at that level. The
check inspects source, tests, Gherkin, and configuration without executing tests directly or
transitively, and it is mandatory in `test:quick`. Static success proves coverage shape, not semantic
implementation; material Gherkin or adapter changes also require the
[Gherkin implementation review](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/quality/gherkin-implementation-review.md).

## Failure Interpretation

- Missing Unit proof is always a failure; no Unit exemption exists.
- Missing applicable Integration/E2E proof requires implementation or a valid boundary-mismatch
  exemption.
- A runtime target failure is a test failure, not a static coverage failure.
- A stale report, hardcoded count, no-op target, or excluded production path is not proof.

See the [BDD standard](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/behaviour-driven-development.md) and
[Nx target standard](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/infra/nx-targets.md).
