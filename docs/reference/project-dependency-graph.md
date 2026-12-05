---
title: Project Dependency Graph
description: Complete reference for Nx project dependencies, implicit dependencies, and workspace-level spec inputs
category: reference
tags:
  - nx
  - dependencies
  - architecture
  - monorepo
created: 2026-03-22
---

# Project Dependency Graph

Complete reference for how projects depend on each other in the Nx monorepo.
Run `./hippo run --class service --resource-tier standard --disk-path . -- npm exec nx -- graph` to visualize this
interactively.

> **Note**: The polyglot demo apps (`a-demo-be-*`, `a-demo-fe-*`, `a-demo-fs-ts-nextjs`) and
> their contract/spec infrastructure were removed from this repo on 2026-04-18.

## Dependency Mechanisms

Nx tracks project relationships through three mechanisms:

### 1. `implicitDependencies` (Project-Level)

Declared in `project.json`. When the dependency project changes, `nx affected`
flags the dependent project for re-testing.

```json
"implicitDependencies": ["organiclever-www"]
```

### 2. `dependsOn` (Task-Level)

Declared per target in `project.json`. Controls execution order — the dependency
task runs before the dependent task.

### 3. `inputs` with `{workspaceRoot}` (File-Level)

Declared per target. When matched files change, the target's cache is
invalidated and `nx affected` flags the project.

```json
"inputs": [
  "default",
  "{workspaceRoot}/specs/apps/organiclever/**/*.feature"
]
```

## Visual Dependency Graph

**CLI ecosystem:**

Content sites declare no `implicitDependencies` on any CLI — `ayokoding-www` and `ose-www`
dropped theirs when the per-domain link-checkers were retired. The one exception is task-level:
`ayokoding-www:examples:check` declares `dependsOn` on `ayokoding-cli:build`, so the harness
binary builds before the check runs. RHINO, the repository validator behind `./rhino`, is a
pinned external executable, not an Nx project, so it has no node here.

```mermaid
graph TD
  accTitle: Visual Dependency Graph
  accDescr: ayokoding-www examples-check depends on ayokoding-cli build.
  AC[ayokoding-cli]
  AYO[ayokoding-www]

  AYO -.->|dependsOn build| AC

  classDef lib fill:#029E73,stroke:#000000,color:#000000
  classDef cli fill:#DE8F05,stroke:#000000,color:#000000
  classDef site fill:#CC78BC,stroke:#000000,color:#000000

  class AC cli
  class AYO site
  classDef default fill:#0173B2,stroke:#000000,color:#FFFFFF
```

**OrganicLever product stack:**

```mermaid
graph TD
  accTitle: Visual Dependency Graph 2
  accDescr: organiclever-www-fe-e2e leads to organiclever-www; organiclever-www leads to web-ui and web-ui-token.
  %% E2E tests (top level)
  OLWWWFEE2E[organiclever-<br/>www-fe-e2e]

  %% Apps
  OLWWW[organiclever-www]

  %% Shared
  WU[web-ui]
  WUT[web-ui-token]

  %% Edges
  OLWWWFEE2E --> OLWWW
  OLWWW --> WU
  OLWWW --> WUT

  classDef lib fill:#029E73,stroke:#000000,color:#000000
  classDef product fill:#CA9161,stroke:#000000,color:#000000
  classDef e2e fill:#0173B2,stroke:#000000,color:#FFFFFF

  class WU,WUT lib
  class OLWWW product
  class OLWWWFEE2E e2e
  classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

**Legend**:

- Green: Libraries
- Orange: CLI tools
- Purple: Web sites
- Brown: OrganicLever product apps
- Blue: E2E tests

## Shared Infrastructure Projects

## Project Dependency Table

### Content Platforms

| Project       | Dependencies                                                 | Spec Inputs |
| ------------- | ------------------------------------------------------------ | ----------- |
| ayokoding-www | ayokoding-cli (`examples:check` task-level `dependsOn` only) | (none)      |
| ose-www       | (none)                                                       | (none)      |

### OrganicLever

| Project                 | Dependencies         | Spec Inputs                            |
| ----------------------- | -------------------- | -------------------------------------- |
| organiclever-www        | web-ui, web-ui-token | organiclever-www/\* (test:integration) |
| organiclever-www-fe-e2e | organiclever-www     | organiclever-www/\* (test:e2e)         |

### CLI Tools

| Project       | Dependencies | Spec Inputs                                             |
| ------------- | ------------ | ------------------------------------------------------- |
| ayokoding-cli | (none)       | ayokoding/cli/\*\* (test:unit, test:behaviour:coverage) |

## Spec Directory Mapping

All Gherkin specs and API contracts live under `specs/` and are consumed via
`{workspaceRoot}` inputs.

| Spec Directory             | Consumed By      | Targets                                 |
| -------------------------- | ---------------- | --------------------------------------- |
| `specs/apps/organiclever/` | organiclever-www | test:integration, typecheck, test:quick |
| `specs/apps/ayokoding/`    | ayokoding-www    | test:integration                        |
| `specs/apps/ose/`          | ose-www          | test:integration                        |

## Related Documentation

- [Monorepo Structure Reference](./monorepo-structure.md) - Folder organization and file formats
- [Nx Configuration Reference](./nx-configuration.md) - Workspace configuration options
- [Nx Target Standards](../../repo-governance/development/infra/nx-targets.md) - Canonical target names and caching rules
- [Behaviour-Driven Development](../../repo-governance/development/behaviour-driven-development.md) - Unit, integration, and E2E testing requirements
- [Code Coverage Reference](./code-coverage.md) - Coverage measurement and tools
