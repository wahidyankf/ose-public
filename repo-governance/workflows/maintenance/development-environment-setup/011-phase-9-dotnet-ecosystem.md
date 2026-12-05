---
description: "Phase 9 (full scope only): install the .NET SDK for the F# library, plus the Fantomas and CSharpier global tools."
when_to_use: "Use when setting up .NET for the F# projects and C# course content, or when doctor reports dotnet, fantomas, or csharpier missing."
---

# Phase 9: .NET Ecosystem (Sequential)

**Condition**: `{input.scope} == full`

Required for: the F# library `fsharp-env-loader`, and the F# and C# formatting in
`scripts/format-staged`. No first-party C# project exists today; `csharpier` formats the C# course
content. `dotnet`, `fantomas`, and `csharpier` are declared under `toolchains` in `repo-config.yml`.

## 9.1 Install .NET SDK

```bash
# macOS
brew install dotnet

# Linux — https://learn.microsoft.com/en-us/dotnet/core/install/linux
```

No `global.json` pin exists in the tree; the .NET SDK major is pinned by the `setup-dotnet`
composite action's `dotnet-version` default (10.0.x). Doctor proves only that `dotnet --version`
runs, so install that major.

**Success criteria**: `dotnet --version` shows the major version the `setup-dotnet` action pins.

## 9.2 Install Fantomas and CSharpier

`scripts/format-staged` calls both as global tools. Install the versions `.config/dotnet-tools.json`
pins, as CI's `setup-dotnet` action does:

```bash
dotnet tool install -g fantomas --version "$(jq -er '.tools.fantomas.version' .config/dotnet-tools.json)"
dotnet tool install -g csharpier --version "$(jq -er '.tools.csharpier.version' .config/dotnet-tools.json)"
```

Run these from the repository root after Phase 11 clones it; use `dotnet tool update -g` in place of
`install` when an older copy exists.

**Success criteria**: `fantomas --version` and `csharpier --version` report the pinned versions.
