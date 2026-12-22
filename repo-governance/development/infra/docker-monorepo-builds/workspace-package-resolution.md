---
description: Workspace graph resolution and required package inputs inside container builds.
when_to_use: Use when a container build fails to resolve a workspace package or reports a shared library module missing.
---

# Workspace Package Resolution

pnpm installs packages according to the workspace configuration and locked dependency graph. Workspace
packages must resolve to the corresponding project directories inside the container. A copied link to a
directory omitted from the build context cannot resolve the library.

For a workspace build, supply the root manifest, pnpm workspace configuration, lockfile, and the manifests and
source of every required workspace package. Install the exact pnpm version with a verified distribution, then run
the frozen dependency install from the workspace root. Run the app's build through its checked-in target or
script and verify the resulting artifact in the runtime container. Keep the existing build context independent of
host node_modules and follow the [Docker Conventions](../ci-conventions/docker-conventions.md).

The selected package layout must resolve the app and its shared libraries in the actual container build. Verify
the consuming application and its assets rather than assuming a previously hoisted dependency is still reachable.
