---
description: Summarizes seven concrete best practices for reproducible environments, from pinning runtimes to using deterministic build tools.
when_to_use: Use as a quick checklist when setting up or auditing a project's environment and build reproducibility.
---

# PASS: Best Practices

## 1. Pin Runtime Versions

**Use version managers**:

```json
// package.json
{
  "packageManager": "pnpm@12.29.0"
}
```

The committed .mise.toml is the runtime version source.

## 2. Commit Lockfiles

**Always commit dependency locks**:

```bash
git add pnpm-lock.yaml
git commit -m "chore: update lockfile"
```

## 3. Use CI to Enforce Reproducibility

**Check lockfile is up-to-date**:

```yaml
# .github/workflows/ci.yml
- name: Check lockfile
  run: |
    pnpm install --frozen-lockfile
    git diff --exit-code pnpm-lock.yaml
```

## 4. Document System Dependencies

**Clear requirements**:

```markdown
## Prerequisites

- Node.js 24.24.0 (mise managed)
- pnpm 12.29.0 (mise managed)
- Podman, rootless (for local services); the Ubuntu CI pin is in `.github/actions/setup-podman/action.yml`
- podman-compose 1.6.0
- PostgreSQL 16.x (Podman or local)
```

## 5. Provide Example Configuration

**Committed example files**:

```bash
.env.example          # Environment variables
docker-compose.yml    # Local services
.vscode/settings.json # Editor config (optional)
```

## 6. Automate Setup

**Setup script**:

```bash
#!/bin/bash
# setup.sh

echo "Setting up Open Sharia Enterprise..."

# Require the installed, trusted pinned mise configuration
mise install

# Install dependencies
pnpm install --frozen-lockfile

# Copy environment
if [ ! -f .env ]; then
    cp .env.example .env
    echo "Created .env - please update with your values"
fi

# Start services with the explicitly selected Compose provider
export PODMAN_COMPOSE_PROVIDER=podman-compose
podman compose up -d

echo "Setup complete! Run 'pnpm run dev' to start"
```

## 7. Use Deterministic Build Tools

**Nx for monorepo builds**:

```bash
# Nx caches builds deterministically
nx build my-app
# Same inputs = same output = cache hit
```
