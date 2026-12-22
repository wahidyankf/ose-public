# OSE Web FE E2E

Playwright + playwright-bdd home implementing the `web`-perspective corpus of
[`ose-web`](../ose-web/README.md) (`specs/apps/ose/web/behaviours/frontend/`)
plus the page-rendering scenarios of the api corpus, in a real browser against
LiveView pages. No independent Unit or Integration adapter: this project owns
E2E for its owner's corpus only.

## Run

```bash
pnpm exec nx run ose-web-fe-e2e:test:integration
```

The suite boots the Phoenix app itself (`MIX_ENV=e2e mix phx.server` on port
3220 with `OSE_WEB_SHOW_DRAFTS=false`) and drives `/`, `/about`, `/updates`,
`/updates/:slug`, and `/search`.
