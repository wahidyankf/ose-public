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

## Empty copy (P6C-09, empty copy closed)

The empty state now follows the mounted locale. `handleSearch` and the fragment pass the locale (`Lang`), derived from the
`HX-Current-URL` of the request (`fragmentLocale`), and `search.html` renders:

- `en`: "No results found" (old `noResults` in `apps/ayokoding-www/src/features/i18n/core/translations.ts`)
- `id`: "Tidak ada hasil" (old `noResults`, id)

Proof, at the lowest layer: `TestSearchFragmentEmptyStateFollowsLocale` in `search_fragment_test.go` (two subtests, an
English mount and an Indonesian mount). RED: `fix-p6c09-red.raw.txt` (EXIT=1, the Indonesian copy was missing).
GREEN: `fix-p6c09-green.raw.txt` (EXIT=0), `fix-web-pkg-green.raw.txt` (EXIT=0, the whole web package).

## Evidence that does exist

- The e2e suite `ayokoding-web-fe-e2e:test:e2e` passed on the final code head 812a5fb22 (`c4-final-fe-test-e2e.raw.txt`:
  291 and 9 passed, zero skipped, zero flaky). The search steps in
  `apps/ayokoding-web-fe-e2e/tests/e2e/steps/search.steps.ts` check the `data-search-empty` marker.
- The Go unit target passed on the final code head (`c4-final-test-quick.raw.txt`, EXIT=0).
- No RED exists for the dialog styling. The change is presentation, and the C2 exemption applies. The reviewer should
  decide whether this is enough, because there is no visual proof of the open state.

## Residual rows

P6C-09 keeps one part open: the open, results, and empty states are not captured by the whole-page harness, so no pixel
proof exists for the dialog. P6C-10 (JS behaviour not compared). In `evidence/P6-Harness/design-parity-exceptions.md`,
both pending.
