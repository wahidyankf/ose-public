# OSE Web (Phoenix) — `web` perspective Gherkin

LiveView UI-semantic Gherkin scenarios for `ose-web`. Step style: `clicks`, `types`,
`sees`, `navigates`. Background: `Given the app is running`. Consumed by
`apps/ose-web-fe-e2e` (Playwright).

Organized per bounded context (one folder per BC).

## Coverage

| Bounded Context | Folder         | Features                       | Behaviour IDs            |
| --------------- | -------------- | ------------------------------ | ------------------------ |
| landing         | `landing/`     | `landing-page`                 | OSE-WEB-008              |
| search          | `search/`      | `search-page`, `search-dialog` | OSE-WEB-010, OSE-WEB-023 |
| diagrams        | `diagrams/`    | `diagrams`                     | OSE-WEB-019              |
| site-chrome     | `site-chrome/` | `theme-toggle`, `site-header`  | OSE-WEB-021, OSE-WEB-022 |

Page-rendering scenarios (`OSE-WEB-009`: about, updates, unknown update) live
once in the api corpus
(`../../backend/content/content-retrieval.feature`), ported from the retired `ose-www` corpus;
the `ose-web-fe-e2e` home implements their browser bindings there.

## File naming

`[domain-capability].feature` (kebab-case). Stay UI-semantic — no HTTP, no GraphQL
operation names.

## Adding a feature file

1. Identify the bounded context (e.g. `landing`, `content`).
2. Create the folder if it does not exist.
3. Create the `.feature` file: `<domain-capability>.feature`.
4. Open with `Feature:` then a user story block (`As a … / I want … / So that …`).
5. Use `Given the app is running` as the first Background step.
6. Use only UI-semantic steps — no `sends POST`, no operation names.

## Related

- **Parent**: [`../../README.md`](../../README.md)
- **api perspective counterpart**: [`../../api/gherkin/`](../backend/README.md)
- [landing](./landing/README.md) — platform-web Gherkin Domain
- [diagrams](./diagrams/README.md) — platform-web Gherkin Domain
- [search](./search/README.md) — platform-web Gherkin Domain
- [site-chrome](./site-chrome/README.md) — platform-web Gherkin Domain
