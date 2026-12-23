---
description: Install the pinned mise release, Node.js, and pnpm, then verify the versions.
when_to_use: Use when setting up or repairing the JavaScript toolchain.
---

# Phase 3: Node.js Ecosystem (Sequential)

## 3.1 Install mise

Install mise 2026.12.6 from the official release for the current platform. Verify the release artifact
before installation using the published checksum. Activate mise in the shell or use `mise exec --`.

**Success criteria**: `mise --version` reports 2026.12.6.

## 3.2 Install Node.js and pnpm

From the repository root, review and trust the committed `.mise.toml`, then install its tool versions.

```bash
mise trust
mise install
mise exec -- node --version
mise exec -- pnpm --version
```

**Success criteria**: Node.js reports v24.24.0 and pnpm reports 12.29.0.

Use the repository's [JavaScript Toolchain Convention](../../../conventions/structure/javascript-toolchain.md)
for the runtime and package-manager obligations. Phase 11 installs the locked workspace dependencies.
