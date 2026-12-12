---
description: Worked pass/fail examples of CI post-push verification, including how to fix a failure found during verification.
when_to_use: Use when you need a concrete example of correct or incorrect CI post-push verification behaviour.
---

# Examples

## PASS: Correct post-push verification

```
Agent: Pushed feat(organiclever-www): update hero section to origin main.

Identifying blast radius: apps/organiclever-www/ changed.

Triggering CI:
  gh workflow run organiclever-www-test-local-deploy-prod.yml

Monitoring:
  gh run list --workflow=organiclever-www-test-local-deploy-prod.yml --limit=3
  # [scheduled wakeup after 2 minutes]
  gh run view 12345678 --json conclusion,status,jobs

Result: All steps passed. Work is complete.
```

## FAIL: Declaring done before CI verification

```
Agent: Pushed feat(organiclever-www): update hero section to origin main.

Work is complete.
```

No CI verification was performed. This is wrong — the pre-push hook passing is not sufficient.

## FAIL: Skipping CI because pre-push passed

```
Agent: Pre-push hook passed (including affected test:quick with Unit and static coverage).
       CI verification skipped — local gates passed.

Work is complete.
```

The pre-push hook does not run integration tests, E2E tests, or deployment workflows. Skipping CI verification is wrong.

## PASS: Fixing a CI failure discovered during verification

```
Agent: Pushed feat(organiclever-www): rebuild search index in origin main.

Triggering CI:
  gh workflow run organiclever-www-test-local-deploy-prod.yml

Monitoring: run 12345679 failed — integration test failure in organiclever-www.

Root cause: Search seed fixture missing from integration test setup.

Fix:
  git add apps/organiclever-www/tests/integration/fixtures/search-seed.json
  git commit -m "fix(ayokoding-web): add missing search seed fixture for integration test"
  git push origin main

Re-triggering CI:
  gh workflow run organiclever-www-test-local-deploy-prod.yml

Result: All steps passed. Work is complete.
```
