---
description: Lockfile discipline, guarded frozen installs, hosted CI freshness checks, and lockfile review.
when_to_use: Use when installing dependencies, wiring CI lockfile checks, or reviewing a PR that changes pnpm-lock.yaml.
---

# Dependency Locking

The [JavaScript Toolchain Convention](../../../conventions/structure/javascript-toolchain.md) owns the
package manager, lockfile, publication age, and audit obligations. The committed `pnpm-lock.yaml` records
the exact resolved dependency graph.

## Install from the lockfile

From the worktree root, run:

```bash
./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm install --frozen-lockfile
```

The frozen install fails when the manifest and lockfile disagree. CI runs the same install command
natively under its own runner capacity. A successful frozen install proves lockfile freshness.

## Review lockfile changes

- Commit the lockfile with intentional dependency changes.
- Review direct and transitive version changes and verify the minimum publication age.
- Verify the pull-request audit gate and investigate all advisory findings before merge.
- Follow the [Dependency Bump Stability Policy](../dependency-bump-policy.md) for exact pins and the applicable soak.
