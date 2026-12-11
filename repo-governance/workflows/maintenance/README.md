---
description: >-
  Indexes the upkeep and delivery workflows: artifact clean-up, dependency bump planning, development environment
  set-up, rules grooming, and the AyoKoding benchmark refresh.
when_to_use: >-
  Use when routing to recurring upkeep work that keeps the repository clean, current, and deliverable.
---

# Maintenance Workflows

Upkeep and delivery: what keeps the repository clean, lean, current, and integrated.

## Directory Map

- [AyoKoding Web AI Benchmark Refresh](ayokoding-web-ai-benchmark-refresh.md) — refreshes the AyoKoding AI benchmark
  data and lands it through one pull request that ends at the merge; the independent release pipeline releases it.
- [AyoKoding Web AI Benchmark Refresh Modules](ayokoding-web-ai-benchmark-refresh/README.md) — its ordered modules.
- [Dependency Bump Planning](dependency-bump-planning.md) — surveys dependency manifests and produces a validated
  backlog plan, never editing a manifest itself.
- [Dependency Bump Planning Modules](dependency-bump-planning/README.md) — its ordered modules.
- [Dev Artifact Clean-Up](dev-artifact-clean-up.md) — the ordered teardown of one repository's artifacts.
- [Development Environment Setup](development-environment-setup.md) — installs and verifies every toolchain the
  hooks, tests, and builds need.
- [Development Environment Setup Modules](development-environment-setup/README.md) — its ordered modules.
- [Rules Grooming](rules-grooming.md) — sweeps the rules corpus for volume that carries no obligation and hands every
  reduction to Rules Propagation.
- [Rules Grooming Modules](rules-grooming/README.md) — its ordered modules.
- [Use Local Context](use-local-context.md) — reads this machine's agent context before a task touches another
  repository, notes location, or machine.
