# OSE Web (Phoenix) — Specification Corpus

Audience: engineers and technical product managers working on
[`apps/ose-web`](../../../../apps/ose-web/README.md) — the Elixir Phoenix LiveView
rewrite of the OSE platform public site.

This corpus is the single source of truth for what a visitor sees and what the site's
GraphQL API returns. It mirrors the [`ose-www` corpus](../www/README.md) scenario
for scenario: every behaviour `ose-www` proves over tRPC + Next.js, `ose-web` proves
over Absinthe GraphQL + Phoenix LiveView.

## Contents

- [Architecture](./architecture.md) — the as-built system: its hexagonal layout, bounded
  contexts, the GraphQL schema, the LiveView pages, and the constraints that bind them.
- [Behaviours](./behaviours/README.md) — the recursive Gherkin corpus, split by the
  perspective a scenario takes.

## Related

- [`apps/ose-web/README.md`](../../../../apps/ose-web/README.md) — the implementing project.
- [`ose-www` corpus](../www/README.md) — the tRPC + Next.js behaviour source this
  rewrite keeps parity with.
- [Product overview](../overview.md) — what OSE is for and who it serves.
