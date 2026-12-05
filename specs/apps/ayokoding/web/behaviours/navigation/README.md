# Navigation Behaviours

> **Audience**: Engineers, Technical Product/Project Managers
>
> **Plain-language summary**: Familiar entry URLs, old links, and course navigation keep taking
> readers to the intended current content while the applications coexist.

## Contents

- [Routes and navigation](./routes-and-navigation.feature) — sidebar location, breadcrumbs, previous/next lessons,
  browser history, and the learn-entry pages. Bound by `ayokoding-web-fe-e2e` (browser) and the Go unit and integration
  drivers. Bindings are implemented.
- [Routes and navigation over HTTP](./routes-and-navigation-http.feature) — locale entry, permanent redirects, query
  preservation, a fixture-only redirect (`@fixture`), and a legacy archived page with no course progress card. Bound by
  `ayokoding-web-be-e2e`, and by
  the Go unit and integration drivers. Bindings are implemented.
- [URL compatibility](./url-compatibility.feature) — a temporary redirect of the previous site answers 308, a redirect
  chain reaches a successful page within five hops, every URL and redirect source of the previous site still answers,
  every sitemap entry of this site answers directly, and the retired RPC interface is not served. Bound by
  `ayokoding-web-be-e2e` (real-corpus config, also against a read-only `BASE_URL`) and by the Go unit and integration
  drivers. The crawl scenarios are added by the P7-Crawl unit.
- [Locale landing page](./entry-pages.feature) — the landing lists each top-level section and each landing path from
  the manifests, with no card for an item the corpus lacks. Bound by `ayokoding-web-fe-e2e` (real-corpus config, browser)
  and by the Go unit and integration drivers. Added by the P5-Surfaces unit.
- [Browse and tools index over HTTP](./entry-pages-http.feature) — the browse page lists each top-level section of a
  locale, and the tools index lists both tools with their descriptions. Bound by `ayokoding-web-be-e2e` (real-corpus
  config) and by the Go unit and integration drivers. Added by the P5-Surfaces unit.
