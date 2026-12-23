---
description: Restore project dependencies in addition to validating the host toolchain.
when_to_use: Use when initializing a worktree or investigating missing project dependencies.
---

# Per-Project Dependency Restoration

`pnpm run doctor` validates the toolchains declared in `repo-config.yml`. Toolchain validation does
not restore project dependencies. Follow the project's README and the repository's worktree setup
for its dependency installation before running its build or test targets.
