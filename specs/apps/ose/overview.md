# OSE — Product Overview

## OSE Platform Web (`ose-www`)

Marketing and updates site for the Open Sharia Enterprise platform. Showcases the platform
vision, publishes development updates, and provides a searchable content library.

### Who uses it (ose-www)

- **Visitors** — potential contributors, adopters, and community members
- **Content authors** — the platform maintainer publishing markdown update posts

### OSE Platform Web rewrite (`ose-web`)

Elixir Phoenix LiveView + GraphQL (Absinthe) rewrite of `ose-www`, keeping
behaviour parity scenario for scenario. One OTP application serves
server-rendered LiveView pages and the GraphQL API at `/api/graphql` from a
single Phoenix endpoint; hexagonal bounded contexts (`content`, `search`,
`site_meta`) with file-backed stores. Corpus: `specs/apps/ose/web/`;
E2E homes: `ose-web-be-e2e` (GraphQL HTTP), `ose-web-fe-e2e` (LiveView
browser). No deployment; `ose-www` stays the reference implementation.

### What ships today (ose-www)

- Landing page with hero block and social links
- Update post listing at `/updates/` and individual update articles
- Full-text search via FlexSearch
- RSS feed at `/feed.xml`
- SEO: sitemap, robots.txt, per-route metadata
- Health probe at `health.check` tRPC procedure

### What is deferred (ose-www)

- Authenticated contributor portal
- Dynamic content management (CMS integration)
- Multi-language support (English-only today)
