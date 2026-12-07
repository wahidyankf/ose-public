# C2 exemption: P6-Pages

## Decision

No scenario is added to `specs/apps/ayokoding/web/behaviours/`. The exemption in the plan applies: AC-20 is plan-level
acceptance of visual parity with the old site, not durable product behaviour, as the AC-20 note in
[008](../../tech-docs/008-bdd-delta-map.md) records. The harness report is the RED proof for each class
(`red-baseline-report.md`, with the P6-Pages rows in `red-pages-rows.md`), and each class's `*-diff.md` file is its
GREEN proof.

## Existing scenarios that the work must keep green

The changed templates keep the hooks that existing bindings read, so no binding changes for presentation alone:

- the entry pages: `data-landing-hero` (landing), `data-landing-path` and `data-landing-section` (landing cards),
  `data-browse-section` (browse list), `data-tool` (tools index), and the `data-tools-teaser` landmark, read by the
  locale landing and browse scenarios in `navigation/entry-pages.feature` and `navigation/entry-pages-http.feature`;
- the 404 page: `lang` on the document, `data-usable-nav`, and the `/en/learn/courses` link, read by
  `tests/internal/glue/steps_content.go` (the "localized found page usable navigation" step) and the 404 status step;
- the tool pages: `data-tool-filters`, `data-tool-results`, `data-tool-estimate`, `data-empty-state`,
  `data-invalid-filters`, `data-count`, and `data-count-pattern`, read by the AI benchmark and calculator scenarios and
  by `apps/ayokoding-web-be-e2e` htmx fragment checks. Their fe-side steps are in
  `apps/ayokoding-web-fe-e2e/tests/e2e/steps/tools.steps.ts`.
- the URL and codec contracts (`data-encoded-state`, the `hx-*` attributes, and the `HX-Push-URL` header) that the
  tool fragments carry. These are the behaviour the scenarios in `tools/` prove, so a GREEN step does not change the
  codec, the query keys, or the fragment routes.

If a GREEN step needs to move or rename one of these hooks, the step records the binding that changes, as P6-Content
did in its C2 note, and the change gets its own decision line here.

## Go behaviour that is added

Any Go function a GREEN step adds (for example a sidebar for the not-found page, an error page renderer, or a view
builder for a tool) gets a Unit test written and run red before the function exists. That is the Unit layer of the BDD
contract for code, not a new Gherkin scenario. Its RED and GREEN logs are kept under this folder with the step.

## The 500 page

The 500 page has no harness class, because no route on either site returns a 500 on the real corpus. Its residual is an
exceptions row, not a scenario. See the C1 note in `c1-start.md`.
