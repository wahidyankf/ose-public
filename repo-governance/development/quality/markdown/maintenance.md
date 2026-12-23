---
description: "How to update markdownlint rules and the oxfmt and markdownlint-cli2 dependencies."
when_to_use: "Use when changing a rule or bumping a markdown-tooling dependency."
---

# Maintenance

## Updating Rules

To modify linting rules:

1. Edit `.markdownlint-cli2.jsonc`
2. Test changes: `pnpm run lint:md`
3. Verify zero violations: `pnpm run lint:md:fix && pnpm run lint:md`
4. Commit configuration changes

## Updating Dependencies

Use the [Dependency Bump Stability Policy](../../workflow/dependency-bump-policy.md) to update
markdownlint-cli2 and the [JavaScript Toolchain Convention](../../../conventions/structure/javascript-toolchain.md)
for the toolchain-specific oxfmt age and advisory rule. Commit the exact pin and lockfile together.
