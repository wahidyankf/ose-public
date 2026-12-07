# Resolved: the Integration and E2E pixel-diff bindings

This note was a blocker. It is resolved, and it is kept for the record.

## What was blocked

The Integration and E2E pixel bindings read checked-in PNG fixtures that the plan named. The fixtures were never created,
because the step that would have written them was denied by the auto-mode classifier. Without them, the Integration and
E2E suites reported the five pixel steps as undefined, and both gates were red.

## How it was resolved

The coordinator's Decision 1 replaced the checked-in fixtures with test-time generation. Both bindings now build their
images in memory or in the test's output directory, and no binary file is committed. The deviation and its checks are in
[fixtures-decision.md](./fixtures-decision.md).

## Record of the gate states

- Integration (`c3-red-integration-undefined.raw.txt`): exit 1, 5 undefined steps. The Integration RED for the tall pair is
  `c3-red-integration-tall.raw.txt`: exit 1, 129 of 130 scenarios pass, and the tall scenario fails on the size check.
- E2E (`c3-red-e2e-undefined.raw.txt`): exit 1, `bddgen` reports `Missing step definitions: 5`. The E2E RED for the tall
  pair is `c3-red-e2e-tall.raw.txt`. Six earlier E2E attempts did not give a behavioural RED: three stopped on harness errors
  in the binding code (attempts 1, 2, and 4), one exposed a WebKit scale bug in the screenshots (attempt 3), and three
  failed on infrastructure (attempt 5, a webServer timeout; attempt 6, a HIPPO disk floor; attempt 7, a held port). Their
  logs are kept as `c3-red-e2e-tall-attempt1` to `attempt7`, with causes in `run-index.md`.

The GREEN runs for all three bindings are in `run-index.md`.
