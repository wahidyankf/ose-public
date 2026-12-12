# OSE — Product Overview

## OSE Platform Web (`ose-web`)

Marketing and updates site for the Open Sharia Enterprise platform. Showcases the platform
vision, publishes development updates, and provides a searchable content library.

### Who uses it

- **Visitors** — potential contributors, adopters, and community members
- **Content authors** — the platform maintainer publishing markdown update posts

### How it is built

Elixir Phoenix LiveView + GraphQL (Absinthe). One OTP application serves server-rendered
LiveView pages and the GraphQL API at `/api/graphql` (development, test, and e2e builds)
from a single Phoenix endpoint; hexagonal bounded contexts (`content`, `search`,
`site_meta`) with file-backed stores. Corpus: `specs/apps/ose/web/`; E2E homes:
`ose-web-be-e2e` (GraphQL HTTP), `ose-web-fe-e2e` (LiveView browser). It replaced the
retired Next.js site `ose-www`.

### What ships today

- Landing page with hero block and social links
- Update post listing at `/updates/` and individual update articles
- Full-text search
- RSS feed at `/feed.xml`
- SEO: sitemap, robots.txt, per-route metadata
- Health probe at `/health`

### What is deferred

- Authenticated contributor portal
- Dynamic content management (CMS integration)
- Multi-language support (English-only today)
