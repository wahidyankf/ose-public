# P6-Fix-Shell REFACTOR evidence

## What changed

Commit `a5b9052c1` (style(web): match the landing page height to the old landing) carries the landing CSS and
its refactor. The duplicate declarations removed from the landing path card and explore card are:

- `.landing-path-grid .card-title`: `font-size` and `font-weight` removed, because the shared
  `.entry-cards .card-title, .landing-path-grid .card-title` rule already sets them.
- `.landing-path-grid .card` description: `font-size: 0.875rem` and `line-height: 1.25rem` removed, because the
  shared description rule already sets them.

The rule set now carries one `main:has(> .landing-hero)` padding reset, one `.landing-path-grid .card` gap reset,
one path title rhythm rule, one badge rule, and one explore description margin.

## Not yet done

The REFACTOR box also names the duplicate header and phone sheet rules. Those were not reviewed in this unit's
REFACTOR pass, so this box stays open until they are checked against the shell rules.

## Reruns after the refactor

| Scenario or gate                          | Command                                                                                                   | Result                                                                                                                                              |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Harness, unmasked                         | `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1` via `ayokoding-web-fe-e2e:test:e2e:design-parity` | 197 passed (`refactor-run.raw.txt`)                                                                                                                 |
| Harness, masked                           | same, `DESIGN_PARITY_MASK=accepted`                                                                       | 197 passed (`refactor-run.raw.txt`)                                                                                                                 |
| Shell unit scenarios (AYB-068 to AYB-070) | `ayokoding-web:test:quick`                                                                                | exit 0 (`c4-test-quick.raw.txt`)                                                                                                                    |
| Shell integration scenarios               | `ayokoding-web:test:integration`                                                                          | exit 0 (`c4-test-integration.raw.txt`)                                                                                                              |
| Shell E2E scenarios                       | `ayokoding-web-fe-e2e:test:e2e`, three browsers                                                           | all three shell scenarios pass on chromium, firefox, and webkit (`c4-e2e.raw.txt`); one unrelated scenario failed, see the C4 note in `delivery.md` |

## Height and ratio check

The landing values match the pre-refactor final run exactly, so the dedupe changed no rendering. Landing unmasked
ratios: en 375 light 0.083721, dark 0.069570; en 768 light 0.083817, dark 0.060465; en 1280 light 0.051766,
dark 0.044899; id 375 light 0.079018, dark 0.066169; id 768 light 0.080546, dark 0.057525; id 1280 light
0.051810, dark 0.044438. All are below the RED baseline. Locale menu and sheet values also match the final run.
