# OSE Web (Phoenix) — Behaviours

The recursive Gherkin corpus for `ose-web`. A scenario here is the contract; the step
definitions in `apps/ose-web/` (ExUnit) and its two E2E projects implement it.

Behaviour IDs use the `OSE-WEB-xxx` range. Each scenario was ported from the retired
`ose-www` corpus (`OSW-xxx`), which stays in git history at commit `8b1a113c4`.

## Contents

- [Frontend](./frontend/README.md) — what a visitor sees: the landing page, content
  pages, and search.
- [Backend](./backend/README.md) — what the GraphQL API and HTTP artifacts return:
  content retrieval, search, the RSS feed, SEO metadata, and health.

## Related

- [Architecture](../architecture.md) — the system these scenarios describe.
- [`apps/ose-web/README.md`](../../../../../apps/ose-web/README.md) — the implementing project.
