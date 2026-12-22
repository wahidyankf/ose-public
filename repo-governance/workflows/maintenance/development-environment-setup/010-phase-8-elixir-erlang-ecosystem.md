---
description: "Phase 8 (full scope only): install the secured Erlang/OTP and Elixir toolchain for OSE Web."
when_to_use: "Use when setting up Elixir/Erlang under full scope."
---

# Phase 8: Elixir/Erlang Ecosystem (Sequential)

**Condition**: `{input.scope} == full`

Required for the OSE Web application in `apps/ose-web`, its Mix tests and the operational Elixir formatter.
The staged formatter excludes AyoKoding course content. `./rhino toolchain validate` probes `mix`.

## 8.1 Install the pinned runtime

Install Erlang/OTP 29.2 and Elixir 1.20.5 built for OTP 29 with the workstation's managed tooling setup.
Use the exact releases and verify the published artifact identity for the host platform.
The [CI setup action](../../../../.github/actions/setup-elixir/action.yml) uses these exact runtime versions.

On the verified Linux x86-64 runtime route, OTP uses the official Ubuntu 24.04 build and Elixir uses its official
OTP 29 release archive. The OTP distribution includes example PEM files in its documentation. The managed runtime
installer selects the executable/runtime closure without materializing those sample key files.

Verify the versions from a fresh shell before installing Mix tools.

```bash
elixir --version
elixir -e 'IO.puts(File.read!(Path.join([List.to_string(:code.root_dir()), "releases", "29", "OTP_VERSION"])))'
```

**Success criteria**: Erlang/OTP reports 29.2 and Elixir reports 1.20.5.

## 8.2 Install the verified Mix tools

The [repository bootstrap](../../../../scripts/install-beam-tools.sh) builds Hex 2.8.0 and Rebar 3.28.1
from checksum-pinned sources. Rebar's vendored `ssl_verify_fun` is replaced with the verified 1.1.8 release.
The bootstrap omits the three public Hex test PEM fixtures that are unnecessary for the production archive.
The managed workstation setup installs these exact native outputs at Mix's normal local tool paths.
CI runs the same bootstrap after provisioning the pinned runtime.

```bash
mix hex.info
rebar3 version
mix --version
```

**Success criteria**: Hex reports 2.8.0, Rebar reports 3.28.1, and Mix runs on the pinned runtime.

## 8.3 Verify OSE Web dependencies

From the repository root, run the declared project install target and the read-only toolchain check.

```bash
./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx run ose-web:install
pnpm run doctor
```

**Success criteria**: the Mix dependency lock remains unchanged and the full toolchain doctor reports no findings.
