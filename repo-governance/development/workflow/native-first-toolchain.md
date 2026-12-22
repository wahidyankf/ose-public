---
description: Architectural decision to use native package managers and ./rhino toolchain validate instead of Terraform, Ansible, or Dev Containers.
when_to_use: Use when deciding how to install or verify a toolchain, or evaluating Terraform, Ansible, or Docker Dev Containers.
---

# Native-First Toolchain Management

This document records the architectural decision to use native toolchain management (`./rhino toolchain validate` and package managers) instead of infrastructure-as-code tools (Terraform, Ansible, Docker Dev Containers) for development environment setup. The open-sharia-enterprise monorepo spans multiple toolchains (Node.js, Rust, .NET/F#), making toolchain management a significant architectural concern.

## Contents

- [Principles, Conventions, Context, and Decision](./native-first-toolchain/principles-conventions-context-and-decision.md) — Why native management, and the decision itself.
- [Rationale — Package Managers Through Container Performance](./native-first-toolchain/rationale-package-managers-through-docker-performance.md) — Idempotency, source of truth, single-machine scope, and Docker's macOS cost.
- [Rationale — Worktrees and the Doctor Pattern](./native-first-toolchain/rationale-worktrees-and-the-doctor-pattern.md) — Worktree incompatibility with containers, the doctor check-diff-apply mapping, and future-decision guidance.
- [Platform Support and Git Worktree Compatibility](./native-first-toolchain/platform-support-and-git-worktree-compatibility.md) — macOS/Ubuntu support and worktree-safe path resolution.

## Related Documentation

- [Reproducible Environments](../workflow/reproducible-environments.md) — broader reproducibility practices (mise, lockfiles, Podman for services).
- [Development Environment Setup](../../workflows/maintenance/development-environment-setup.md) — workflow for setting up a development environment.
- Native Dev Setup Improvements Plan — completed plan that implemented the retired in-tree Doctor's `--fix` mode; `./rhino toolchain provision --apply` now runs only the provision vectors `repo-config.yml` toolchain entries declare.

## When to Revisit This Decision

Revisit this architectural decision if any of the following conditions change:

- **Team scale**: The team grows to 5+ developers with frequent onboarding, making the setup friction cost significant enough to justify containerization overhead
- **Container performance**: macOS Podman or Docker bind-mount performance, once measured, reaches native parity, eliminating the primary objection to Dev Containers
- **Cloud development**: A cloud development environment (GitHub Codespaces) becomes necessary for external contributors who cannot install toolchains locally
- **Toolchain count**: The toolchain count exceeds what `./rhino toolchain validate` can reasonably manage as a flat list of checks

## Implementation Notes

### Shell Restart Caveat

mise, SDKMAN, and rustup require the corresponding shell setup. After installing any of these tools, the fixer must `source` the relevant init script before installing dependent tools:

```bash
eval "$(mise activate bash)" # In Bash; use the documented activation for other shells

# After SDKMAN install
source "$HOME/.sdkman/bin/sdkman-init.sh"

# After rustup install
source "$HOME/.cargo/env"
```

### Validate Before Provisioning

`pnpm run doctor` runs the read-only `./rhino toolchain validate`, which reports drift without installing anything — the equivalent of reviewing a Terraform plan before applying. Only when it reports drift does `./rhino toolchain provision --apply`, under a transactional HIPPO guard, provision the declared toolchains; `--apply` is the explicit authorization.

### Idempotency Contract

Every provisioning command a toolchain entry declares must be non-interactive and idempotent. The table in the Rationale section documents the re-run behaviour of each package manager. Pay particular attention to `rustup`, which requires the `-y` flag for non-interactive mode, and Flutter, which requires `brew install --cask flutter` rather than `brew install flutter`.
