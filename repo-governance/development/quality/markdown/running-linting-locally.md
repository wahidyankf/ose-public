---
description: "pnpm commands to check and auto-fix markdown lint/format violations locally."
when_to_use: "Use when you need to check or fix markdown violations before committing."
---

# Running Linting Locally

## Check markdown files

```bash
# Lint all markdown files
pnpm run lint:md

# Auto-fix violations
pnpm run lint:md:fix
```

## Format markdown files

```bash
# Format all markdown files
pnpm run format:md

# Check if files need formatting (no changes)
pnpm run format:md:check
```
