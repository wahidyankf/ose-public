# Phase 6 gate: owner decision

Decision date: 2026-12-01. The owner reviewed `owner-review-table.md` and decided to follow every recommendation in it.
All 14 "accept" rows are accepted. All 21 "fix" rows become new units appended to Phase 6, and every one is fixed
before cutover. None is waived. For a row that the table marks "needs a plan decision", the owner accepted the
recommendation and the decision proposed in the row's reason column.

Where a row's reason column states no concrete decision, the plan records an agent decision (D26 to D31 in
[005](../../tech-docs/005-decisions-and-file-impact.md#decision-record)). Each is marked "agent decision, owner may
veto at the Phase 6 Gate re-check". The table below does not change the rows' content; it only records the outcome
and names the unit that owns each fix.

Rows closed by this decision: the 14 accepted rows below. Rows still open: the 21 fix rows, until the unit that owns
each one is delivered and the full harness is rerun at the Phase 6 Gate re-check. The status column of
`../P6-Harness/design-parity-exceptions.md` is updated row by row when each unit closes its rows, and for the 14
accepted rows at the re-check.

## Accepted (14)

| ID     | Decision | Owning unit | Reason recorded by the owner's acceptance                                                    |
| ------ | -------- | ----------- | -------------------------------------------------------------------------------------------- |
| P6S-01 | accepted | none        | AYB-014 asserts the labels Home and Courses; the old labels would change that scenario       |
| P6S-04 | accepted | none        | the English landing contract forbids the about-ayokoding link                                |
| P6S-05 | accepted | none        | System is a feature choice, not a visual match; the theme default is Decision 5(a)           |
| P6S-06 | accepted | none        | most items closed in P6-Content (P6C-04 to P6C-08); the rest sit in P6C-10 and P6L-03        |
| P6C-03 | accepted | none        | landmarks and headings match; focus order is the only residue                                |
| P6C-10 | accepted | none        | a drag interaction that a page capture cannot show; no pixel gap is measured                 |
| P6C-11 | accepted | none        | 250 px is the old app's DEFAULT_WIDTH (the binding change is recorded for review)            |
| P6C-12 | accepted | none        | `storage_notice_test.go` covers the blocked state; the old slot is empty while storage works |
| P6L-02 | accepted | none        | heights are within 1 percent at every width, and each cell is at or below RED                |
| P6P-01 | accepted | none        | heights match, and each cell is at or below RED                                              |
| P6P-02 | accepted | none        | heights match at 768 and 1280, and the 375 gap is 16 and 24 px                               |
| P6P-03 | accepted | none        | the old 404 is English in both locales; matching would replace the Indonesian copy           |
| P6P-06 | accepted | none        | the Go composite tiering is pinned by its tests; the consensus rule would change results     |
| P6G-01 | accepted | none        | heights match, and the pixel residual is 2 percent of pixels or less                         |

## Fix (21)

| ID     | Decision | Owning unit    | Plan decision (from the table) and where it is recorded                                    |
| ------ | -------- | -------------- | ------------------------------------------------------------------------------------------ |
| P6S-02 | fix      | `P6-Fix-Shell` | none needed                                                                                |
| P6S-03 | fix      | `P6-Fix-Shell` | none needed                                                                                |
| P6S-07 | fix      | `P6-Fix-Shell` | none needed                                                                                |
| P6P-05 | fix      | `P6-Fix-Shell` | none needed                                                                                |
| P6L-01 | fix      | `P6-Fix-Learn` | none needed                                                                                |
| P6L-03 | fix      | `P6-Fix-Learn` | none needed                                                                                |
| P6L-04 | fix      | `P6-Fix-Learn` | none needed                                                                                |
| P6L-05 | fix      | `P6-Fix-Learn` | none needed                                                                                |
| P6L-06 | fix      | `P6-Fix-Learn` | none needed                                                                                |
| P6L-07 | fix      | `P6-Fix-Learn` | none needed                                                                                |
| P6L-08 | fix      | `P6-Fix-Learn` | adds a unit: the path landing shows stored browser progress (bound to the progress script) |
| P6P-08 | fix      | `P6-Fix-Calc`  | new computation: D30                                                                       |
| P6P-09 | fix      | `P6-Fix-Calc`  | new computation: D30                                                                       |
| P6P-10 | fix      | `P6-Fix-Calc`  | state design: D31                                                                          |
| P6P-11 | fix      | `P6-Fix-Calc`  | none needed                                                                                |
| P6P-12 | fix      | `P6-Fix-Calc`  | none needed                                                                                |
| P6G-02 | fix      | `P6-Fix-Calc`  | a fix unit, not an accepted gap                                                            |
| P6P-04 | fix      | `P6-Fix-Misc`  | capture method: D28                                                                        |
| P6P-07 | fix      | `P6-Fix-Misc`  | tied to the accepted P6P-06: D29                                                           |
| P6C-09 | fix      | `P6-Fix-Misc`  | none needed                                                                                |
| P6G-03 | fix      | `P6-Fix-Misc`  | none needed                                                                                |

## Decisions that bind every fix unit

- **D26** sets the bar a pixel fix row must meet to close (noise floor, with the accepted differences masked).
- **D27** says how the harness masks the accepted differences in a closing run.
- No fix unit may accept, waive, or re-scope a row. A cell that cannot reach the bar returns to the owner at the
  Phase 6 Gate re-check with its isolated cause.
