# C2 Gherkin: path landing progress

- Scenario added to `specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature`:
  "A path landing shows the reader's stored progress", tagged `@real-corpus`, with the behaviour id `AYB-064`.
- ID choice: `AYB-063` is the highest id in use in `specs`, `apps`, and `plans` at the time of writing, so `AYB-064`
  is the next free number (008, "the next free numbers after AYB-063"). A check of the working tree found no other use.
- Steps (the same wording in every layer):
  - Given the reader has completed lessons of a core course in this browser
  - When the reader opens the landing page of a path that contains the course
  - Then the start card counts the core courses the reader has finished
  - And each phase counts the courses the reader has finished
  - And each course row reads "In progress" or "Done" from its completed lessons
- Bindings for the four layers come in C3 (Vitest, Unit godog, Integration godog, Playwright E2E). The file is already
  referenced by the behaviours README, so the README needs no new link; its description line is updated with the
  scenario.
- Pixel rows (P6L-01 and P6L-03 to P6L-07) get no scenario (008, "A pixel row has no scenario: the harness diff is its
  RED proof"). P6L-08 is the only behaviour row of this unit.
- RED proof: the dynamic RED of C3 (the step bindings fail because the path markup carries no progress hooks), as
  the plan's C2 note says.
