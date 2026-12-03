---
title: How to Set Up Your Development Environment
description: Install and configure the tools needed to develop and test OSE Public locally
category: how-to
tags:
  - onboarding
  - toolchain
  - setup
  - development
  - podman
  - volta
created: 2026-04-04
---

# How to Set Up Your Development Environment

This guide walks you through installing the tools needed to work on an authorized OSE Public
project locally. After completing it, the repository can verify your toolchain, Git hooks, and the
tests relevant to the project you are changing.

> **Note**: The polyglot demo apps (`a-demo-be-*`, `a-demo-fe-*`) were removed from this repo on
> 2026-04-18. This guide covers only the toolchains this repository actually ships.

## Overview

The monorepo contains projects in TypeScript, F#, and Python, plus course-example content in
several more languages under `apps/ayokoding-www/content/` (C#, Java, Go, Rust, Elixir, Dart, Lua,
C, shell, and OpenTofu among them). Each language has its own runtime, but they all share the same Nx
build system and git hooks. Repository tooling is not an in-tree project: `./rhino` and `./hippo`
are wrappers that install and verify independently released executables pinned in `rhino.lock`
and `hippo.lock`.

**Three setup paths**. These name what _you_ install by hand.

- **Minimal** — Node.js + rootless Podman + jq. Covers git hooks for TypeScript and Markdown changes,
  TypeScript projects, and basic end-to-end (E2E) tests. `npm run doctor` (the read-only
  `./rhino toolchain validate`) probes every toolchain `repo-config.yml` declares, so on this path
  it reports the ones you skipped; that is expected. A commit that stages a file whose formatter
  you skipped (an `.fs`, `.py`, or `.sh` file, say) fails the pre-commit `format-staged` gate.
- **Full** — Every toolchain declared under `toolchains` in `repo-config.yml`, so `npm run doctor`
  reports no findings. Required for the .NET projects (`organiclever-be`, `ose-be`, `crane-cli`),
  OpenAPI code generation (needs a Java runtime), FERRET, and course content in other languages. The
  [tool inventory](../../repo-governance/workflows/maintenance/development-environment-setup/002-tool-inventory.md)
  lists each toolchain and where to install it.
- **Automated** — When the read-only `npm run doctor` reports a missing or drifted toolchain, run
  `./hippo run --class transactional --resource-tier standard --disk-path . -- ./rhino toolchain provision --apply`
  and then `npm run doctor` again. It runs only the provision vectors `repo-config.yml` entries
  declare; an entry without one is installed through the tool inventory. Doctor accepts no
  arguments; the retired `--fix` and `--dry-run` forms exit 2.

## Prerequisites

- **macOS** (primary) or **Linux** (Debian/Ubuntu). The Linux steps may work in WSL2, but WSL2 is
  neither supported nor verified by this project. Native Windows is not supported.
- **Admin access** to install system packages.
- **~5 GB disk space** for all runtimes, container images, and Playwright browsers.
- **Rootless Podman** for any container-backed task. Repository workflows never run containers as root
  and reject a rootful engine connection.

## Quick Start (Minimal Setup)

If you only work on TypeScript projects, this is all you need:

```bash
# 1. Install Homebrew (macOS — skip if already installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 2. Install core tools
brew install jq
# Podman: install and start a rootless Podman Machine; see Step 2 for the exact commands

# 3. Install Volta (Node.js version manager)
curl https://get.volta.sh | bash
source ~/.zshrc   # or source ~/.bashrc on Ubuntu

# 4. Clone and bootstrap
git clone https://github.com/wahidyankf/ose-public.git
cd ose-public
./hippo run --class transactional --resource-tier standard --disk-path . -- npm install # Installs deps + git hooks
./hippo run --class transactional --resource-tier standard --disk-path . -- npm exec playwright -- install # Installs test browsers

# 5. Verify
npm run doctor
```

Doctor lists any declared toolchain this minimal path skipped; `git`, `volta`, `node`, `npm`,
`podman`, `jq`, `bash`, and `curl` must not be among them. Then you are ready. To run the push hook's
registry gates and see their output, use `./rhino gate run --surface pre-push`, which screens the push
for public safety first.

## Full Setup

### Step 1: System Package Manager

**macOS**:

```bash
# Install or update Homebrew
brew --version || /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew update
```

**Linux (Debian/Ubuntu)**:

```bash
sudo apt-get update
sudo apt-get install -y build-essential curl git
```

### Step 2: Git and Podman

Git is usually pre-installed on macOS (via Xcode Command Line Tools):

```bash
git --version || xcode-select --install
```

