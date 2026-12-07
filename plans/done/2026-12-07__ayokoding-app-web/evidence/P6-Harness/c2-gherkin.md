# C2 Gherkin: the pixel-diff scenario

## Scenario added

`specs/apps/ayokoding/web/behaviours/parity-tools/parity-tools.feature`, with the exact title from tech-doc 008:

> The pixel diff reports the region of a visible change and ignores noise under the tolerance

Steps: a pair of screenshots in which one block differs; a second pair in which the pixels differ by at most 3 per
channel; the pixel diff command compares both pairs at a tolerance of 8; the first pair reports the bounding box of the
differing block; the second pair reports no differing region. No tag, as the 008 row states.

The annotated `README.md` of the directory names the pixel diff (`specs/.../behaviours/parity-tools/README.md`), and the
behaviours index line does too (`specs/.../behaviours/README.md`).

## Static check

The feature file is already referenced by `@scenario ...parity-tools.feature: *` in the Unit and Integration suites. So
the static check cannot fail on the new scenario, as C2 says for an already-referenced file. The static run that did
execute is `ayokoding-web:test:behaviour:coverage`, inside `ayokoding-web:test:quick` (`c4-test-quick.raw.txt`):
1,032 scenarios checked, no findings.

## Dynamic RED is the proof

Per C2 and C3, the dynamic RED is the proof for this scenario:

- Unit Go: `c3-red-unit-go.raw.txt`, five assertion failures on the new Go tests before GREEN.
- Unit godog: `c3-red-unit-godog.raw.txt`, `pixel-diff exited 2: parity: unknown subcommand "pixel-diff"` before GREEN.
- Integration: `c3-red-integration-undefined.raw.txt`, five undefined steps in strict mode.
- E2E: `c3-red-e2e-undefined.raw.txt`, `Missing step definitions: 5`.

The Integration and E2E bindings are not written; see `blocked-pixel-bindings.md`.

## Exemption (AC-20 design parity)

No Gherkin scenario is added for the page-level design comparison. Tech-doc 008 records AC-20 as plan-level acceptance,
not durable product behaviour. The harness report (`baseline-report.md`) and the exceptions file
(`design-parity-exceptions.md`) are its proof. The feature file has no AC-20 design scenario.
