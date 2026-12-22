---
description: A verification script that checks Node.js/pnpm versions and lockfile presence match expectations, runnable in CI.
when_to_use: Use when writing or wiring an environment-verification script into local dev or CI.
---

# Testing Reproducibility

## Verify the pinned environment

Run the repository's read-only doctor at the worktree root. It validates the declared native toolchains.
The JavaScript toolchain check validates the committed runtime pin, package-manager pin and CI install
contract. Verify the actual runtime and manager before running any dependency install:

```bash
mise exec -- node --version
mise exec -- pnpm --version
pnpm run doctor
```

Run the guarded frozen dependency install and the registered pull-request gates. A missing lockfile,
version mismatch or gate failure stops the verification. Follow the
[JavaScript Toolchain Convention](../../../conventions/structure/javascript-toolchain.md).
