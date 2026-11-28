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
  preservation, a fixture-only redirect (`@fixture`), and a legacy archived page. Bound by `ayokoding-web-be-e2e`, and by
  the Go unit and integration drivers. Bindings are implemented.
- [URL compatibility](./url-compatibility.feature) — a temporary redirect of the previous site answers 308, and a
  redirect chain reaches a successful page within five hops. Bound by `ayokoding-web-be-e2e` (real-corpus config) and by
  the Go unit and integration drivers. The other AC-15 scenarios of this feature are added by a later unit.
