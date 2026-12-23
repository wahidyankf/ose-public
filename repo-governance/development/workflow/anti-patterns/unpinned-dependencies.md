---
description: Not locking dependency versions or committing the lockfile causes inconsistent builds.
when_to_use: Use when adding a dependency or configuring version pinning and lockfile commits.
---

# Anti-Pattern: Unpinned Dependencies

**Problem**: Not locking dependency versions causes "works on my machine" issues.

**Bad Example:**

```json
// package.json
{
  "dependencies": {
    "react": "^18.0.0"  // Unpinned - different versions!
  }
}

// .gitignore
pnpm-lock.yaml  # NOT COMMITTED - WRONG!
```

**Solution:**

```json
// package.json
{
  "packageManager": "pnpm@12.29.0",
  "dependencies": {
    "react": "18.2.0"  // Exact version
  }
}

// Commit pnpm-lock.yaml
git add pnpm-lock.yaml
```

**Rationale:**

- Consistent builds
- No version surprises
- Reproducible CI/CD
- Reliable deployments
