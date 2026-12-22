---
title: Getting Started with OSE Public
description: Run a public website of this repository locally from a supported development environment
category: tutorial
tags:
  - onboarding
  - organiclever-www
  - development
  - mise
created: 2026-08-07
---

# Getting Started with OSE Public

In this tutorial, you will run one of this repository's public websites, `organiclever-www`, on your
computer. When you finish, the home page will be available at <http://localhost:3200> and will show
the **OrganicLever is coming soon.** heading. Port 3200 is a default rather than a fixed address — if
you have set `ORGANICLEVER_WWW_PORT`, the site listens on that port instead.

This repository is the public upstream for Open Sharia Enterprise. It is pre-alpha, so interfaces
and architecture can change as the platform takes shape.

## Choose a supported environment

The onboarding path is verified on macOS and Ubuntu Linux. WSL2 may work, but it is neither
supported nor verified by this project; use one of the supported environments when you need a
dependable path.

You need a terminal, an internet connection, and permission to install development tools. The
commands below use the shell provided by macOS or Ubuntu.

### macOS

Git is supplied by Xcode Command Line Tools. If this command cannot find Git, start the Apple
installer, complete it, then return to this tutorial:

```bash
git --version || xcode-select --install
```

### Ubuntu

Install the command-line build tools, Git, and curl:

```bash
sudo apt-get update
sudo apt-get install -y build-essential curl git
```

## Install the required runtimes

The repository pins Node.js and pnpm in `.mise.toml`. Install mise 2026.12.6 from the official
release for your platform, verify its published checksum, and activate it in your shell.
The [setup guide](../how-to/setup-development-environment.md#step-3-nodejs-and-pnpm-via-mise)
explains how to install and verify the pinned runtimes.

Close and reopen the terminal so the installers can update its command path. Confirm the tools are
available before continuing:

```bash
git --version
mise --version
```

Each command should print a version. If `mise` is still not found, reopen the terminal
once more and follow the recovery guidance below.

## Clone and prepare OSE

Clone the public repository and enter it:

```bash
git clone https://github.com/wahidyankf/ose-public.git
cd ose-public
```

Review and trust the committed mise manifest and install its tools. Install the frozen workspace
dependency graph through the pinned HIPPO consumer. This also installs the Git hooks.

```bash
mise trust
mise install node pnpm
node --version
pnpm --version
./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm install --frozen-lockfile
```

The version commands print Node.js v24.24.0 and pnpm 12.29.0 from `.mise.toml`. The installation
can take a while and ends after pnpm has installed the locked workspace dependencies.

Run the read-only tool check:

```bash
pnpm run doctor
```

The check probes every toolchain the repository declares and installs nothing. This website path
needs only Git, mise, Node.js, and pnpm, so a report that names only other toolchains, such as
Podman, Go, or Java, does not block this tutorial.

## Run the public website

This repository is an [Nx](https://nx.dev/) monorepo — one repository holding several
independently deployable applications, with Nx coordinating the tasks that build and run them.
Start its development target for `organiclever-www`:

```bash
./hippo run --class service --resource-tier standard --disk-path . -- pnpm exec nx run organiclever-www:dev
```

Nx starts Next.js on the resolved port — 3200 unless `ORGANICLEVER_WWW_PORT` says otherwise — and keeps the
terminal occupied while the server runs. Next.js prints the address it chose as its `Local:` line;
open that address in a browser. You have succeeded when the page shows **OrganicLever is coming
soon.** and the note that the product is paused for now.

When you are finished, return to the terminal running the server and press <kbd>Ctrl</kbd>+<kbd>C</kbd>.

## Recover from common setup problems

### `mise` is not found

The installer has not yet updated the current shell. Close and reopen the terminal, then rerun the
matching version command. If it is still missing, rerun the relevant installer from
[Install the required runtimes](#install-the-required-runtimes), reopen the terminal, and try again.

### The tool check reports Podman as missing

Podman is not needed to run `organiclever-www`, so you can continue with this tutorial. Other repository
targets may require it. When you need one, install rootless Podman and the Compose provider on macOS
or Ubuntu as described in the setup guide, then confirm the check finds it:

```bash
pnpm run doctor
```

For the complete, multi-language environment and container guidance, see
[Set Up Your Development Environment](../how-to/setup-development-environment.md).

### Port 3200 is already in use

Another local server is using the website's default port. If it is an earlier OSE development
server, stop it with <kbd>Ctrl</kbd>+<kbd>C</kbd> in its terminal, then rerun the development command.
Do not stop an unfamiliar process just to free the port.

When the port is held by something you do not recognize, move the website instead of the other
process. The development target reads `ORGANICLEVER_WWW_PORT` and falls back to 3200 only when that variable
is unset:

```bash
ORGANICLEVER_WWW_PORT=4000 ./hippo run --class service --resource-tier standard --disk-path . -- \
  pnpm exec nx run organiclever-www:dev
```

Open <http://localhost:4000> instead. A value that is not a usable port number stops startup and
names the variable, rather than quietly reverting to 3200. Every app that serves a port takes the same
override, under its own variable name — see
[Overriding a port](../reference/web-sites.md#overriding-a-port).

### A generated artifact is missing or stale

Regenerate the website build through its declared Nx target, then start development again:

```bash
./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx run organiclever-www:build
./hippo run --class service --resource-tier standard --disk-path . -- pnpm exec nx run organiclever-www:dev
```

The build target creates the local Next.js output.

## Choose your next step

You now have a working public-site development loop. To understand the product direction, read the
[product overview](../../README.md#-understand-the-product) and [plans index](../../plans/README.md).
To explore this website's architecture and available development
targets, continue with the [organiclever-www README](../../apps/organiclever-www/README.md). The OSE
Platform website itself is the Phoenix app [ose-web](../../apps/ose-web/README.md).
