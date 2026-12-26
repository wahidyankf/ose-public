# OSE Web BE E2E

Playwright + playwright-bdd home implementing the `api`-perspective corpus of
[`ose-www`](../ose-www/README.md) (`specs/apps/ose/www/behaviours/backend/`)
over GraphQL HTTP. No independent Unit or Integration adapter: this project
owns E2E for its owner's corpus only.

## Run

```bash
pnpm exec nx run ose-www-be-e2e:test:integration
```

The suite boots the Phoenix app itself (`MIX_ENV=e2e mix phx.server` on port
3220 with `OSE_WEB_SHOW_DRAFTS=false`) and drives `/api/graphql`, `/health`,
`/feed.xml`, `/sitemap.xml`, and `/robots.txt`.
