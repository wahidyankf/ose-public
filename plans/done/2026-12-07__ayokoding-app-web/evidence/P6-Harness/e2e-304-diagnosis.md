# Firefox 304 in the fe-real-corpus suite: diagnosis and fix

## Failure

`npm exec nx -- run ayokoding-web-fe-e2e:test:e2e` exited 1 (`c4-fe-test-e2e-final.raw.txt`): 15 failures, all in project
`bdd-firefox` of the `fe-real-corpus` suite, each `expect(statusOf(page)).toBe(200)` receiving 304. Chromium, WebKit, and
the 12 parity-tools scenarios passed.

## Root cause

Not a cache shared across tests, and not test order. It is one page navigating to the same URL twice.

1. The server answers every page with `ETag` and `Cache-Control: public, max-age=0, must-revalidate`, the contract pinned
   by `discovery/http-caching.feature` (P5-Cache, #802).
2. The failing scenarios open the same route in a Given and again in a When (for example `content.steps.ts` lines 28 and
   32: `gotoPage(page, primaryCourse().course.route)` twice). The second navigation revalidates the cached copy.
3. Chromium and WebKit report the cached document as status 200. Firefox reports the server's 304 to
   `response.status()`. `gotoPage` records that status, and `statusOf(page)` asserts 200.
4. A fresh browser context does not share the entry: the probe's new-context navigation returns 200 in every browser.
5. Scenarios that install a route recorder (`installRecorder`) were not among the failures; the likely reason, not tested here, is that Playwright disables the HTTP cache while a
   route is installed.

Why it was not seen earlier: the last fe-home run before this one is P5-Surfaces (`c4r5-fe-e2e.raw.txt`, 267 passed), which
predates the validators from #802. P5-Cache and P5-Gate did not run the fe home (`P5-Cache/c4-exits.txt`: "not run (not
affected)"). So the defect arrived with #802 and was first exposed by the first fe-home run after it, this unit's.

## Evidence

| Step                                            | Command shape (all under `./hippo run --class ephemeral --resource-tier heavy --disk-path .`)                                                                                                                                                        | Exit                     | Log                                           |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------- |
| Probe, one page, same URL twice, three browsers | `node e2e-304-probe.js <repo>` against the built server                                                                                                                                                                                              | 0                        | `e2e-304-probe.raw.txt`                       |
| RED 1, firefox, three failing specs             | `--cwd apps/ayokoding-web-fe-e2e -- sh -c 'npx bddgen --config=playwright.real-corpus.config.ts && npx playwright test --config=playwright.real-corpus.config.ts --project=bdd-firefox content-rendering course-catalog-and-paths browser-progress'` | 1 (14 failed, 22 passed) | `e2e-304-repro-1-firefox-three-specs.raw.txt` |
| RED 2, fixture config, firefox                  | `npx bddgen --config=playwright.fixture.config.ts && npx playwright test --config=playwright.fixture.config.ts --project=bdd-fixture-firefox`                                                                                                        | 0 (3 passed)             | `e2e-304-repro-2-fixture-firefox.raw.txt`     |
| RED 3, one scenario alone, firefox              | `npx playwright test --config=playwright.real-corpus.config.ts --project=bdd-firefox -g "A section lists its pages by authored title and order"`                                                                                                     | 1 (1 failed, 304)        | `e2e-304-repro-3-single-scenario.raw.txt`     |
| GREEN 1, same single scenario after the fix     | same as RED 3                                                                                                                                                                                                                                        | 0 (1 passed)             | `e2e-304-green-1-single-scenario.raw.txt`     |
| GREEN 2, same three specs after the fix         | same as RED 1                                                                                                                                                                                                                                        | 0 (36 passed)            | `e2e-304-green-2-firefox-three-specs.raw.txt` |
| GREEN 3, full target                            | `npm exec nx -- run ayokoding-web-fe-e2e:test:e2e`                                                                                                                                                                                                   | 0 (285 + 9 passed)       | `e2e-304-green-3-full-fe-test-e2e.raw.txt`    |
| typecheck                                       | `npm exec nx -- run ayokoding-web-fe-e2e:typecheck`                                                                                                                                                                                                  | 0                        | `e2e-304-green-4-typecheck.raw.txt`           |
| lint                                            | `npm exec nx -- run ayokoding-web-fe-e2e:lint`                                                                                                                                                                                                       | 0                        | `e2e-304-green-5-lint.raw.txt`                |

Probe output, in short (`GET /en/learn/courses`, same page, then a new context):

- firefox: first 200, second 304 (no `If-None-Match` visible to Playwright), new context 200.
- chromium: 200, 200 (the second request sent `If-None-Match`), 200.
- webkit: 200, 200, 200.

RED 3 fails alone, so order, worker layout, and earlier tests do not matter.

## Independence from this branch

- The failing steps (`content.steps.ts`, `courses.steps.ts`, `progress.steps.ts`, `routes.steps.ts`), `support/http.ts`, the
  feature files they bind, and `playwright.real-corpus.config.ts` (before this fix) have no diff against HEAD.
- This branch's changes touch `project.json` (a new `test:e2e:design-parity` target), `parity-tools.steps.ts`, the
  parity-tools feature, and `apps/ayokoding-web/{cmd,internal}/parity` and tests. None of them is read by RED 3, which runs
  one non-parity scenario against a server binary whose serving code (everything outside `internal/parity` and
  `cmd/parity`) has no diff against HEAD.
- Proved: the failure reproduces with a single scenario and the unchanged config. Not proved: a run on a clean `main`
  checkout. No second worktree and no stash was allowed, so the claim rests on the file-level diff above, not on a
  main-checkout run.

## Fix

`apps/ayokoding-web-fe-e2e/playwright.real-corpus.config.ts`: the Firefox projects (`bdd-firefox`, `specs-firefox`) launch
with `firefoxUserPrefs` `browser.cache.disk.enable=false` and `browser.cache.memory.enable=false`, so a repeat navigation
sends no conditional request. No assertion, retry, wait, or skip changed; the conditional-GET contract in the Go server is
untouched and stays pinned by `http-caching.feature` in the HTTP home. The fixture config is unchanged: RED 2 shows it passes
(none of its three scenarios navigates the same URL twice).

Limit: a future fixture scenario that opens the same route twice in Firefox will need the same two prefs in
`playwright.fixture.config.ts`.
