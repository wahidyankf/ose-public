# Content Behaviours

> **Audience**: Engineers, Technical Product/Project Managers
>
> **Plain-language summary**: Readers see the existing lessons rendered from the shared Markdown
> corpus, including rich formatting and interactive examples, without a Next.js runtime.

## Contents

- [Content rendering](./content-rendering.feature) — frontmatter, rich Markdown, shortcodes, links,
  code copying, math, diagrams, and a real lesson's outline, copyable code, and previous and next links
  (`@real-corpus`). Bound by `ayokoding-web-fe-e2e` (browser) and the Go unit and integration drivers.
  Bindings are implemented.
- [Content rendering over HTTP](./content-rendering-http.feature) — direct HTML reads, drafts (`@fixture`), and missing
  pages. Bound by `ayokoding-web-be-e2e`, through its real-corpus and fixture configs, and by the Go unit and integration
  drivers. Bindings are implemented.
- [Content tree routes](./content-tree-routes.feature) — every authored page and section at its canonical path, nested
  lessons, section listings, hostile paths, and the precedence of specific routes. Bound by `ayokoding-web-be-e2e`
  (real-corpus config) and by the Go unit and integration drivers. Bindings are implemented.
- [Last-updated date](./last-updated.feature) — the lesson and section last-updated line: the server emits the UTC
  instant and the UTC date, the reader's browser time zone decides the displayed date, and the UTC date is the
  no-JavaScript fallback. Bound by `ayokoding-web-fe-e2e` (browser), and by the Go unit and integration drivers for the
  server contract. Bindings are implemented.