The repository runs its containers with rootless [Podman](https://podman.io/). Podman runs without a
root daemon. Repository Compose workflows use `podman compose` with `podman-compose` as the explicit
provider, so Docker Compose is not used.

**macOS**: The macOS path has no pinned Podman version. Podman runs containers in a Linux virtual machine
that `podman machine` manages. Install Podman from the official release page at
<https://podman.io/docs/installation>. Verify the package's published SHA-256 digest and its signature
before you install it. Then check for an existing machine and create one only when none exists:

```bash
podman machine list
podman machine init --rootful=false   # Only when no machine exists; never replace an existing machine
podman machine start
```

**Linux (Debian/Ubuntu)**: Install the Podman version reviewed for the `ubuntu/resolute/amd64` runner tuple in
`.github/actions/setup-podman/action.yml`. That pin is proven on a GitHub runner. Do not
install an unversioned package. Other Ubuntu releases and architectures have no pin yet, so do not install
Podman there from this guide:

```bash
# <podman_pin> is the podman_pin value in https://github.com/wahidyankf/ose-public/blob/main/.github/actions/setup-podman/action.yml
sudo apt-get install -y "podman=<podman_pin>"
```

Install the Compose provider into an isolated `pipx` environment, not into system Python:

```bash
pipx install --python "$(command -v python3)" podman-compose==1.6.0
export PODMAN_COMPOSE_PROVIDER="$(command -v podman-compose)"
```

Set `PODMAN_COMPOSE_PROVIDER` in each shell where you run `podman compose` by hand. Repository entry points
and CI set it themselves.

After installation, verify the engine, the provider, and the rootless requirement:

```bash
podman --version
podman-compose --version   # Expected: 1.6.0
podman info --format json | jq -e '.host.security.rootless == true'
scripts/container-runtime-check --compose
```

The check fails when the selected connection is rootful, even when your account is not root. If it fails,
list the connections with `podman system connection list` and select a rootless one. Do not run
repository workflows with `sudo` or against a rootful engine.

Install jq (needed for Claude Code hooks and shell scripts):

```bash
# macOS
brew install jq

# Linux
sudo apt-get install -y jq
```

### Step 3: Node.js via Volta

[Volta](https://volta.sh/) pins Node.js and npm versions per-project. The pinned versions
live in `package.json` under `volta.node` and `volta.npm`.

```bash
curl https://get.volta.sh | bash
source ~/.zshrc   # or source ~/.bashrc
```

After installation, entering the repo directory auto-installs the correct versions:

```bash
cd ose-public
node --version   # Expected: the `volta.node` value in package.json, prefixed with `v`
npm --version    # Expected: the `volta.npm` value in package.json
```

If the versions don't match, force install by reading the pin rather than copying a version
from this page:

```bash
./hippo run --class transactional --resource-tier standard --disk-path . -- \
  volta install node@$(node -p "require('./package.json').volta.node")
./hippo run --class transactional --resource-tier standard --disk-path . -- \
  volta install npm@$(node -p "require('./package.json').volta.npm")
```

### Step 4: .NET SDK

Required for the F# projects (`organiclever-be`, `ose-be`, `crane-cli`, and the `fsharp-*`
libraries). Each pins its SDK in its own `global.json` (for example
`apps/ose-be/global.json`); doctor proves only that `dotnet --version` runs, so install that major
version. The pre-commit formatter also needs the `fantomas` and `csharpier` global tools at the
versions `.config/dotnet-tools.json` pins — see
[Phase 9](../../repo-governance/workflows/maintenance/development-environment-setup/011-phase-9-dotnet-ecosystem.md).

```bash
# macOS
brew install dotnet

# Linux — follow https://dotnet.microsoft.com/download

dotnet --version
```

**Editing AyoKoding's Rust course content?** Install Rust separately — no app or lib needs it;
the pre-commit `rustfmt` step over `.rs` files under `apps/ayokoding-www/content/` does, and
doctor reports `rustfmt` when it is missing:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source "$HOME/.cargo/env"
rustc --version
```

### Step 5: Clone and Bootstrap

```bash
git clone https://github.com/wahidyankf/ose-public.git
cd ose-public
./hippo run --class transactional --resource-tier standard --disk-path . -- npm install
```

The root bootstrap verifies the release pin and cached executable identity before `npm install`
does three things:

1. Installs all npm dependencies
2. Runs `npm run doctor` automatically (postinstall script) to verify your toolchain — but discards
   its exit code, so a failed or skipped check never stops the install
3. Sets up Husky git hooks (pre-commit, commit-msg, pre-push)

### Coding-agent adapters and local files

Agent adapters (the files each coding agent reads under its own `agents/` folder) are not committed. `npm install`
generates them, and so do a merge, a branch checkout, and a session start in a harness that supports it. To run it by
hand:

```bash
./hippo run --class transactional --resource-tier standard --disk-path . -- ./rhino harness adapters generate --local
```

The first pull past the change that stopped tracking them deletes the old copies from your checkout, so generate once
afterwards. A `git pull --rebase` with local commits does not run the merge hook; run the command if a replayed commit
changed an agent.

Two optional files stay on your machine and out of Git:

- `repo-config.local.yml` binds your own models and efforts. Copy
  [`repo-config.local.example.yml`](../../repo-config.local.example.yml), edit it, and generate again.
- `agent-context.local.yml` tells agents which other folders and machines you have. Copy
  [`agent-context.local.example.yml`](../../agent-context.local.example.yml), edit it, and check it with
  `./rhino context list`.

Run `chmod go-w` on each. Never put a secret in either.

### HIPPO local policy and shared coordination

The committed `hippo.local.json.example` is a safe schema-3 reservation example. **Copy it to the
ignored `hippo.local.json` as part of setup**; never commit the copy. Without that file HIPPO falls
back to schema-1 `exclusive`, which admits one heavy task at a time host-wide and reserves no
CPU-and-memory vector — a build can then be admitted on a host that has no memory left to give it.

Then set the host-wide caps in **your copy only**. The committed example carries the recommended
8-CPU, 16-GiB caps, which suit a larger workstation, so size `maxCpu` and `maxMemoryMiB` to your own
machine. An absolute cap is a statement about one machine. Since v0.10.0, HIPPO offers every CPU the
host reports unless `maxCpu` lowers it.

```json
"coordination": {
  "mode": "reservation",
  "maxCpu": 6,
  "maxMemoryMiB": 16384,
  "maxActiveOwners": 2
}
```

| Field             | Meaning                                                          |
| ----------------- | ---------------------------------------------------------------- |
| `maxCpu`          | Host-wide CPU ceiling across every repository sharing the ledger |
| `maxMemoryMiB`    | Host-wide memory ceiling; must be at least `256`                 |
| `maxActiveOwners` | How many owners may hold a reservation at once; at most `20`     |

Size them from your own machine — roughly half the host is a reasonable start, because the other half
still has to run an editor, a browser, the window server, and the agent processes themselves. The
values above suit a 12-core, 32 GiB machine.

Set them explicitly rather than relying on a profile. A profile's `maxConcurrency` does **not**
survive into reservation mode — the allocated CPU replaces it — so `extends` alone caps nothing.
These fields may only tighten safety; a value that would weaken a compiled floor is rejected at load
time with exit `125`.

On Linux, `coordination.countSwap` (schema 3 only, off by default) counts unused swap as memory. Never
enable it on zram-backed swap, because zram is carved from RAM and would be counted twice. Repin every
consumer to v0.11.0 before adding it, since an older binary refuses the file.

A reservation is an admission promise, not a hard RSS limit: the ledger knows what owners _asked
for_, not what they go on to allocate. That is why host pressure thresholds stay authoritative after
a vector fits, and why the caps above are a floor under the problem rather than a solution to it.

Keep the normal per-user HIPPO root so every checkout shares one CPU/memory ledger. Set `HIPPO_ROOT`
only for an explicitly isolated test or separately administered domain, not to make one repository
invisible to the others.

HIPPO exit `124` means a limit stopped the work; the reason on stderr says which one. A storage
block requires safe disk cleanup, while a capacity, FIFO, lease, or rollout-coordination deferral
means letting that attempt exit before retrying it, and never starting duplicate retries. Exit `125`
means HIPPO started nothing, and requires configuration or reservation replanning. Do not bypass the guard,
change workload class to gain admission, or delete state whose owner may still be live. See
[Resource-Aware Development](../../repo-governance/development/practice/resource-aware-development.md).

### Step 6: Keep local environment data out of onboarding

Do not restore, copy, or commit a real `.env` file as part of a first checkout. The public
onboarding path does not require private environment values. When an application eventually needs
configuration, read its README and its tracked `.env.example` only; keep real values local and
uncommitted.

### Step 7: Install Playwright Browsers

```bash
./hippo run --class transactional --resource-tier standard --disk-path . -- npm exec playwright -- install
```

This downloads Chromium, Firefox, and WebKit (~500 MB total). Required for all `*-e2e`
projects.

On Linux, also install system dependencies:

```bash
./hippo run --class transactional --resource-tier standard --disk-path . -- npm exec playwright -- install-deps
```

## Verification

### Check all tools

```bash
npm run doctor
```

Expected output: `checked <n> declared toolchains, no findings`. Each finding names a toolchain
and `unavailable` or `probe-failed`; install it from the step above or the
[tool inventory](../../repo-governance/workflows/maintenance/development-environment-setup/002-tool-inventory.md).

### Test git hooks

**Pre-commit** (runs on every commit — the declared pre-commit gates, `tracked-paths` then `format-staged`):

```bash
# Run the pre-commit gates without creating a throwaway commit
./rhino gate run --surface pre-commit
```

**Pre-push** (runs the declared pre-push gate, the leak scan over the pushed range):

```bash
# Run the pre-push gate set without creating a push
./rhino gate run --surface pre-push
```

`repo-config.yml` is the source of truth for what each surface carries. List them rather than
copying a set from this page:

```bash
./rhino gate list
```

### Test Integration tests

```bash
# Run the OrganicLever backend's non-networked local-resource suite
npm exec nx -- run organiclever-be:test:integration
```

If this passes, the app's isolated filesystem and process-environment boundaries work correctly.
Containerized databases and brokers (run with rootless Podman) communicate over a network path, so verify
them through the app's E2E stack instead of `test:integration`.

## Troubleshooting

### Doctor reports a tool as "missing"

Doctor prints one line per finding, `[toolchain-validate] <id>: unavailable` or `probe-failed`.
It reports presence only, not versions. Install the tool through the phase the
[tool inventory](../../repo-governance/workflows/maintenance/development-environment-setup/002-tool-inventory.md)
names, then run `npm run doctor` again.

### Pre-push hook times out

The pre-push hook runs only its registry-declared gate (today the leak scan over the pushed range) and no Nx
target. If it is slow, the scan is reading many outgoing commits: run `./rhino gate run --surface pre-push` to see
which gate is slow, and push fewer commits at once.

The slow half of the local quality loop is the PR quality gate's Nx targets: `test:quick` (which itself
composes types/lint, `test:unit`, and the static `test:behaviour:coverage` per project) and
`compat:min-version`. On a cold cache this takes a while. Warm them before opening the pull request:

```bash
./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- \
  affected -t test:quick,compat:min-version
```

Subsequent runs reuse cached results and complete in seconds.

### Volta not switching Node.js version

Ensure Volta's shims are first in your PATH:

```bash
echo $PATH | tr ':' '\n' | head -5
# ~/.volta/bin should appear before /usr/local/bin
```

If not, add to your shell profile:

```bash
export VOLTA_HOME="$HOME/.volta"
export PATH="$VOLTA_HOME/bin:$PATH"
```

### Podman reports a rootful or unreachable engine

The container preflight stops before any workload starts when the selected Podman connection is
rootful, unreachable, or missing its provider. Check the connection and its rootless state:

```bash
podman system connection list
podman info --format json | jq -e '.host.security.rootless == true'
```

Select a rootless connection. On macOS, start a stopped machine with `podman machine start`. Do not run
repository workflows with `sudo`, and do not switch to a rootful engine to work around the check. Rootful
engines are outside the supported contract.

### Integration test fails with "port already in use"

This suite publishes PostgreSQL on host port **5434** (the container's own 5432 is remapped), so
the conflict is on 5434 — not on the 5437 that the `infra/dev/ose-app` stack publishes. Find
whatever holds it:

```bash
lsof -i :5434
# If it is another Podman Compose stack, stop that stack:
./hippo run --class transactional --resource-tier standard --disk-path . -- \
  podman compose -f infra/dev/<other-stack>/docker-compose.yml down
```

### Playwright "browser not found"

Re-install browsers:

```bash
./hippo run --class transactional --resource-tier standard --disk-path . -- npm exec playwright -- install
```

On Linux, also run:

```bash
./hippo run --class transactional --resource-tier standard --disk-path . -- npm exec playwright -- install-deps
```

## Version Reference

Versions are pinned in these config files. `npm run doctor` checks only that each declared tool
runs; the version manager or project build enforces the pin:

| Tool           | Version Source                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js        | `package.json` → `volta.node`                                                                                                         |
| npm            | `package.json` → `volta.npm`                                                                                                          |
| .NET           | each .NET project's `global.json` → `sdk.version`                                                                                     |
| Go             | `.github/actions/setup-go` → `go-version` input                                                                                       |
| podman-compose | `pipx install podman-compose==1.6.0` (Step 2)                                                                                         |
| Podman, jq     | Podman: the reviewed package pin in `.github/actions/setup-podman/action.yml` (Step 2; macOS has no pin); jq: any (no pinned version) |

Never hardcode version numbers in scripts — always read from these source-of-truth files.

## Related Documentation

- [Development Environment Setup Workflow](../../repo-governance/workflows/maintenance/development-environment-setup.md) —
  Granular workflow with phases and success criteria. Its `scope: minimal` parameter selects
  which phases you run; the checker has no scope and always inspects every declared toolchain
- [Reproducible Environments](../../repo-governance/development/workflow/reproducible-environments.md) —
  Volta, npm, Podman reproducibility practices
- [Code Quality Convention](../../repo-governance/development/quality/code.md) — Git hooks and
  automated formatting
