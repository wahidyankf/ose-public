---
description: "The fast path: clone, run guarded pnpm install --frozen-lockfile, validate with pnpm run doctor, and provision declared toolchains only when it reports drift."
when_to_use: "Use when you already have Homebrew/apt and Node.js/pnpm and want the short setup instead of manual phases."
---

# Quick Start

If you already have Homebrew (macOS) or apt (Linux) and Node.js/pnpm installed:

```bash
git clone https://github.com/wahidyankf/ose-public.git
cd open-sharia-enterprise
./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm install --frozen-lockfile
pnpm run doctor   # Read-only: probe every declared toolchain
```

`pnpm run doctor` runs `./rhino toolchain validate` under its own HIPPO guard and never installs
anything; it rejects every argument, so the retired `pnpm run doctor -- --fix` form exits 2. Only
when it reports a missing or drifted toolchain, provision the declared toolchains and validate
again:

```bash
./hippo run --class transactional --resource-tier standard --disk-path . -- ./rhino toolchain provision --apply
pnpm run doctor
```

`--apply` is the explicit authorization for that mutation. It runs only the provision vectors
`repo-config.yml` entries declare, and today none declares one, so it installs nothing: install a
reported tool by hand through the phase the [Tool Inventory](./002-tool-inventory.md) names.

For manual step-by-step installation, follow the phases below.
