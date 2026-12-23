---
description: "Version, config file, ignore patterns, and triggers for oxfmt and markdownlint-cli2."
when_to_use: "Use when checking which config or script controls markdown formatting or linting."
---

# Tools

## oxfmt

The [JavaScript Toolchain Convention](../../../conventions/structure/javascript-toolchain.md) owns the
Markdown formatter. Its configuration sets the required print width and the preserved teaching and
generated paths. The staged formatting gate applies oxfmt to supported changed Markdown paths.
The pull-request format check verifies without writing files.

## markdownlint-cli2 (v0.20.0)

**Purpose**: Markdown linter for structural and syntactic quality

**Configuration**: `.markdownlint-cli2.jsonc`

**Ignore patterns**: Configured in `.markdownlint-cli2.jsonc` `ignores` array

**When it runs**:

- PR quality gate (the `markdownlint` registry gate blocks on violations); pre-commit formats staged files and runs no Markdown check
- coding agent hook (PostToolUse)
- Manual: `pnpm run lint:md`
