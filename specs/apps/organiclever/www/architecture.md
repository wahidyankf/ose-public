# OrganicLever Web — Architecture

The current, as-built system. A change that alters an actor, a container, a component
responsibility, a relationship, or a boundary updates this document in the same delivery unit.

## Scope

`organiclever-www` is a minimal static coming-soon placeholder served at the domain root
while the OrganicLever product is paused. It renders one headline and one line of
explanation. It has no local-first database, no functional-effects runtime, and no
state-machine library — deliberately, because it renders static content rather than
tracking anything.

## System Context

```mermaid
flowchart TD
    accTitle: System Context
    accDescr: Visitor desktop, tablet, mobile leads to OrganicLever Web; OrganicLever Web leads to Vercel Edge Network; OrganicLever Web leads to ts-web-ui and ts-web-ui-token.
    VISITOR[Visitor<br/>desktop, tablet,<br/>mobile] --> WWW[OrganicLever Web]
    WWW --> VERCEL[Vercel Edge Network]
    WWW --> UI[ts-web-ui and<br/>ts-web-ui-token]
    classDef default fill:#0173B2,stroke:#000000,color:#FFFFFF
```

The site is the placeholder a visitor sees while the product is paused. Nothing
is stored and nothing is submitted, so every route is static.

## Containers

| Container          | Technology                                      | Dev port |
| ------------------ | ----------------------------------------------- | -------- |
| `organiclever-www` | Next.js 16 App Router, React 19, Tailwind CSS 4 | 3200     |

## Components

One flat feature context under `src/features/`:

| Feature context | Responsibility                            |
| --------------- | ----------------------------------------- |
| `home`          | coming-soon headline, paused-product note |

Presentation reuses the shared `@open-sharia-enterprise/ts-web-ui-token` colour tokens
where trivial, so a visual change still belongs to the design system rather than to
this app unless it is genuinely placeholder-specific.

## Behaviour Perspectives

`behaviours/` splits by perspective rather than by deployable, because there is one deployable:

- `behaviours/frontend/` asserts what a visitor sees — the coming-soon placeholder, accessibility, and
  environment-driven configuration.
- `behaviours/backend/` asserts the route-level behaviour of the Next.js server tier.

## Constraints

**No product state.** The site never reads or writes a journal. A feature that needs one
belongs in a future product client.

**No forms, no backend calls.** The placeholder collects nothing and calls nothing.

**Design system first.** Components come from the shared UI library. A one-off local component is a
signal the library is missing something, not a shortcut.

## Related

- [Behaviours](./behaviours/README.md) — the scenarios this system must satisfy.
- [`apps/organiclever-www/README.md`](../../../../apps/organiclever-www/README.md) — the implementing project.
