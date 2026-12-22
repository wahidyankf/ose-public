---
description: The Dockerfile template, Podman Compose file roles, rootless Podman CI boundaries, and the .dockerignore pattern.
when_to_use: Use when writing a Dockerfile, compose file, .dockerignore, or a CI workflow that builds, runs, or publishes a container image with Podman.
---

# Podman Conventions

## Dockerfile Template

All production Dockerfiles follow a multi-stage pattern:

```dockerfile
# syntax=docker/dockerfile:1

# Stage 1: dependency manifest layer
# Copy only manifest files first so this layer is cached across code changes.
FROM registry.example.com/base-image AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# Install the exact, checksum-verified pnpm release and copy the required workspace manifests first.
RUN pnpm install --frozen-lockfile

# Stage 2: build
FROM deps AS builder
COPY . .
RUN pnpm run build

# Stage 3: production runtime
FROM registry.example.com/base-image AS runner
WORKDIR /app

# OCI standard image labels
LABEL org.opencontainers.image.source="https://github.com/open-sharia-enterprise/open-sharia-enterprise"
LABEL org.opencontainers.image.description="App description"

# Run as non-root user
RUN addgroup --system --gid 1001 appgroup \
  && adduser --system --uid 1001 appuser
COPY --from=builder --chown=appuser:appgroup /app/dist ./dist
USER appuser

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD ["sh", "-c", "wget -qO- http://127.0.0.1:3000/health || exit 1"]

CMD ["node", "dist/main.js"]
```

**Key requirements**:

- **Multi-stage**: Separate dependency installation, build, and runtime stages.
- **Dependency-manifest-first layer ordering**: Copy the manifests, workspace configuration and lockfile before source
  code so the container build layer cache survives code-only changes.
- **Non-root user**: All containers run as a non-root system user.
- **HEALTHCHECK with `wget`**: Use `wget` for health checks, never `curl`; minimal images (Alpine,
  distroless) ship `wget` but not `curl`. Write its `CMD` in JSON (exec) form,
  as the `hadolint` gate requires; wrap it in `sh -c` when the probe needs variable expansion or
  the `|| exit 1` mapping.
- **Docker image format**: Native builds use `podman build --layers --format docker`, which keeps the
  `HEALTHCHECK` metadata; never switch to an OCI-only format that drops it. Dev Compose builds set
  `BUILDAH_FORMAT=docker`; CI Compose builds rely on Compose-level healthchecks.
- **OCI LABEL**: Every production image must carry `org.opencontainers.image.source` and
  `org.opencontainers.image.description` labels.

## Podman Compose Patterns

Three compose file roles exist per app:

| Role           | Path                                    | Purpose                                                                   |
| -------------- | --------------------------------------- | ------------------------------------------------------------------------- |
| **Dev**        | `infra/dev/{app}/docker-compose.yml`    | Local development services (databases, message queues, etc.)              |
| **E2E**        | `apps/{app}/docker-compose.e2e.yml`     | Networked test stack for public-boundary E2E with isolated synthetic data |
| **CI overlay** | `infra/dev/{app}/docker-compose.ci.yml` | Overrides for CI E2E environment (no volume mounts, deterministic ports)  |

Compose files keep their standard filenames and schema. Run them with `podman compose`, never with
Docker Compose.

A container the test did not start is not a resource it owns, so a test that reaches one is E2E and
must enter through the application's public boundary. Integration may use only resources it owns,
including a review-accepted loopback socket it starts and stops itself.

Every compose file must pass `podman compose -f <file> config` before merging. The CI overlay applies as
`-f docker-compose.yml -f docker-compose.ci.yml`.

## Podman Runtime and CI Boundaries

- **Rootless only**: A local entry point that starts, builds, or publishes a container first
  runs `scripts/container-runtime-check` (add `--compose` when it calls Compose). CI gets the equivalent
  assertion from `setup-podman`. Workloads never run with `sudo` or against a rootful engine.
- **Explicit provider and binary**: Apply the [containerization rules](../../workflow/reproducible-environments/containerization-for-complex-environments.md)
  for provider and binary. `setup-podman` exports the provider in CI.
- **Image registry**: Every image reference names its registry, for example `docker.io/library/node:24.24.0-alpine`;
  the `container-image-qualified` validator checks compose files and Dockerfiles in `pnpm run test:validators`.
- **Shared setup**: CI installs and checks Podman through the `.github/actions/setup-podman` action,
  which installs the runner's pinned versions. Do not add a second container
  setup path.
- **Native builds with a job-local cache**: Build images with `podman build --layers --format docker`.
  The cache stays local to the job; derived images run from the same Podman store. Do not add
  registry-backed cache, BuildKit cache directories, or Buildx cache flags.
- **Stack teardown**: The reusable web-test workflow's `stop-containers-before-fe-e2e` input controls
  whether containers stop before FE E2E runs. No CI or E2E Compose stop includes `-v`; no job removes volumes to
  make a test pass.
- **Publishing**: Backend image publication logs in with `podman login --password-stdin` using an
  ephemeral auth file, builds with `podman build --layers --format docker`, and pushes with
  `podman push`. The job's cleanup removes the auth file. Never print tokens or persist
  authentication caches.

## `.dockerignore` Pattern

Use broad exclusions with narrow inclusions rather than enumerating every excluded path:

```dockerignore
# Exclude everything by default
**

# Include only what the build needs
!apps/{app-name}/
!libs/
!package.json
!pnpm-lock.yaml
!nx.json
!tsconfig*.json
```

Broad exclusion keeps `node_modules` and `.git` out of the build context.
