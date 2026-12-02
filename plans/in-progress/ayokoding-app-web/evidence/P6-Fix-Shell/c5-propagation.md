# P6-Fix-Shell C5 propagation

## Documents changed

| File                                  | Change                                                                                                                                                                                                                                                             | Words after                  |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| `apps/ayokoding-web/README.md`        | Adds one shell bullet (locale menu and phone sheet, in `layout.html` and `assets/js/mobile-nav-width.ts`). Adds one sentence on `DESIGN_PARITY_MASK=accepted` (D27), in the test-targets section. Shortens the `cmd/parity` redirect-export sentence to make room. | 950 (limit 950)              |
| `apps/ayokoding-web-fe-e2e/README.md` | Adds the same mask-mode sentence to the design-parity entry: closing mode with `DESIGN_PARITY_MASK=accepted`, RED and noise mode when unset.                                                                                                                       | see `c5-word-budget.raw.txt` |

## Checks

| Check                      | Command                                                                                                                     | Result                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| README index               | `./rhino md readme-index validate`                                                                                          | exit 0 (`c5-readme-index.raw.txt`) |
| Word budget                | `./rhino governance word-budget validate`                                                                                   | exit 0 (`c5-word-budget.raw.txt`)  |
| Named files and keys exist | `mobile-nav-width.ts` and the `ayokoding-mobilenav-width` key; `DESIGN_PARITY_MASK` in `tests/e2e/support/design-parity.ts` | present                            |

## Not changed

No other document was changed in this pass. The delivery plan's own notes are updated in the plan itself, not here.
