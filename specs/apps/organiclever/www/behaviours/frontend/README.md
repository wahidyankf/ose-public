# OrganicLever Coming-Soon Gherkin Specs

Gherkin feature files for the OrganicLever coming-soon placeholder page
(`apps/organiclever-www`), served at the domain root while the product is paused.

## Structure

```
specs/apps/organiclever/www/behaviours/frontend/
├── home/                  # Coming-soon placeholder (headline, paused note, no forms)
│   └── home.feature
└── accessibility/         # WCAG AA compliance for the static page
    └── accessibility.feature
```

## Conventions

- **File naming**: `[domain-capability].feature` (kebab-case)
- **Step language**: UI-semantic only — clicks, types, sees, navigates (no HTTP verbs or
  status codes)
- **User story block**: Feature blocks open with a short description or
  `As a … / I want … / So that …`
- **Term discipline**: Step text uses plain coming-soon content terms

## Consumed by

- **Unit**: `apps/organiclever-www/test/unit/steps/` via `@amiceli/vitest-cucumber`
- **E2E**: `apps/organiclever-www-fe-e2e/src/steps/` via `playwright-bdd`

## Related

- **Component specs**: [web component specs](../../architecture.md)
- **Parent**: [behaviour specs](../../README.md)

- [accessibility — organiclever-www Gherkin Domain](./accessibility/README.md) — WCAG accessibility compliance scenarios for the static page
- [home — organiclever-www Gherkin Domain](./home/README.md) — Coming-soon placeholder scenarios
