---
description: Use the exact runtime and dependency pins and commit pnpm-lock.yaml.
when_to_use: Use when adding a dependency or configuring runtime/tool version pinning.
---

# Practice 6: Pin Dependencies for Reproducibility

**Principle**: Use the exact runtime and dependency pins and commit pnpm-lock.yaml.

**Good Example:**

```json
// package.json
{
  "packageManager": "pnpm@12.29.0"
}

// Committed: pnpm-lock.yaml (exact versions)
```

**Bad Example:**

```json
// package.json
{
  "dependencies": {
    "react": "^18.0.0"  // Unpinned - different versions on different machines!
  }
}

// .gitignore
pnpm-lock.yaml  # NOT COMMITTED - WRONG!
```

**Rationale:**

- Consistent builds across machines
- No "works on my machine" issues
- Reproducible CI/CD
- Reliable dependency versions
