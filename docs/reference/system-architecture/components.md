---
title: Components & Code Architecture
description: C4 Level 3 component diagrams and Level 4 code architecture
category: reference
tags:
  - architecture
  - c4-model
  - components
created: 2025-11-29
---

# Components & Code Architecture

C4 Level 3 component diagrams and Level 4 code architecture for the Open Sharia Enterprise platform.

## C4 Level 3: Component Diagrams

Shows the internal components within each container. Components are groupings of related functionality behind a well-defined interface.

### ose-web Components (Phoenix LiveView)

**Component Responsibilities:**

- **Phoenix endpoint and LiveView pages**: Server-rendered routing for platform content
- **Bounded contexts**: `content`, `search`, and `site_meta`, each split into domain, ports, and adapters
- **Source Directory**: App source at `apps/ose-web/lib/ose_web/`
- **Static Assets**: Images, styles, and scripts at `apps/ose-web/priv/static/`

### RHINO (Pinned External Executable)

RHINO is not an in-tree application or Nx project. It is released independently from
[its upstream repository](https://github.com/wahidyankf/rhino); this repository carries only the
`./rhino` bootstrap wrapper and the `rhino.lock` pin.

```mermaid
graph LR
    accTitle: RHINO bootstrap components
    accDescr: The ./rhino wrapper reads the rhino.lock pin, then installs, verifies, and runs the RHINO release executable, which reads repo-config.yml.
    WRAP[./rhino<br/>bootstrap wrapper]
    LOCK[rhino.lock<br/>version and digests]
    EXE[RHINO<br/>release executable]
    CFG[repo-config.yml<br/>declared policy]

    WRAP -->|Reads pin| LOCK
    WRAP -->|Installs, verifies,<br/>runs| EXE
    EXE -->|Reads| CFG

    classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef teal fill:#029E73,stroke:#000000,color:#000000
    class WRAP blue
    class EXE teal
    classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

**Component Responsibilities:**

- **`./rhino`**: POSIX-sh wrapper that installs the pinned release into a shared cache, verifies its
  SHA-256 digest, and forwards every argument unchanged
- **`rhino.lock`**: Pins the release version and a digest per platform
- **RHINO executable**: Runs the repository's validators and gates (for example,
  `./rhino md internal-link validate`)
- **`repo-config.yml`**: Declares every value RHINO enforces

### ayokoding-web Components (Go and htmx)

**Component Responsibilities:**

- **Go HTTP server**: `net/http` routing and `html/template` rendering, started from `cmd/ayokoding-web`
- **Corpus manifests**: Content and course manifests at `apps/ayokoding-web/manifests/`
- **Content Directory**: Co-located markdown content at `apps/ayokoding-web/content/`
- **Browser assets**: Small TypeScript scripts under `apps/ayokoding-web/assets/js/`, bundled with esbuild
- **Bilingual Support**: Default English with Indonesian content

## C4 Level 4: Code Architecture

This page records no Level 4 code architecture: RHINO's source lives upstream, not in this
repository.
