---
description: Demonstrates this repository's own mise pinning, committed lockfile, documented setup, and automated git hooks as evidence of reproducibility.
when_to_use: Use when pointing to a concrete, working example of reproducibility already applied in this repository.
---

# Example from This Repository

**Evidence of Reproducibility First**:

## 1. mise Configuration

```json
// package.json
{
  "packageManager": "pnpm@12.29.0"
}
```

**Result**: All developers and CI use identical Node.js and pnpm versions.

## 2. Lockfile Committed

```bash
git ls-files | grep lock
pnpm-lock.yaml
```

**Result**: Deterministic dependency installation with `pnpm install --frozen-lockfile`.

## 3. Documented Setup

```markdown
## Environment Setup (from AGENTS.md)

The project uses **mise** for Node.js and pnpm version management:

- Node.js: 24.24.0 (LTS)
- pnpm: 12.29.0

Node.js is pinned in .mise.toml and pnpm in package.json.
```

**Result**: Clear instructions for new contributors.

## 4. Automated Git Hooks

```bash
# Husky hooks install automatically
pnpm install --frozen-lockfile
# Hooks configured consistently for all developers
```

**Result**: Same git hooks for everyone after `pnpm install --frozen-lockfile`.
