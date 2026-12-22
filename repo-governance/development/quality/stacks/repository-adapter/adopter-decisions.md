---
description: >-
  Records each choice the adopted stack standards leave open, and each local rule stronger than the catalog, with its
  reason.
when_to_use: >-
  Use when a stack standard asks for an adopter decision, or before changing a test framework, library, runner, or
  coverage rule here.
---

# Adopter Decisions

Adoption never loosens a stronger local rule. Each row below is one decision and its reason.

## Stack Standard Decisions

| Source                                                         | Decision              | Choice                                                        | Reason                                                                                                                                                                                                         |
| -------------------------------------------------------------- | --------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [F#](../fsharp-standards.md)                                   | web framework         | Giraffe                                                       | handlers compose as plain functions                                                                                                                                                                            |
| [F#](../fsharp-standards.md)                                   | test framework        | xUnit v3, with TickSpec binding the Gherkin                   | TickSpec runs the canonical `.feature` files                                                                                                                                                                   |
| [JavaScript](../javascript-standards.md)                       | check scope           | project-wide `checkJs` with three frozen evidence waivers     | the named artifacts below preserve historical execution evidence                                                                                                                                               |
| [JavaScript](../javascript-standards.md)                       | test runner           | the built-in `node --test`                                    | no dependency; `pnpm run test:validators` runs it                                                                                                                                                              |
| [Go](../golang-standards.md)                                   | assertions            | the `testing` package only                                    | a Go project needs no assertion dependency                                                                                                                                                                     |
| [Go](../golang-standards.md)                                   | integration selection | a separate test directory                                     | A Go project with no local-resource boundary records the omitted target in its README                                                                                                                          |
| [Go](../golang-standards.md)                                   | web framework         | standard library only (`net/http`, `html/template`) with htmx | `ayokoding-web` renders server-side HTML with htmx fragment endpoints by user decision; no Go web framework dependency, recorded here as the non-F# backend decision the local backend-languages rule requires |
| [Shell](../shell-standards.md)                                 | test tool             | the main test stack; hook scripts keep a sibling `*.test.sh`  | `node --test` spawns each `scripts/` wrapper; each Claude hook is tested beside itself                                                                                                                         |
| [Next.js](../nextjs-standards/version-hosting-and-examples.md) | version line          | the current stable major, named in each app's `package.json`  | the longest support window; the line also fixes the React major                                                                                                                                                |
| [Next.js](../nextjs-standards/version-hosting-and-examples.md) | hosting               | a managed platform (Vercel)                                   | caching and images run unoperated; see [Vercel Deployment](../../../infra/vercel-deployment.md)                                                                                                                |
| [React](../react-standards/library-decisions.md)               | store                 | XState, where state outgrows context                          | shared flows are explicit state machines                                                                                                                                                                       |
| [React](../react-standards/library-decisions.md)               | query                 | TanStack Query                                                | mutations and optimistic updates built in                                                                                                                                                                      |
| [React](../react-standards/library-decisions.md)               | forms                 | controlled components with a Zod schema                       | no form library dependency; Zod already validates boundaries                                                                                                                                                   |

The JavaScript check excludes these three frozen execution-evidence scripts. They preserve historical provenance,
have no active executable consumer, and were outside the former Nx project lint scope. The
[archive rationale](../../markdown/archive-exclusion.md) explains why historical records remain frozen.

- `plans/done/2026-12-07__ayokoding-app-web/evidence/P3-E2E/webkit-focus-probe.cjs`
- `plans/done/2026-12-07__ayokoding-app-web/evidence/P6-Fix-Calc/old-savings-vectors.mjs`
- `plans/done/2026-12-07__ayokoding-app-web/evidence/P6-Harness/e2e-304-probe.js`

All other authored JavaScript remains in the declared check scope, including active plan evidence. If an active
consumer comes to depend on an excluded artifact, re-evaluate its waiver.

The root `tsconfig.json` extends the JavaScript check project and explicitly lists the already-imported
`scripts/agent-policy-client.ts`. This entry lets type-aware oxlint discover the client and its Node types. It does
not change the effective checked-file inventory.

## Local Rules Stronger Than the Catalog

| Rule              | Choice                                                                                                                                               | Reason                                                                                                                                |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| test contract     | Gherkin first and Unit always, per [Behaviour-Driven Development](../../../behaviour-driven-development.md)                                          | every testable project proves its behaviour                                                                                           |
| coverage floor    | 99% Unit line coverage during `test:unit`, owned per project                                                                                         | stronger than the catalog's recorded floor                                                                                            |
| script subjects   | [Script-Subject Unit Proof](../../../behaviour-driven-development/script-subject-unit-proof.md) instead of a coverage floor                          | no forced coverage for shell, IaC, or config                                                                                          |
| task runner       | Nx, with targets per [Nx Targets](../../../infra/nx-targets.md)                                                                                      | one target vocabulary across stacks                                                                                                   |
| backend languages | F# for a new backend                                                                                                                                 | a backend in another language needs its own recorded decision                                                                         |
| library naming    | `ayokoding-data` keeps its unprefixed name as a named exception to the `[language-prefix]-[name]` rule                                               | the same JSON is read by TypeScript and Go consumers, so no single language prefix is true; see the monorepo reference naming section |
| style guides      | each [language style guide](../../../../../docs/explanation/software-engineering/programming-languages/README.md) wins where it is stricter          | the guides predate the catalog and stay binding                                                                                       |
| checker reports   | `swe-reviewer` writes to `local-tmp/swe-reviewer/`, per [Mandatory Report Generation](../../../infra/temporary-files/mandatory-report-generation.md) | every checker leaves an auditable report                                                                                              |
