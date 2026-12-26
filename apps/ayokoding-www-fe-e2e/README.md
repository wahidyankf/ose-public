# ayokoding-www-fe-e2e

Dedicated Playwright adapter for the Go rewrite's public browser boundary. It proves the corpus's browser scenarios through a
real browser against the real Go server. The HTTP-only scenarios are bound by `ayokoding-www-be-e2e`.

## Targets

| Target                    | What it runs                                                                                                                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `typecheck`               | `pnpm exec tsc --noEmit`                                                                                                                                                                              |
| `lint`                    | `pnpm exec oxlint -c ../../.oxlintrc.json --deny-warnings --type-aware --report-unused-disable-directives .`                                                                                          |
| `test:quick`              | `typecheck`, `lint`, `test:behaviour:coverage`, and `browser-fonts.test.mjs`. It starts no server and no browser.                                                                                     |
| `test:e2e`                | `bddgen` and `playwright test` on `playwright.real-corpus.config.ts`, for Chromium, Firefox, and WebKit, on port 3191. `dependsOn` the `build` target of `ayokoding-www`. The command builds nothing. |
| `test:behaviour:coverage` | `./rhino behaviour coverage validate`                                                                                                                                                                 |
| `test:e2e:ui`             | The real-corpus config in Playwright UI mode                                                                                                                                                          |
| `test:e2e:report`         | The Playwright HTML report                                                                                                                                                                            |
| `deps:audit`              | `pnpm audit --audit-level=low`                                                                                                                                                                        |

Layers this home omits, and why:

- **Unit and Integration.** The `ayokoding-www` Go module owns both layers.

## Corpus and config

The home consumes `specs/apps/ayokoding/www/behaviours/` and owns no corpus. `playwright.real-corpus.config.ts` binds every
feature file except the nine HTTP-only files, which `ayokoding-www-be-e2e` binds, and `operations/operational-readiness.feature`,
whose steps only the Go suite binds. Its tag expression is `not @fixture`: every other scenario runs on the real corpus, and no tag
that waits for a later unit remains in the corpus.

Steps find their witnesses in the real corpus by rule (`tests/e2e/support/witness.ts`), never by a copied title or slug. The
three AC-22 scenarios (`A real lesson shows its outline, copyable code, and previous and next links`, `The catalog opens a
real course and a real path from their cards`, and `Completion on a real lesson survives a reload`) use the finders for a
lesson with headings, code, and a lesson on each side, for the first course and path cards, and for a published lesson.

The config has one `bdd-<browser>` project and one `specs-<browser>` project per browser. The `specs-<browser>` projects run
`tests/e2e/browser-progress.spec.ts` and `tests/e2e/playwright-owned-server.spec.ts`. The htmx fragment spec moved to the
HTTP home (`ayokoding-www-be-e2e`) in `P5-Surfaces`, as request-level tests.

`playwright.fixture.config.ts` runs the browser scenarios that need the parity fixture (`AYOKODING_WEB_FIXTURE=parity`, port
3191): those tagged `@fixture`, which have no real-corpus witness.

## Browser fonts

The app ships no text font: its stack is `ui-sans-serif, system-ui, sans-serif`, so each browser sets text in the font the host's
fontconfig names for the generic sans family. The scenarios that count the lines of a title (AYB-114) or compare the tops of fields
(AYB-102) measure that font. On Linux both Playwright configs launch every browser with `FONTCONFIG_FILE` set to
`fonts/browser-fonts.conf` (see `browser-fonts.ts`), which keeps the host's configuration and puts WenQuanYi Zen Hei, the font
`pnpm exec playwright install-deps` installs for the browsers, ahead of every other sans family. A host that also carries DejaVu Sans, as the
GitHub-hosted ubuntu runner does, then sets the same text as one that does not. `tests/e2e/font-environment.spec.ts` fails when the
pin does not reach a browser, before a layout scenario reports the symptom as a wrong line count.

`browser-fonts.test.mjs` runs in `test:quick`, so every pull request checks that no comment in the font configuration
is unterminated, holds two hyphens in a row, or ends in a hyphen. Two hyphens in a row inside a comment is the defect
that broke the configuration before. The test does not parse the whole file: `font-environment.spec.ts` parses it in a
browser, in the e2e lane.

## Server and settings

- Playwright starts the built Go binary on port 3191 with `reuseExistingServer: false`. This home has no `BASE_URL` mode,
  and always starts its own server.
- `retries: 0`, `trace: "retain-on-failure"`, one worker, no `test.skip`.
- Timeouts: the test timeout is 15 s and the server-start timeout is 10 s. The measured basis is in
  [server-start-measure.txt](https://github.com/wahidyankf/ose-public/blob/96ce3b6fdc27a061089357314510db52be2e3ec1/plans/done/2026-12-07__ayokoding-app-web/evidence/P3-E2E/server-start-measure.txt).
- The browsers must be installed on the host (`pnpm exec playwright install`). The repository's CI action runs the same command.

## Layout

- `tests/e2e/steps/*.steps.ts`: one step file per browser domain.
- `tests/e2e/support/*.ts`: per-test state, storage records, network recording, and owned-server helpers. No
  `Given`/`When`/`Then` calls live there.
- `tests/e2e/*.spec.ts`: the three ordinary specs above.
- `tests/e2e/fixtures/`: suite-owned storage-record fixtures.
