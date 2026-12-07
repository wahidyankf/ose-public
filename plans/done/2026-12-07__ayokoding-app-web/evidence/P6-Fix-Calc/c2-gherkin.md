# P6-Fix-Calc C2 Gherkin

C2 writes the five scenarios of the BDD delta map (008, "Scenarios added by the Phase 6 fix units") into
`specs/apps/ayokoding/web/behaviours/tools/cost-of-living-calculator.feature`, with one edit and four additions. The
annotated `specs/apps/ayokoding/web/behaviours/tools/README.md` is updated for the new contents. C2 adds Gherkin only;
no `@scenario` reference line is added here (the first binding step of each layer adds it, in C3).

## Scenarios

| Row    | Action | Behaviour id | Scenario title                                                                               | Tags |
| ------ | ------ | ------------ | -------------------------------------------------------------------------------------------- | ---- |
| P6P-08 | edit   | AYB-025      | Calculator costs, savings, and minimum qualifying role match the published reference results | none |
| P6P-10 | add    | AYB-064      | The savings table can be sorted in either direction                                          | none |
| P6P-11 | add    | AYB-065      | The minimum-role tab shows the inputs of the chosen baseline                                 | none |
| P6P-12 | add    | AYB-066      | A reader can clear the region filter                                                         | none |
| P6P-12 | add    | AYB-067      | A country that moves the region says so                                                      | none |

The ids are the next free numbers after AYB-063. The check was made on the worktree at C2, with no other AYB id
present in `specs/apps/ayokoding/web/` and no concurrent edit to the feature file.

## The edit (P6P-08)

The AYB-025 step `Then` now lists the figures the reference vectors check: "the displayed costs, savings, annual gross,
total compensation, percent of net, and minimum qualifying role match that vector". The scenario title is unchanged, and
the row's binding ("Reference vectors add annual gross, total compensation, and percent of net") applies to the Unit
and Integration bindings in the GREEN and RED steps.

## AYB-067 wording

AYB-067 starts from a reader who has not chosen a region. The old country list is scoped to the chosen region, so a
reader who has a region cannot pick a country that moves it. The Given line is therefore "a reader has not chosen a
region", the When line is "the reader selects a country", and the Then line is "the tool states that the region changed
to match the country". The same wording is in the feature file, the Unit and Integration glue, and the E2E step.

## Static RED: recorded choice

The feature file is already referenced by the harness bindings, so the rhino static check (`--rules B01,B02,B03`) cannot
report the four additions as unbound. Per the amendment contract (C2), the dynamic RED of C3 is the RED proof for these
scenarios, and this unit records that choice. The static check is run on the final head in C4 as part of
`ayokoding-web:test:behaviour:coverage`.

## Rows without a scenario

P6G-02 (default cost tab) is a pixel and structure row. It has no scenario, per the BDD delta map, and its proof is the
harness cell, the page height, and the landmark count of D26.
