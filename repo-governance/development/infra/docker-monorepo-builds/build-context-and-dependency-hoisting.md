---
description: Covers the repo-root build context requirement for docker-compose files run with Podman Compose, and how to declare required workspace dependencies in container builds.
when_to_use: Use when a Podman Compose build fails to find libs/ files, or when a container build fails on a module that is not a direct dependency of the app.
---

# Build Context and Transitive Dependency Hoisting

## Build Context Must Be Repo Root

All docker-compose files that build frontend apps must set `context: ../../..` (three levels up
from `infra/dev/<app>/`) so that `COPY libs/...` instructions in the Dockerfile can reach the
`libs/` tree. The `dockerfile` key provides the Dockerfile path relative to the context. Native
`podman build` runs use the same repo root as their final context argument.

```yaml
# infra/dev/organiclever-www/docker-compose.yml
services:
  organiclever-www:
    build:
      context: ../../.. # repo root — required for COPY libs/...
      dockerfile: apps/organiclever-www/Dockerfile
```

A build context scoped to the app directory (e.g., `context: .`) cannot access `libs/` and will
fail at the `COPY libs/...` step with "path not found" errors.

Verify the context is correct for every docker-compose file that builds an app depending on shared
libraries:

```bash
# List all docker-compose CI overlays and check their context values
grep -r "context:" infra/dev/*/docker-compose*.yml
```

## Workspace Dependency Ownership

Declare each directly imported package in the manifest of the workspace that uses it. Do not rely on
incidental root hoisting. Copy the full required workspace graph into the container and verify the
frozen install and affected build. See [Workspace Package Resolution](workspace-package-resolution.md).
