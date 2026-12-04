# P6C-09 search results query

Row: P6C-09, search dialog states (fix row, owning unit P6-Fix-Misc). The results state uses one query that both sites
list first. This file records that query and what was measured for it.

## Query

- Query: `go` (English, `/en`, 375 px, light theme; the harness class `search dialog results`).
- The harness types the query into each site's dialog, waits for the search response, and captures the list.

## Top three results, old and new (before and after the D43 excerpt change)

| Rank | Old app (FlexSearch)          | New app (before D43)                    | New app (after D43)                     |
| ---- | ----------------------------- | --------------------------------------- | --------------------------------------- |
| 1    | Governed Path                 | Governed Path                           | Governed Path                           |
| 2    | Governance and risk scenarios | Governance and risk scenarios           | Governance and risk scenarios           |
| 3    | Golden-path brief             | Capstone: Status Check with a Goroutine | Capstone: Status Check with a Goroutine |
| 4    | not captured                  | Golden-path brief                       | Golden-path brief                       |

Both sites list "Governed Path" first, so the query meets the row's first-result condition. The third and fourth ranks
differ.

## Excerpts

- Old: a 60-character window around the first match, with an ellipsis on each cut side (the old `createExcerpt`).
- New, before D43: the page description or the body's first words (for example "First program" for a page whose
  description is that phrase).
- New, after D43: the same window rule as the old app over the new body text. The text differs slightly from the old
  window because the new body is plain text from the rendered page, not the Markdown source.

## Measured ratios (search dialog results, en 375 light)

| Run | Change                           | Masked ratio |
| --- | -------------------------------- | ------------ |
| 18  | before D43 (description excerpt) | 0.308492     |
| 35  | after D43 (window excerpt)       | 0.305014     |

The ratio is still above the RED floor. The remaining difference is the list order and the list's row count, so the
row stays open in the exceptions file (P6C-09, ranking). Ranking is not reproduced because the old index is FlexSearch
(`tokenize: "forward"`, fields title and content); matching its within-field scores would need a FlexSearch-equivalent
engine, which this unit does not build.

## Empty state

The empty-state class shows the no-results copy on both sites (en "No results found", id "Tidak ada hasil"). The empty
class has no ranking to compare. Run 18 measured it at ratios 0.006417 to 0.026 with heights equal.

## Scope

Local evidence for the harness run. It contains no secrets and no reader data. The source runs are
`local-tmp/p6-fix-rest/run-18` and `local-tmp/p6-fix-rest/run-35`.
