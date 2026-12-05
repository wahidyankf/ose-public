---
description: The Rhino subcommands that generate and validate platform bindings, and the file-touch-discipline rule for committing the generated files that stay tracked.
when_to_use: Read this when you need the exact command to generate or validate binding artifacts, or when deciding which commit a regenerated file belongs in.
---

# Multi-Harness Binding: Tools and Automation

The commands that implement the [Multi-Harness Binding Convention](../multi-harness-binding.md), and
the commit-discipline rule for their output.

## Tools and Automation

- **`./rhino harness adapters generate`** — generator subcommand; emits all platform-binding
  artifacts (generated agent mirrors and Tier-2 bridge files) from the canonical `agents/` and `.agents/skills/`
  sources in a single invocation (AD4). Run it directly whenever binding sources change; there is no npm
  script wrapper.
- **`./rhino harness adapters validate`** — deterministic subcommand (AD7); re-derives each
  committed generated binding in memory and asserts byte-equality, and refuses a tracked agent adapter.
  It does not check catalog completeness or machine-local agent adapters. Exits non-zero on any mismatch.
  - `generate` removes a machine-local agent adapter that the family's previous `catalog.json` lists and
    the run no longer renders, so a renamed agent's old adapter does not persist.
  - A file the entry's own `ownership:` list declares `vendored` is exempt: a hand-maintained
    tooling agent living inside a generated directory has no source by design. The exemption is a
    declaration, never an inference — an undeclared file with no source is still an orphan.
- `generate --local` writes only the machine-local agent adapters; the
  [generation hooks](adapter-generation-hooks.md) run it. Nothing runs the full `generate` for you, and `validate` runs
  in the `harness-adapters` pull-request gate, so run both yourself before committing a binding change.
- **`harness-checker`** / **`harness-fixer`** agents — run on
  demand or on a schedule; use web research to detect external upstream convention drift (distinct
  from the deterministic parity guard above).

**Committed generated files ship in their source's commit.** The instruction and skill adapters stay tracked, so
editing a canonical skill or the root instruction surface can rewrite files the author never opened. Those are still the
author's changes: they belong on the touched-file ledger
([File-Touch Discipline](../../../development/practice/file-touch-discipline.md)) and in the **same commit** as the
source that produced them. A follow-up "sync" commit publishes a tree in which a source and its adapter disagree, which
fails the parity guard for anyone who checks out that revision.

Agent adapters are [machine-local](machine-local-adapters.md): never stage one.
