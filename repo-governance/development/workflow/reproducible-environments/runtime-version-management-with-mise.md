---
description: How to install and validate the repository-pinned Node.js release using mise.
when_to_use: Use when setting up, updating, or validating the Node.js runtime locally or in CI.
---

# Runtime Version Management with mise

The [JavaScript Toolchain Convention](../../../conventions/structure/javascript-toolchain.md)
owns the required runtime source and exact package-manager pin. The root `.mise.toml` pins Node.js and
mise installs that version locally and in CI. The root `package.json` pins pnpm.

## Local Setup

Install the pinned mise release through [Phase 3](../../../workflows/maintenance/development-environment-setup/006-phase-3-nodejs-ecosystem.md).
From the checkout root, run:

```bash
mise trust
mise install
mise exec -- node --version
mise exec -- pnpm --version
```

The versions must match the repository pins. Activate mise in the shell or use `mise exec --` to run a
command in the pinned environment. Follow [Worktree Toolchain Initialization](../worktree-setup.md) for the
guarded dependency installation and native-toolchain validation.

## CI and Version Updates

CI installs the pinned mise release and resolves the declared tool versions before the frozen dependency
install. Follow the [Dependency Bump Stability Policy](../dependency-bump-policy.md) for updates, including
the toolchain-specific age floor and advisory check in the JavaScript Toolchain Convention. Update the
manifest, CI, Docker pins, and documentation together, then run the applicable gates.
