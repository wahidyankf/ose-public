---
title: Deployment Architecture
description: Deployment architecture, environment branches, and Vercel configuration
category: reference
tags:
  - architecture
  - deployment
  - vercel
created: 2025-11-29
---

# Deployment Architecture

Deployment architecture, environment branches, and Vercel configuration for the Open Sharia Enterprise platform.

## Deployment Diagram

```mermaid
graph LR
    accTitle: Deployment Diagram
    accDescr: main branch Trunk-Based Dev leads to prod-ose-www Deploy Only via Merge/Push; main branch Trunk-Based Dev leads to prod-organiclever-www Deploy Only via Merge/Push; and 8 more links.
    subgraph "Source Control"
        MAIN[main branch<br/>Trunk-Based Dev]
        PROD_OSE[prod-ose-www<br/>Deploy Only]
        PROD_OL[prod-<br/>organiclever-www<br/>Deploy Only]
    end

    subgraph "Build System"
        NX_BUILD[Nx Build System<br/>Affected Detection]
        NEXT_BUILD[Next.js Build<br/>Standalone Output]
        RUST_BUILD[Rust Build<br/>CLI Tools]
    end

    subgraph "Deployment Targets"
        VERCEL_OSE[Vercel<br/>www.oseplatform.com]
        VERCEL_OL[Vercel<br/>www.organiclever.com]
        LOCAL[Local Binary<br/>CLI Tools]
    end

    MAIN -->|Merge/Push| PROD_OSE
    MAIN -->|Merge/Push| PROD_OL

    PROD_OSE --> NEXT_BUILD
    PROD_OL --> NEXT_BUILD
    MAIN --> RUST_BUILD

    NEXT_BUILD --> VERCEL_OSE
    NEXT_BUILD --> VERCEL_OL
    RUST_BUILD --> LOCAL

    NX_BUILD -.->|Orchestrates| NEXT_BUILD
    NX_BUILD -.->|Orchestrates| RUST_BUILD

    classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef teal fill:#029E73,stroke:#000000,color:#000000
    classDef purple fill:#CC78BC,stroke:#000000,color:#000000
    classDef brown fill:#CA9161,stroke:#000000,color:#000000
    classDef orange fill:#DE8F05,stroke:#000000,color:#000000
    class MAIN blue
    class PROD_OSE,PROD_OL teal
    class NX_BUILD,LOCAL purple
    class NEXT_BUILD,RUST_BUILD brown
    class VERCEL_OSE,VERCEL_OL orange
    classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

## Deployment Configuration

### Vercel Deployment

**Next.js Sites** (ose-www, organiclever-www):

- **Build Framework**: Next.js (standalone output)
- **Build Command**: `next build`
- **Output Directory**: `.next/`

**Security Headers (All Vercel Sites):**

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`

**Caching Strategy:**

- Static assets (css/js/fonts/images): 1 year immutable cache
- HTML pages: Standard caching

### VM Release (ayokoding-web)

ayokoding-web is a Go application served from a VM. It has no Vercel build and no `prod-*` deploy branch. This repository has no workflow that releases it: the independent release pipeline of the `ose-private` infra plan `infra-ayokoding-web-vm-deploy` releases `main` to the VM once it is enabled. `ayokoding-web-test-deploy-prod.yml` tests `main` twice daily and, when every test passes, asks that pipeline to deploy the tested commit; it holds no deploy credential. Until the pipeline is enabled, a merge to `main` is merged, not deployed. The ose-web site, served from its own VM, has the same arrangement through `ose-web-test-deploy-prod.yml`.

### Environment Branches

- **Purpose**: Deployment triggers only
- **Branches**: `prod-ose-www`
- **Policy**: NEVER commit directly to these branches outside CI automation
- **Workflows** (here, "deploy" means a **branch force-push** — Vercel builds web from the pushed branch;
  a be-build-deploy workflow fires for backends):
  - `ose-www-test-local-deploy-prod.yml` (6 AM / 6 PM WIB) → `prod-ose-www`
  - All workflows can also be triggered manually from the GitHub Actions UI
