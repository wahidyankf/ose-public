# OSE Web (Phoenix) — Specification Corpus

Audience: engineers and technical product managers working on
[`apps/ose-web`](../../../../apps/ose-web/README.md) — the Elixir Phoenix LiveView
implementation of the OSE platform public site.

This corpus is the single source of truth for what a visitor sees and what the site's
GraphQL API returns. It was written to mirror the corpus of the retired `ose-www`
Next.js site scenario for scenario; that corpus (`OSW-xxx` IDs) lives only in git history
at commit `8b1a113c4` under `specs/apps/ose/www/`.

## Contents

- [Architecture](./architecture.md) — the as-built system: its hexagonal layout, bounded
  contexts, the GraphQL schema, the LiveView pages, and the constraints that bind them.
- [Behaviours](./behaviours/README.md) — the recursive Gherkin corpus, split by the
  perspective a scenario takes.

## Related

- [`apps/ose-web/README.md`](../../../../apps/ose-web/README.md) — the implementing project.
- [Product overview](../overview.md) — what OSE is for and who it serves.
