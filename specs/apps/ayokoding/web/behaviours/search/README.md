# Search Behaviours

> **Audience**: Engineers, Technical Product/Project Managers
>
> **Plain-language summary**: Readers can find lessons and tools in their selected language using
> the familiar keyboard-accessible search dialog.

## Contents

- [Search](./search.feature) — dialog focus and its Tab trap, arrow-key result navigation, the polite result count,
  locale-scoped results, empty input, result selection, tool discovery, and a page that exists only in the real corpus. Bound by `ayokoding-web-fe-e2e` (browser) and the
  Go unit and integration drivers. Bindings are implemented.
- [Search over HTTP](./search-http.feature) — the search page route for a query, without the dialog, and the
  Indonesian trees staying within their locale. Bound by `ayokoding-web-be-e2e`, and by the Go unit and integration
  drivers. Bindings are implemented.
