# OSE Web (Phoenix) — `api` perspective Gherkin

GraphQL HTTP-semantic Gherkin scenarios for `ose-web`. Step style: `sends POST`,
`status code`, `response body`. Background: `Given the API is running`. Consumed by
`apps/ose-web-be-e2e` (Playwright GraphQL HTTP).

> **Slug note**: this perspective is `api`, not `be`. The Absinthe layer runs
> **inside** the same Phoenix process as the LiveViews — there is no separate backend
> container. See [`../../architecture.md`](../../architecture.md) for the
> slug-vs-container distinction.

Organized per bounded context (one folder per BC).

## Coverage

| Bounded Context | Folder           | Feature             | Behaviour IDs                                                   |
| --------------- | ---------------- | ------------------- | --------------------------------------------------------------- |
| content         | `content/`       | `content-retrieval` | OSE-WEB-001, OSE-WEB-002, OSE-WEB-003, OSE-WEB-011, OSE-WEB-012 |
| search          | `search/`        | `search`            | OSE-WEB-004                                                     |
| rss-feed        | `rss-feed/`      | `rss-feed`          | OSE-WEB-005                                                     |
| seo             | `seo/`           | `seo`               | OSE-WEB-006, OSE-WEB-017                                        |
| health          | `health/`        | `health`            | OSE-WEB-007, OSE-WEB-016                                        |
| static assets   | `static-assets/` | `static-assets`     | OSE-WEB-013                                                     |
| security        | `security/`      | `security-headers`  | OSE-WEB-014                                                     |
| routing         | `routing/`       | `routing`           | OSE-WEB-015                                                     |
| operations      | `operations/`    | `operations`        | OSE-WEB-018                                                     |

## File naming

`[domain-capability].feature` (kebab-case). Stay HTTP-semantic — no UI clicks or
browser state. Refer to GraphQL operations (`page(slug:)`, `updates`, `search`) or
HTTP paths (`/feed.xml`, `/sitemap.xml`, `/robots.txt`, `/health`).

## Adding a feature file

1. Identify the bounded context (e.g. `content`, `health`).
2. Create the folder if it does not exist.
3. Create the `.feature` file: `<domain-capability>.feature`.
4. Open with `Feature:` then a user story block.
5. Use `Given the API is running` as the first Background step.
6. Use only HTTP-semantic steps — no UI verbs.

## Related

- **Parent**: [`../../README.md`](../../README.md)
- **web perspective counterpart**: [`../../web/gherkin/`](../frontend/README.md)
- [content](./content/) — platform-be Gherkin Domain
- [health](./health/) — platform-be Gherkin Domain
- [operations](./operations/) — platform-be Gherkin Domain
- [routing](./routing/) — platform-be Gherkin Domain
- [rss-feed](./rss-feed/) — platform-be Gherkin Domain
- [search](./search/) — platform-be Gherkin Domain
- [security](./security/) — platform-be Gherkin Domain
- [seo](./seo/) — platform-be Gherkin Domain
- [static-assets](./static-assets/) — platform-be Gherkin Domain
