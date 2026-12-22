---
description: Common reproducibility failure modes — CI/local drift, cross-machine install differences, and a workspace-hoisting gotcha.
when_to_use: Use when diagnosing a "works on my machine but not CI/others" reproducibility failure.
---

# Troubleshooting

## Common Issues

**"Different behaviour locally vs CI"**:

- Check Node.js/pnpm versions match
- Verify the frozen pnpm install --frozen-lockfile
- Check environment variables (.env vs CI secrets)
- Review lockfile is committed and up-to-date

**"Dependencies install differently on different machines"**:

- Ensure pnpm-lock.yaml committed
- Use pnpm install --frozen-lockfile
- Check the pinned pnpm version and mise runtime

**"Works on my machine but fails for others"**:

- Document system dependencies (OpenSSL, Python for node-gyp)
- Use rootless Podman containers to eliminate system dependency variance
- Check for hardcoded paths (use relative paths)
- Review .env.example is up-to-date

**"A workspace dependency resolves in the lockfile but an import fails"**:

- Run `pnpm why <package>` from the consumer's workspace and inspect its manifest. A sibling's dependency
  is not an implicit dependency of the consumer.
- Declare the dependency at the owning workspace with an exact version, following the
  [Dependency Bump Stability & Safety Policy](../dependency-bump-policy.md). Do not rely on hoisting or
  broaden the workspace's dependency visibility to hide a missing declaration.
- Re-run the affected consumer's actual build and tests after the frozen install.
