---
title: "Reference"
description: Precise technical reference for the OSE platform, Nx workspace, quality gates, and supporting systems
category: reference
tags:
  - index
  - reference
  - technical
created: 2025-11-22
---

# Reference

Use this section when you need a durable fact about OSE Public rather than a guided task. It maps the
platform, the Nx workspace, and the engineering systems that support an early product.

## Start with the workspace

- [Monorepo Structure](./monorepo-structure.md) — learn where applications, libraries, and shared
  repository assets live.
- [System Architecture](./system-architecture/) — see the current platform shape, its
  applications, components, deployment approach, and CI/CD model.
- [Project Dependency Graph](./project-dependency-graph.md) — trace project dependencies and their
  related specifications.
- [Nx Configuration](./nx-configuration.md) — understand workspace configuration, task caching, and
  build-system settings.
- [Web Sites](./web-sites.md) — find every deployable app's domain, dev port, and production deploy
  branch, the host ports test stacks and tools bind, and the stock service ports no app may claim.

## Build and verify with confidence

- [Code Coverage](./code-coverage.md) — check how coverage is measured, validated, and reported for
  workspace projects.
- [Repository Adapter](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/quality/stacks/repository-adapter.md) — find which
  stack packs each project uses, the decisions they record, and each project's README.
- [Gate Inventory](./gate-inventory.md) — find every check, its surface, scope, command, and the level
  placement of its tests.
- [Stack Adoption](./stack-adoption.md) — find each language's pinned tools, the gates that run them, and
  every deviation from the shared standards, with its reason.
- [SDLC Gate Standard](./sdlc-gate-standard.md) — understand the current gate contract and the
  historical 2026-07 standardization record.

## Security and infrastructure

- [Security Reference](./security/) — navigate security frameworks and compliance source
  material, including NIST SP 800-53 Rev. 5.
- [Security Waivers and Functional Holds](./security-waivers.md) — consult the persistent register of
  approved dependency-security exceptions and functional holds.
- [AI Model Benchmarks](./ai-model-benchmarks.md) — review the sourced benchmark and pricing data
  for AI models.

## Understand the wider OSE ecosystem

- [Related Repositories](./related-repositories.md) — the OSE Code Repositories catalogue:
  distinguish OSE Public from its independent private sibling, ose-private, and from the RHINO,
  HIPPO, py-typekit, ose-rules, ex-bdd, and super-agent repositories, and find the right home for a question
  or pattern.
