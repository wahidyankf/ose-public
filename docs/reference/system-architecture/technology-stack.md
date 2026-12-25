---
title: Technology Stack
description: Technology stack summary, quality tools, and future architecture considerations
category: reference
tags:
  - architecture
  - technology
  - tooling
created: 2025-11-29
---

# Technology Stack

Technology stack summary, quality tools, and future architecture considerations for the Open Sharia Enterprise platform.

## Technology Stack Summary

### Frontend

**Web Applications** (Next.js):

- **Next.js**: 16 (App Router)
- **React**: 19
- **Styling**: TailwindCSS + Radix UI / shadcn-ui
- **Deployment**: Vercel
- **Applications**: organiclever-www

**Elixir Web Application** (VM-hosted, not Vercel):

- **ose-web**: Elixir Phoenix LiveView, released from `main` to a VM by the independent `ose-private` release pipeline

**Go Web Application** (VM-hosted, not Vercel):

- **ayokoding-web**: Go (`net/http`, `html/template`) with htmx, released from `main` to a VM by the independent `ose-private` release pipeline (no release workflow lives in this repository)

### CLI Tools

**Repository Tooling**:

- **RHINO** (Repository Hygiene & INtegration Orchestrator): an independently released executable,
  not an Nx project, pinned by `rhino.lock` and run through the `./rhino` bootstrap wrapper

### Infrastructure

- **Monorepo**: Nx workspace
- **Node.js**: 24.24.0 LTS (mise-managed)
- **Package Manager**: pnpm 12.29.0
- **Git Workflow**: Trunk-Based Development
- **CI**: GitHub Actions
- **CD**: Vercel (Next.js apps)

Repository-controlled build environments use the exact Node.js and pnpm pins. Vercel manages its
function runtime within a selected Node.js major version and rolls out patch updates automatically.
See [Vercel's supported Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).

### Quality Tools

- **Linting**: Oxlint 1.97.0 with typed rules via tsgolint 7.0.2009
- **Formatting**: Oxfmt 0.82.0
- **Markdown Linting**: markdownlint-cli2 0.21.0
- **Link Validation**: `./rhino md internal-link validate` (pinned RHINO executable)
- **Commit Linting**: Commitlint config for Conventional Commits, run on demand (no hook or CI step runs it)
- **Git Hooks**: Husky shims running the `repo-config.yml` gate registry through `./rhino gate run`
- **Testing**: Nx test orchestration

## Future Architecture Considerations

### Future Additions

- **Shared Libraries**: TypeScript, Rust, F# libs in `libs/`
- **Additional Applications**: More domain-specific enterprise apps
- **Backend Services**: Sharia-compliant business logic services
- **Authentication Service**: Centralized auth for all applications
- **Observability Stack**:
  - Metrics: Prometheus + Grafana
  - Logging: ELK/Loki stack
  - Tracing: Jaeger/Tempo

### Scalability Considerations

- **Nx Cloud**: Distributed task execution and caching
- **CDN**: Static asset delivery optimization (currently Vercel for Next.js sites)
- **Additional Next.js Sites**: More specialized content platforms
- **CLI Tool Suite Expansion**: More specialized automation tools
- **Shared Rust Crates**: Common functionality across Rust CLI tools

## Related Documentation

- **Monorepo Structure**: [docs/reference/monorepo-structure.md](../monorepo-structure.md)
- **Adding New Apps**: [docs/how-to/add-new-app.md](../../how-to/add-new-app.md)
- **Git Workflow**: [repo-governance/development/workflow/commit-messages.md](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/workflow/commit-messages.md)
- **Markdown Quality**: [repo-governance/development/quality/markdown.md](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/quality/markdown.md)
- **Trunk-Based Development**: [repo-governance/development/workflow/trunk-based-development.md](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/workflow/trunk-based-development.md)
- **Repository Architecture**: [repo-governance/repository-governance-architecture.md](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/repository-governance-architecture.md)
