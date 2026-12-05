---
description: "Worked examples of feature changes and their required companion artifacts."
when_to_use: "Use when you need a concrete example of what a feature change must update."
---

# Examples

## PASS: Complete feature addition

A developer adds a `GET /api/search` endpoint to `ayokoding-web`.

They update, in the same commit or PR:

1. `specs/apps/ayokoding/web/behaviours/search/` -- add scenarios
2. Unit tests -- test the handler with injected dependencies
3. Integration tests -- test against isolated local fixtures, no external network
4. E2E tests -- test the full public HTTP flow with synthetic isolated data
5. `specs/apps/ayokoding/web/architecture.md` -- update the component view if new component

## FAIL: Code without specs

A developer adds the endpoint but does not add Gherkin scenarios. `test:behaviour:coverage` fails. The change is incomplete.

## FAIL: Code and specs without tests

A developer adds the endpoint and updates specs and contracts but does not write tests. Unit line
coverage drops below the 99% hard minimum and static behaviour coverage finds the missing binding.
`test:quick` fails. The change is incomplete.

## PASS: Complete feature deletion

A developer removes the `DELETE /api/products/:id` endpoint.

They update, in the same commit or PR:

1. `specs/apps/ayokoding/web/behaviours/search/` -- remove scenarios
2. Remove related unit, integration, and E2E tests
3. Update any documentation that referenced the endpoint

## PASS: Bug fix with no spec change

A developer fixes a null pointer in the product service. The existing Gherkin scenario already described the correct behaviour. The fix restores compliance with the spec.

They add a regression unit test but do not change specs, contracts, or documentation. The spec was already correct.
