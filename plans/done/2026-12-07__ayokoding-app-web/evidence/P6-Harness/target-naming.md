# Target-naming check: the design-parity target

Decision: the design-parity target is `ayokoding-web-fe-e2e:test:e2e:design-parity`. The bare name `test:design-parity`
is not registered.

## Rule applied

The [Nx target naming rules](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/infra/nx-targets/target-naming-rules.md) say:

- Separate variants with a colon and use lowercase kebab-case within each segment. `design-parity` is lowercase kebab-case,
  and it is a variant of `test:e2e`.
- Use `test:e2e` only for runtime execution at the named boundary. The design-parity target runs Playwright against two
  running servers, so it is runtime E2E execution.
- Omit an inapplicable target, and never provide an alias or a duplicate.

`test:design-parity` would sit outside the `test:unit`, `test:integration`, and `test:e2e` family. The rules give no
name for a runtime target there, so the bare form does not conform.

## Check run

- The fe home registers one design-parity target. `rtk proxy grep -n '"test:e2e:design-parity"'` over
  `apps/ayokoding-web-fe-e2e/project.json` finds the target, and `design-parity` appears in no other project.json.
- The target is not in `test:quick`. It is also not named by any workflow in `.github/workflows/`. CI runs
  `typecheck,lint,test:quick,compat:min-version` on affected projects and `test:e2e` for the fe home, so the design-parity
  target is not part of CI.
- The target has no alias, no echo, and no no-op. Its command is `npx playwright test --config=playwright.design-parity.config.ts`.

## Result

Conforms. The variant form is `test:e2e:design-parity`, under the E2E target, and the bare form is not registered.
