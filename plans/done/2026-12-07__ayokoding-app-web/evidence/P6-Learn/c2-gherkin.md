# C2 exemption: P6-Learn

## Decision

No scenario is added to `specs/apps/ayokoding/web/behaviours/`. The exemption in the plan applies: AC-20 is plan-level
acceptance of visual parity with the old site, not durable product behaviour, as the AC-20 note in
[008](../../tech-docs/008-bdd-delta-map.md) records. The harness report is the RED proof for each class, and each
class's `*-diff.md` file is its GREEN proof.

## Existing scenarios that the work must keep green

The changed templates keep the hooks that existing bindings read, so no binding changes for presentation alone:

- `data-course`, `data-category`, `data-position`, and `data-prerequisites` (course catalog, course landing, path hub,
  and path steps in `tests/internal/glue/steps_courses.go`);
- `data-canonical-nav`, `data-path-controls`, `data-path-context`, and `data-learning-nav` (course landing and path
  links);
- `data-empty-state` and `data-completed-collection` (empty path category and the completed-course list);
- `data-outline-status` (course landing outline note);
- the progress island hooks `data-progress-control`, `data-progress-region`, `data-progress-slot`,
  `data-progress-status`, `data-progress-blocked`, `data-course-progress`, `data-course-count`, `data-lesson-marker`,
  and `data-total` that `apps/ayokoding-web/assets/js/progress.ts` reads.

If a GREEN step needs to move or rename one of these hooks, the step records the binding that changes, as P6-Content did
in its C2 note, and the change gets its own decision line here.

## Go behaviour that is added

Any Go function a GREEN step adds (for example a group or arc title builder, or a per-course card view) gets a Unit test
written and run red before the function exists. That is the Unit layer of the BDD contract for code, not a new Gherkin
scenario. Its RED and GREEN logs are kept under this folder with the step.
