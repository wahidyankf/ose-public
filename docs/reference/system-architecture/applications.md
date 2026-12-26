---
title: Applications & Containers
description: Application inventory and C4 Level 2 container diagram
category: reference
tags:
  - architecture
  - applications
  - c4-model
created: 2025-11-29
---

# Applications & Containers

Application inventory and C4 Level 2 container diagram for the Open Sharia Enterprise platform.

## Applications Inventory

The platform consists of the following applications across its technology stacks:

### Web Applications (Next.js)

#### organiclever-www

- **Purpose**: Marketing website for the OrganicLever productivity platform
- **URL**: <https://www.organiclever.com>
- **Technology**: Next.js 16 (App Router) + TypeScript
- **Deployment**: Vercel (via `prod-organiclever-www` branch)
- **Build Command**: `./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx build organiclever-www`
- **Dev Command**: `./hippo run --class service --resource-tier standard --disk-path . -- pnpm exec nx dev organiclever-www`
- **Dev Port**: 3200
- **Location**: `apps/organiclever-www/`

### Elixir Web Applications

#### ose-www

- **Purpose**: Public marketing website for OSE Platform, the one implementation of the site
- **URL**: <https://www.oseplatform.com>
- **Technology**: Elixir Phoenix LiveView (Absinthe GraphQL in development, test, and e2e builds)
- **Deployment**: VM, released from `main` by the independent `ose-private` release pipeline, not by this repository (see [Deployment](./deployment.md))
- **Build Command**: `./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx build ose-www`
- **Dev Command**: `./hippo run --class service --resource-tier standard --disk-path . -- pnpm exec nx dev ose-www`
- **Dev Port**: 3210
- **Location**: `apps/ose-www/`
- **Content**: Co-located at `apps/ose-www/priv/content/`

### Go Web Applications

#### ayokoding-www

- **Purpose**: Educational content platform for programming, AI, and security
- **URL**: <https://www.ayokoding.com>
- **Technology**: Go (`net/http`, `html/template`) + htmx
- **Languages**: Bilingual (default English)
- **Deployment**: VM, released from `main` by the independent `ose-private` release pipeline, not by this repository (see [Deployment](./deployment.md))
- **Build Command**: `./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx build ayokoding-www`
- **Dev Command**: `./hippo run --class service --resource-tier standard --disk-path . -- pnpm exec nx dev ayokoding-www`
- **Dev Port**: 3102
- **Location**: `apps/ayokoding-www/`
- **Content**: Co-located at `apps/ayokoding-www/content/`

### E2E Test Suites (Playwright)

#### ose-www-fe-e2e

- **Purpose**: Browser E2E tests for the ose-www LiveView UI
- **Technology**: Playwright
- **Run Command**: `./hippo run --class ephemeral --resource-tier standard --disk-path . -- pnpm exec nx run ose-www-fe-e2e:test:e2e`
- **Location**: `apps/ose-www-fe-e2e/`

#### ose-www-be-e2e

- **Purpose**: HTTP-level E2E tests for the ose-www server, including its GraphQL API
- **Technology**: Playwright
- **Run Command**: `./hippo run --class ephemeral --resource-tier standard --disk-path . -- pnpm exec nx run ose-www-be-e2e:test:e2e`
- **Location**: `apps/ose-www-be-e2e/`

#### ayokoding-www-fe-e2e

- **Purpose**: Browser E2E tests for the ayokoding-www UI
- **Technology**: Playwright
- **Run Command**: `./hippo run --class ephemeral --resource-tier standard --disk-path . -- pnpm exec nx run ayokoding-www-fe-e2e:test:e2e`
- **Location**: `apps/ayokoding-www-fe-e2e/`

#### ayokoding-www-be-e2e

- **Purpose**: HTTP-level E2E tests for the ayokoding-www server, request by request
- **Technology**: Playwright
- **Run Command**: `./hippo run --class ephemeral --resource-tier standard --disk-path . -- pnpm exec nx run ayokoding-www-be-e2e:test:e2e`
- **Location**: `apps/ayokoding-www-be-e2e/`

#### organiclever-www-fe-e2e

- **Purpose**: Frontend E2E tests for organiclever-www UI
- **Technology**: Playwright
- **Run Command**: `./hippo run --class ephemeral --resource-tier standard --disk-path . -- pnpm exec nx run organiclever-www-fe-e2e:test:e2e`
- **Location**: `apps/organiclever-www-fe-e2e/`

## C4 Level 2: Container Diagram

Shows the high-level technical building blocks (containers) of the system. In C4 terminology, a "container" is a deployable/executable unit (web app, database, file system, etc.), not a Docker container.

**Content sites and Nx orchestration:**

Internal-link validation is repository-wide and runs through `./rhino`, the wrapper for the
pinned external RHINO executable, so no content site depends on a per-domain CLI. RHINO is
repository tooling, not a container of the system or an Nx project: `rhino.lock` pins its release
and per-platform digests.

```mermaid
graph TD
    accTitle: C4 Level 2: Container Diagram
    accDescr: The Nx Workspace build orchestration manages the ose-www Phoenix app and the ayokoding-www Go app.
    subgraph "Marketing & Education"
        OSE[ose-www<br/>Phoenix App]
        AYO[ayokoding-www<br/>Go + htmx App]
    end

    subgraph "Shared Infrastructure"
        NX[Nx Workspace<br/>Build Orchestration]
    end

    NX -.->|Manages| OSE
    NX -.->|Manages| AYO

    classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef purple fill:#CC78BC,stroke:#000000,color:#000000
    class OSE,AYO blue
    class NX purple
    classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

**OrganicLever platform applications:**

```mermaid
graph TD
    accTitle: C4 Level 2: Container Diagram 2
    accDescr: organiclever-www-fe-e2e Playwright FE E2E leads to organiclever-www Next.js App via Tests; Nx Workspace Build Orchestration leads to organiclever-www Next.js App via Manages.
    subgraph "OrganicLever Platform"
        OL_FE[organiclever-www<br/>Next.js App]
    end

    subgraph "E2E Test Suites"
        OL_WWW_FE_E2E[organiclever-<br/>www-fe-e2e<br/>Playwright FE E2E]
    end

    NX[Nx Workspace<br/>Build Orchestration]

    OL_WWW_FE_E2E -->|Tests| OL_FE
    NX -.->|Manages| OL_FE

    classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef orange fill:#DE8F05,stroke:#000000,color:#000000
    classDef brown fill:#CA9161,stroke:#000000,color:#000000
    classDef purple fill:#CC78BC,stroke:#000000,color:#000000
    class OL_FE blue
    class OL_WWW_FE_E2E brown
    class NX purple
    classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

## Application Interactions

**Independent Application Suites:**

Marketing & Education Sites:

- ose-www: Elixir Phoenix LiveView content platform, served from a VM
- ayokoding-www: Go and htmx content platform, served from a VM

Repository Tooling:

- RHINO: Pinned external executable, run through `./rhino`, for repository automation, including
  repository-wide link validation

**Build-Time Dependencies:**

- All applications managed by Nx workspace
- Repository tooling executed during validation gates
- Shared libraries may be imported at build time via `@open-sharia-enterprise/[lib-name]`

**Link Validation Pipeline:**

`./rhino md internal-link validate` checks internal Markdown links across the whole repository.
`repo-config.yml` excludes the `ose-www` and `ayokoding-www` content trees from its sources; that
content is co-located at `apps/<site>/content/` and served by each site's application.
