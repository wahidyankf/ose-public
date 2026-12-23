# AGENTS.md

> Canonical contributor instructions aligned with the
> [AGENTS.md standard](https://agents.md/).

For English replies and repository text, use
[clear, simple, natural English](./repo-governance/conventions/writing/repository-working-language.md);
preserve localized content and user-facing values.

## Repository Overview

**open-sharia-enterprise** — Sharia-compliant Nx monorepo, pre-alpha.
Trunk-Based Dev on `main`. Node.js 24.24.0 via mise, pnpm 12.29.0.

**See**: [monorepo-structure.md](./docs/reference/monorepo-structure.md) (app naming),
[web-sites.md](./docs/reference/web-sites.md) (domains, ports)

## Glossary

- **Repo rules** — every normative surface, not one directory: `repo-governance/`, `AGENTS.md`,
  `CLAUDE.md`, `.agents/`, `.claude/` + mirrors, `repo-config.yml`, enforcement machinery, SE style guides.
- **Content trees** — `docs/` explains, `repo-governance/` binds, `plans/` expires, `specs/` tests.
- **Delivery unit** — one branch, one PR, one shippable slice; phases are smaller.

**See**: [glossary.md](./repo-governance/glossary.md)

## Project Structure

`apps/` (deployable), `libs/` (flat), `agents/` (canonical harness content), and generated
platform routes under the declared harness directories (see the [platform catalog](./docs/reference/platform-bindings.md)).
Filenames: lowercase kebab-case.

**See**: [add-new-app.md](./docs/how-to/add-new-app.md),
[repository-governance-architecture.md](./repo-governance/repository-governance-architecture.md)

## Build, Test, Lint

```bash
rtk ./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm install --frozen-lockfile
rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . -- pnpm exec nx run [project]:test:quick
rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- pnpm exec nx affected -t build,test:quick,lint
```

**See**: [nx-targets.md](./repo-governance/development/infra/nx-targets.md) and
[JavaScript Toolchain](./repo-governance/conventions/structure/javascript-toolchain.md).
Preserve AyoKoding teaching examples under `apps/ayokoding-web/content/` during the toolchain migration.

Local compute uses the checksum-pinned root `./hippo` consumer. Independent compute may overlap
only through HIPPO admission; dependency, shared-output, byte-identity, transactional, and
correctness edges still serialize.

**See**: [resource-aware-development.md](./repo-governance/development/practice/resource-aware-development.md)

## Quality Gates

**See**: [governance-word-budget.md](./repo-governance/conventions/structure/governance-word-budget.md),
[governance-readme-completeness.md](./repo-governance/conventions/structure/governance-readme-completeness.md),
[cross-language-lint-strictness.md](./repo-governance/development/quality/cross-language-lint-strictness.md)

## Git Workflow

`main` is the sole integration target; never commit directly to `prod-*`/`stag-*`. Conventional
Commits: imperative, no period. After new commits land, read their full diff; reconcile task, plan,
assumptions, ledger, and verification before acting.

**See**: [commit-messages.md](./repo-governance/development/workflow/commit-messages.md)

### Delivery Mode

`worktree-to-pr` is mandatory. A fresh-context `leak-reviewer` judges each push and merge head; the harness refuses
any finding, failed spawn, or stale head. Every PR needs current-head/base `pr-quality-gate.yml`; semantic review
runs only when requested.
Applicable UI/API gates still bind.
`[AI]` merges by default. At most one worktree per repo per plan; Phase 0 opens none.
Create it only at `{repository location}/worktrees/<task>`; sibling `*-worktrees/` directories are forbidden.

**See**: [Delivery Mode](./repo-governance/conventions/structure/plans/delivery-mode-the-four-modes.md#delivery-mode)

## Conventions

Follow the [Principles Index](./repo-governance/principles/README.md). Code changes require TDD and
the [BDD contract](./repo-governance/development/behaviour-driven-development.md): Gherkin first,
Unit always, applicable higher layers, static coverage in quick, and semantic review. Bug fixes
require regression tests. Stack rules and decisions: the
[repository adapter](./repo-governance/development/quality/stacks/repository-adapter.md). Fix a flaky test at its
[root cause](./repo-governance/development/workflow/test-driven-development/flaky-tests-are-defects.md);
never retry, sleep, widen, loosen, skip, or quarantine. Create `plans/` artifacts only on literal plan
authorization or per [Upstream Tool Defects](./repo-governance/development/workflow/upstream-tool-defects.md);
formal plans follow the
[plans convention](./repo-governance/conventions/structure/plans.md). PR bodies state new-code cost/benefit;
tests exempt.

### Reproducible Environments

Never commit secrets; real values only in uncommitted `.env*` (except `.env.example`). Never touch
`.env.prod`/`.env.stag`. Never directly access a production data store; hand a human the
[query](./repo-governance/conventions/security/production-data-access.md). No agent sets or modifies git identity.

**See**: [Secrets and Env Standards](./repo-governance/conventions/security/secrets-and-env-standards.md)

### Agent Workflow Orchestration

Maintain tasks; plan non-trivial work in the harness task list unless the user literally requests a
repository plan. Exhaust instructions, repository evidence, history, safe diagnostics, and bounded
reversible assumptions before asking the user; never assume material authority or preference. Hand the user only steps needing their own access, presence, or a new decision. Preserve
user-set rules across compaction/handoff; reconcile before resuming. N+1 agents (N=3). Reconcile `git status` with the
ledger. Hand-author canonicals (`agents/`, `.agents/skills/`); generate routes together. New worktree: follow
[worktree setup](./repo-governance/development/workflow/worktree-setup.md). Poll CI every 2
minutes; never `gh run watch`. If main only polls non-CI background work, update user every 5 minutes.

**See**: [agent-workflow-orchestration.md](./repo-governance/development/agents/agent-workflow-orchestration.md)

## Manual Verification & CI Blockers

Verify UI/API behaviour manually; investigate CI failures at the root cause, never bypass.

**See**: [ci-blocker-resolution.md](./repo-governance/development/quality/ci-blocker-resolution.md)

## AI Agents

[Canonical agents](./agents/README.md) and skills under `.agents/skills/` are authoritative;
regenerate and validate every generated route with the pinned Rhino adapter commands, never by
hand. Dispatch every create, modify, update, or delete of code or declarative configuration to the fitting
`swe-*` agent (exceptions in [SWE Delegation](./repo-governance/development/agents/swe-delegation.md)).

Agent routes are
[machine-local](./repo-governance/conventions/structure/multi-harness-binding/machine-local-adapters.md): each machine
generates its own and none is committed. A person's models go in the ignored override, per
[Local Configuration](./repo-governance/conventions/structure/local-configuration.md).

**See**: [ai-agents.md](./repo-governance/development/agents/ai-agents.md)

## Local Agent Context

Before a task touches another repository, folder, or machine, run `./rhino context list`; never guess a path or host,
and never commit or quote what the local files hold.

**See**: [local-agent-context.md](./repo-governance/conventions/structure/local-agent-context.md),
[value-homes.md](./repo-governance/conventions/structure/value-homes.md)

## Plans & Temporary Files

`generated-reports/` holds human-requested artifacts; `local-tmp/<agent-family>/` holds agent
working state. Regenerate swept artifacts; never protect.

**See**: [plans.md](./repo-governance/conventions/structure/plans.md)

## Important Notes

Stage/commit only when explicitly instructed. License MIT; see
[LICENSING-NOTICE.md](./LICENSING-NOTICE.md).

## Related Repositories

The seven **OSE Code Repositories** (`ose-projects`), this one included, are a routing set: never a
parent repo, synchronized group, or shared release. Independence: the private sibling
[ose-private](https://github.com/wahidyankf/ose-private) (Private); neither is the other's source;
either changes any rule or RHINO pin without
consulting or notifying the other. Upstream consumption, pinned, never copied here:
[RHINO](https://github.com/wahidyankf/rhino), [HIPPO](https://github.com/wahidyankf/hippo),
[py-typekit](https://github.com/wahidyankf/py-typekit). Knowledge sharing:
[BeaverNest](https://github.com/wahidyankf/beaver-nest),
[ose-rules](https://github.com/wahidyankf/ose-rules).

[Details](./docs/reference/related-repositories.md)

## Platform Binding Examples

Vendor names live in the linked catalog, not here. `repo-config.yml` `harness:` is authoritative.

**See**: [platform catalog](./docs/reference/platform-bindings.md)
