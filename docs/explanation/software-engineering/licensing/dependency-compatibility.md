---
title: Production Dependency Compatibility Audit (Historical — 2026-04-04)
description: Historical audit (2026-04-04) of all production dependency licenses. Originally scoped to FSL-1.1-MIT compatibility; the project has since reverted to MIT, so FSL-specific concerns no longer apply. Kept as a reference for the LGPL elimination and MPL-2.0 analysis.
category: explanation
subcategory: licensing
tags:
  - licensing
  - compliance
  - dependency-audit
created: 2026-04-04
---

# Production Dependency Compatibility Audit (Historical — 2026-04-04)

> **Note (2026-04-22):** This audit was performed when the project used FSL-1.1-MIT licensing.
> The project has since reverted to MIT (see
> [Why MIT?](./mit-license-rationale.md)). MIT is more permissive than FSL-1.1-MIT, so
> all dependencies that were compatible with FSL are automatically compatible with MIT.
> The FSL-specific compatibility analysis below is preserved as a historical record.

Audit of all production (non-demo) application dependencies for license compatibility. Originally
scoped to FSL-1.1-MIT; now MIT throughout.

## Audit Methodology

- **Date**: 2026-04-04
- **Scope**: All production apps (~10 projects across npm, Go, .NET, and Elixir ecosystems)
- **Tools**: `npm ls`, `go list -m all`, `dotnet list package`, `mix deps`

## Production Dependency License Summary

> **Retired rows.** This audit records the 2026-04-04 tree. `organiclever-app-web`, `organiclever-be`,
> `ose-be`, and `crane-cli` have since been retired and no longer exist in `apps/` — their rows below
> are historical evidence, not current inventory.

| App                    | Ecosystem    | Result                                                                                                                                                                                |
| ---------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ayokoding-www`        | npm          | All permissive after LGPL removal (see below)                                                                                                                                         |
| `ose-www`              | npm          | All permissive after LGPL removal (see below)                                                                                                                                         |
| `organiclever-app-web` | npm          | All permissive after LGPL removal (see below)                                                                                                                                         |
| `organiclever-be`      | .NET (NuGet) | All permissive (MIT, Apache-2.0, PostgreSQL)                                                                                                                                          |
| `ose-be`               | .NET (NuGet) | All permissive (MIT, Apache-2.0, PostgreSQL)                                                                                                                                          |
| `crane-cli`            | Rust         | MIT/Apache-2.0 (Cargo dependencies)                                                                                                                                                   |
| `Rhino`                | F# (NuGet)   | All permissive (MIT), no automated license gate (ported from Rust 2026-08-30; the prior `cargo-deny` license allowlist has no F#-side equivalent, accepted as a permanent regression) |

## LGPL-3.0 Elimination: `@img/sharp-libvips`

### Problem

**Dependency chain**: `next` (MIT) → `sharp` (Apache-2.0, optional) →
`@img/sharp-libvips-*` (LGPL-3.0-or-later, optional, platform-specific)

`@img/sharp-libvips-*` packages contain pre-built `libvips` native shared library binaries for
image processing. Sharp calls libvips via its C API at runtime (dynamic linking).

**Why this conflicts with FSL-1.1-MIT**: GPL-3.0 Section 10 (incorporated by LGPL-3.0) prohibits
imposing "further restrictions on the exercise of the rights granted or affirmed under this
License." GPL-3.0 Section 7 defines non-permissive additional terms as "further restrictions."
FSL's non-compete clause could be interpreted as such a restriction when applied to a work
containing LGPL-licensed components.

### Resolution

Set `images.unoptimized: true` in all 3 production Next.js apps' `next.config.ts`:

```typescript
const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
};
```

This prevents sharp from being loaded or bundled into production output. Sharp may remain in
`node_modules` as an optional dependency of `next`, but is never invoked at runtime.

### Why This Is Safe

- **Vercel handles image optimization via its own CDN pipeline** — not through sharp in the
  application code. With `unoptimized: true`, the image optimization pipeline is bypassed
  entirely.
- **No production performance impact** — Vercel's infrastructure handles image optimization at
  the platform level.
- **Local development** — images serve at original size without optimization. This is acceptable
  for development workflows.

## MPL-2.0: HashiCorp Libraries (Go CLI Apps)

### Packages

- `hashicorp/go-immutable-radix` (MPL-2.0)
- `hashicorp/go-memdb` (MPL-2.0)
- `hashicorp/golang-lru` (MPL-2.0)

### Dependency Chain

`godog` (MIT, test framework) → HashiCorp libs (MPL-2.0, indirect)

### Why MPL-2.0 Is Compatible with FSL

MPL-2.0 is **file-level copyleft** — it only requires that modifications to MPL-licensed _source
files themselves_ be shared under MPL-2.0. MPL-2.0 Section 3.3 ("Distribution of a Larger Work")
explicitly permits combining MPL-licensed code with code under different licenses:

> "You may create and distribute a Larger Work under terms of Your choice, provided that You also
> comply with the requirements of this License for the Covered Software."

The FSL non-compete clause applies to the project's own code, not to the MPL-licensed files.
These are indirect dependencies of a test framework — they are compiled into CLI binaries but
serve godog's internal data structures.

**Resolution**: No action required. Documented here for transparency.

## Related Documentation

- [Licensing Decisions](./licensing-decisions.md) — Analysis of notable dependency
  licenses
- [Licensing Index](./README.md) — All licensing documentation
