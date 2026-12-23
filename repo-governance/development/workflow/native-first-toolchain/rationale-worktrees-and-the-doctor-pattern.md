---
description: Why Docker Dev Containers are incompatible with git worktree isolation, how ./rhino toolchain validate mirrors the IaC check-diff-apply pattern, and guidance for future toolchain decisions.
when_to_use: Use when justifying the doctor-based check-diff-apply pattern, or when deciding whether a new tool fits native-first management.
---

# Rationale — Worktrees and the Doctor Pattern

## 5. Git Worktrees Are Incompatible with Dev Containers

The repository uses git worktrees for AI agent isolation (`.claude/worktrees/`). Worktrees are host-level filesystem constructs that do not map cleanly to Docker volumes. Each worktree would require its own container, multiplying the resource cost and eliminating the lightweight isolation that worktrees provide.

## 6. `./rhino toolchain validate` Already Provides the Check-Diff-Apply Pattern

The `./rhino toolchain` commands map directly to familiar IaC concepts:

| Command                                                           | IaC Equivalent    | Purpose                         |
| ----------------------------------------------------------------- | ----------------- | ------------------------------- |
| `pnpm run doctor` (runs `./rhino toolchain validate`)             | `terraform plan`  | Detect drift from desired state |
| `./rhino toolchain provision --apply` (transactional HIPPO guard) | `terraform apply` | Provision the declared state    |

Config files serve as the desired state declarations:

- ``.mise.toml`and`package.json` declares Node.js and pnpm versions
- `Cargo.toml` declares Rust edition and crate dependencies
- `global.json` declares .NET SDK version

## Guidance for Future Decisions

### DO

- Use `./rhino toolchain validate` for toolchain verification, and `./rhino toolchain provision --apply`
  only after it reports drift
- Use version managers (mise, rustup, dotnet-install) for language version pinning
- Use `Brewfile` for declarative Homebrew dependencies
- Use Podman for networked E2E stacks and CI pipelines; keep Integration on local resources it
  owns, with no external network reach

### DO NOT

- Introduce Terraform, Ansible, Nix, or similar IaC tools for dev environment setup
- Create Docker Dev Containers (`.devcontainer/`) as the primary development mode
- Add external state files for tracking installed tools
