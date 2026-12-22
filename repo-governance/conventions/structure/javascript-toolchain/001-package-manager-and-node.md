---
description: >-
  Ordered continuation of JavaScript Toolchain Convention, covering the package manager and Node.js.
when_to_use: >-
  Use after the parent entrypoint routes to this ordered module.
---

# JavaScript Toolchain — Package Manager and Node.js

[Back to JavaScript Toolchain Convention](../javascript-toolchain.md)

**1.** A project declares its package manager in the `packageManager` field of `package.json`, as one exact pnpm
version.

Reason: a pinned manager makes every install run the same tool.

Followed when: the field reads `pnpm@` followed by one exact version, with no range.

Violated when: the field is absent, names another manager, or holds a range.

**2.** A project commits `pnpm-lock.yaml` and no other lockfile.

Reason: one lockfile records the versions every install uses.

Followed when: `pnpm-lock.yaml` is tracked and no `package-lock.json` or `yarn.lock` is tracked.

Violated when: `pnpm-lock.yaml` is missing, or another lockfile is tracked.

**3.** A project sets `minimumReleaseAge: 10080` in `pnpm-workspace.yaml`.

Reason: 10080 minutes is seven days, the floor for every version a project installs. A younger version installs only
under a recorded security waiver. The 60-day soak in the
[Dependency Bump Stability Policy](../../../development/workflow/dependency-bump-policy.md) does not apply to the
toolchain pins: pnpm, oxlint, oxlint-tsgolint, oxfmt, mise, and typescript. On 2026-12-19 the owner directed that those
pins need only be at least seven days old and free of known CVEs. A later bump of one of them is judged by that floor
plus an advisory check. Other dependencies keep the full soak.

Followed when: `pnpm-workspace.yaml` sets `minimumReleaseAge` to exactly `10080`, and each toolchain pin is at least
seven days old and clear of known CVEs.

Violated when: the key is absent or lower, a younger version installs without a recorded waiver, or a toolchain pin
fails the advisory check.

**4.** CI installs dependencies with `pnpm install --frozen-lockfile`, and each job that provisions the selected
mise-managed Node image retires that image's bundled `npm` and `npx` launchers and package tree directly after
provisioning it and directly before the install. The retirement validates the managed image and its launchers before
removal, keeps Node and pnpm, and fails the job when retirement or verification fails.

Reason: the bundled npm and npx are not in the project's pnpm lockfile, so the lockfile does not record their
dependency tree.

Followed when: every CI install runs that command. Each job or composite action that provisions Node.js, through a
`setup-node` step, a mise action whose `install_args` name `node` or name nothing, or a `mise install` or `mise use`
that names `node` or nothing, runs the retirement script directly after that step and the frozen install directly after
the retirement. The retirement step carries no `if:`, `continue-on-error:`, or `working-directory:` key, so a failed
retirement or verification fails the job and the image holds no bundled `npm` or `npx`.

Violated when: a CI install omits `--frozen-lockfile` or runs `npm`, `yarn`, or a bare `pnpm install`; a job that
provisions the image does not run the retirement step directly after provisioning and the frozen install directly after
it; the retirement step carries an `if:`, `continue-on-error:`, or `working-directory:` key, or runs a command other
than the retirement script; or bundled `npm` or `npx` remains in the selected managed Node image.

**5.** The pull-request gate runs `pnpm audit --audit-level=low`, and its exit code decides the gate.

Reason: a known vulnerability in a dependency must stop a merge.

Followed when: the gate runs the command and fails when it exits non-zero.

Violated when: no gate runs it, or the step ignores its exit code.

**6.** mise is the only source of the Node.js version. Rule 14 is the only exception.

Reason: a second version file lets a shell or CI job silently pick another version.

Followed when: `.mise.toml` sets the version, and CI installs Node.js through mise.

Violated when: `.nvmrc`, `.node-version`, a `volta` field, or any other step sets a Node.js version, outside rule 14.
