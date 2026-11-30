# Search dialog: design-parity diff and limit

## The harness cannot compare the dialog

The design-parity harness captures whole pages in the closed state (`apps/ayokoding-web-fe-e2e/tests/e2e/design/`). The
search dialog is hidden on every captured page, so the open state, the results state, and the empty state are never in a
capture. No harness row covers them, and the RED and GREEN for the dialog are not pixel diffs. This is recorded as a
limit, not as a pass. The unit-level evidence is below.

## What changed (presentation, from the old app's classes by name)

Old source: `apps/ayokoding-www/src/features/search/shell/search-dialog.tsx` (cmdk `CommandDialog`), with
`libs/web-ui/src/primitives/command/command.tsx` and `libs/web-ui/src/primitives/dialog/dialog.tsx` for the overlay and
the card.

| Part        | Old class (by name)                                                                                                    | New rule in `site.css`                                                                                                                                                  |
| ----------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overlay     | `fixed inset-0 z-50 bg-black/50` (`DialogOverlay`)                                                                     | `div[data-search-dialog]`: fixed, inset 0, z 50, `rgb(0 0 0 / 0.5)`                                                                                                     |
| Card        | `fixed top-[50%] left-[50%] ... max-w-[calc(100%-2rem)] ... rounded-lg border bg-background p-6 shadow-lg sm:max-w-lg` | `div[data-search-card]`: centred with translate, width 100%, `max-width: calc(100% - 2rem)`, 32rem from 40rem, `border`, `0.5rem` radius, `--ayk-bg`, `--ayk-shadow-lg` |
| Input row   | `h-12 border-b px-3`, input `h-10 py-3 text-sm`, placeholder muted                                                     | `div[data-search-card] form` (3rem, bottom border), input `[type=search]` (2.5rem, 0.875rem), `::placeholder` `--ayk-muted-fg`                                          |
| Result list | `max-h-[300px] overflow-y-auto`, item `rounded-sm px-2 py-1.5 text-sm`, selected `bg-accent`                           | `[data-search-results-live]` (300px, scroll), `ul[data-search-results] li` (0.375rem, 0.5rem, 0.875rem, hover `--ayk-accent`)                                           |
| Empty       | `py-6 text-center text-sm` (`CommandEmpty`)                                                                            | `[data-search-empty]`: `1.5rem 0`, centred, 0.875rem                                                                                                                    |

The card gained the markup it needs: `div[data-search-card]` with `role="dialog" aria-modal="true"` and an
`aria-label` that is "Cari" for `id` and "Search" otherwise, in `apps/ayokoding-web/internal/web/templates/layout.html`.

The empty copy changed from "No results." to "No results found" in
`apps/ayokoding-web/internal/web/templates/search.html`. The old English copy is `noResults` in
`apps/ayokoding-www/src/features/i18n/core/translations.ts`. The old Indonesian copy is "Tidak ada hasil". The search
fragment has no locale, so the new app shows English for `id` too. This is residual P6C-09.

## Evidence that does exist

- The e2e suite `ayokoding-web-fe-e2e:test:e2e` passed with 288 and 9 tests and no skipped or flaky counts (`evidence/P6-Content/c4-fe-test-e2e.raw.txt`). The search steps in `apps/ayokoding-web-fe-e2e/tests/e2e/steps/search.steps.ts` check the `data-search-empty` marker among others.
- The Go unit target passed in `c4-test-quick-2.raw.txt`. `search_fragment_test.go` and `server_test.go` check the
  `data-search-empty` marker, and the godog step `steps_search.go` does too.
- No RED exists for the dialog styling. The change is presentation, and the C2 exemption applies. The reviewer should
  decide whether this is enough, because there is no visual proof of the open state.

## Residual rows

P6C-09 (open, results, and empty states not captured; empty copy not localized) and P6C-10 (JS behaviour not compared). In
`evidence/P6-Harness/design-parity-exceptions.md`, all pending.
