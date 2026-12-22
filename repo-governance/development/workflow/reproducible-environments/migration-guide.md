---
description: Step-by-step migration paths for adopting the JavaScript toolchain or Podman Compose to an existing project.
when_to_use: Use when retrofitting runtime pinning or Podman Compose into a project that does not yet have them.
---

# Migration Guide

## Adopting the JavaScript Toolchain

Follow the [JavaScript Toolchain Convention](../../../conventions/structure/javascript-toolchain.md).
Set the runtime through `.mise.toml`, declare the exact pnpm version in `package.json`, and produce the
pnpm lockfile. Reconcile all CI, Docker, gate, and setup declarations with those pins. Preserve all
applicable native-language gates and established teaching examples. Run the registered checks before landing.

## Adding Podman Compose to Existing Project

1. **Create docker-compose.yml** (the standard Compose file name is kept; run it with `podman compose`):

   ```yaml
   version: "3.8"
   services:
     postgres:
       image: docker.io/library/postgres:16.1
       # ... configuration
   ```

2. **Create Dockerfile.be.dev**:

   ```dockerfile
   FROM docker.io/library/node:24.24.0-alpine
   # ... configuration
   ```

3. **Update .gitignore**:

   ```
   # Container volume data
   .docker/
   docker-volumes/
   ```

4. **Document Podman usage**:
   - Add rootless Podman and the `podman-compose` provider to prerequisites
   - Provide `podman compose up` instructions, with `PODMAN_COMPOSE_PROVIDER` set
   - Document how to access services
