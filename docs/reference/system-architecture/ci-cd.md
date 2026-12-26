---
title: CI/CD Pipeline
description: Git hooks, GitHub Actions workflows, Nx build system, and development workflow
category: reference
tags:
  - architecture
  - ci-cd
  - github-actions
  - git-hooks
created: 2025-11-29
---

# CI/CD Pipeline

Git hooks, GitHub Actions workflows, Nx build system, and development workflow for the Open Sharia Enterprise platform.

## CI/CD Pipeline Overview

The platform uses a multi-layered quality assurance strategy combining local git hooks, GitHub
Actions workflows (CI), and Nx caching. All continuous integration is handled through GitHub
Actions. Commands described inside the hosted workflow sections are runner-owned and remain native;
local development commands use the root HIPPO consumer.

**Local development hooks:**

```mermaid
graph TD
    accTitle: CI/CD Pipeline Overview
    accDescr: Git Commit leads to Pre-commit + Commit-msg Hooks; Pre-commit + Commit-msg Hooks leads to Validated Commit; Validated Commit leads to Git Push.
    COMMIT[Git Commit]
    HOOKS[Pre-commit +<br/>Commit-msg<br/>Hooks]
    VALIDATED[Validated Commit]
    PUSH[Git Push]

    COMMIT --> HOOKS
    HOOKS --> VALIDATED
    VALIDATED --> PUSH

    classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef teal fill:#029E73,stroke:#000000,color:#000000
    class COMMIT,PUSH blue
    class HOOKS,VALIDATED teal
    classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

**Pre-commit registry gates (the staged-path guard, then the staged formatter):**

```mermaid
graph TD
    accTitle: CI/CD Pipeline Overview 2
    accDescr: Pre-commit Hook leads to Tracked Paths; Tracked Paths leads to Format Staged; Format Staged leads to Restaged Index.
    PRE_COMMIT[Pre-commit Hook]
    GUARD[Tracked Paths]
    FORMAT[Format Staged]
    INDEX[Restaged Index]

    PRE_COMMIT --> GUARD
    GUARD --> FORMAT
    FORMAT --> INDEX

    classDef teal fill:#029E73,stroke:#000000,color:#000000
    classDef brown fill:#CA9161,stroke:#000000,color:#000000
    class PRE_COMMIT teal
    class GUARD,FORMAT,INDEX brown
    classDef default fill:#0173B2,stroke:#000000,color:#FFFFFF
```

**Pre-push and remote CI flow:**

```mermaid
graph TD
    accTitle: CI/CD Pipeline Overview 3
    accDescr: Git Push leads to Pre-push Hook; Git Push leads to Pull Request; Pull Request leads to Env Branch + Vercel.
    PUSH[Git Push]
    PRE_PUSH[Pre-push Hook]
    PR[Pull Request]
    DEPLOY[Env Branch + Vercel]

    PUSH --> PRE_PUSH
    PUSH --> PR
    PR --> DEPLOY

    classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef teal fill:#029E73,stroke:#000000,color:#000000
    classDef purple fill:#CC78BC,stroke:#000000,color:#000000
    classDef orange fill:#DE8F05,stroke:#000000,color:#000000
    class PUSH blue
    class PRE_PUSH teal
    class PR purple
    class DEPLOY orange
    classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

## Git Hooks (Local Quality Gates)

Each Husky hook is a thin shim that runs one surface of the `repo-config.yml` gate registry through
`./rhino gate run --surface <surface>` inside a `./hippo run` boundary. The registry, not this page,
owns every gate's command and order; list them with `./rhino gate list`. See
[Git Hook Lifecycle](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/workflow/git-hook-lifecycle.md).

### Pre-commit Hook

**Location**: `.husky/pre-commit` (`./rhino gate run --surface pre-commit`)

**Execution Order:** the two declared `pre-commit` gates:

1. **Staged-path guard** (the `tracked-paths` check): refuses a secret, machine-local file, or generated agent adapter
   by its path
2. **Formatting** (the `format-staged` mutation gate):
   - Formats staged files by extension (Oxfmt and each language's formatter)
   - Applies the formatted bytes to the index

Every other check, including the Markdown lint, the file-type linters, the configuration and environment checks, and
the public-safety tree screen, runs on the pull-request surface, so the commit stays fast.

**Impact**: Ensures committed files are formatted

### Commit-msg Hook

**Location**: `.husky/commit-msg` (`./rhino gate run --surface commit-msg --message-file "$1"`)

**Validation**: the declared `commit-msg` gate, `commit-message`, which runs Commitlint on the message

**Format**: `<type>(<scope>): <description>` per the
[Commit Message Convention](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/workflow/commit-messages.md)

**Impact**: Blocks a commit message that fails a declared gate

### Pre-push Hook

**Location**: `.husky/pre-push` (`./rhino gate run --surface pre-push --push-updates-stdin`)

**Execution Order:** the declared `pre-push` gate — today the public-safety range scan over the pushed commits.
Pre-push runs no `test:quick`, no Markdown lint, and no tree or environment check.

**Impact**: Blocks a push that fails a declared gate; tests run in the PR quality gate

## GitHub Actions Workflows

### PR Quality Gate Workflow

**File**: `.github/workflows/pr-quality-gate.yml`

**Trigger**: Pull request opened, synchronized, or reopened

**Steps:**

1. `Detect affected languages` reads the tags of `nx affected` projects.
2. `Repository policy` runs the whole `pull-request` surface with
   `./rhino gate run --surface pull-request --base <sha> --head <sha>`; `format-staged` replays the
   formatters over the changed paths and fails on any difference.
3. One job per detected language (TypeScript, Flutter, Go, Elixir, Python) runs affected
   `typecheck`, `lint`, and `test:quick` (plus `compat:min-version` where declared). The TypeScript, Go,
   Elixir, and Python integration jobs run affected `test:integration`.
4. When OrganicLever image inputs change, `organiclever-image-amd64` builds on a verified native Linux AMD64 runner,
   checks ports 3200 and 3320, and scans the local image for vulnerabilities. The image stays on the runner.
5. The stable `quality-gate` join needs every other job above, including the reusable `validate-env`,
   `hippo-consumer-smoke`, and `rhino-consumer-smoke` workflows, and fails if any required job failed.

**Purpose**: Full quality gate on every PR. The registry is the check-set source of truth for the
`pull-request` surface; `gate validate` checks its composition. The workflow has no push trigger:
protected `main` requires an up-to-date branch, so the PR run tests the tree that merges.

**Note**: The standalone `markdown-validate.yml` workflow has been deleted. Per-file Markdown
validators (markdownlint, mermaid, heading hierarchy, naming, front matter) run as declared
`pull-request` gates; this workflow's Repository policy job runs the
`pull-request` surface through `./rhino gate run`. The repo-wide
`md-internal-link`, `md-readme-index`, and `word-budget` checks are declared on the `pull-request` surface only (see `./rhino gate list`).

### Registry-derived CI matrix

The former scheduled whole-repository quality workflow is retired. Gate-surface checks run through
`pr-quality-gate.yml`; scheduled service workflows retain their explicit full test-layer, audit, or
deployment responsibilities. Product workflows cover their owning groups, while
`non-product-full-quality.yml` covers libraries and executable tools.

### Non-Product Full-Quality Workflow

**File**: `.github/workflows/non-product-full-quality.yml`

**Trigger**: Scheduled at 8 AM and 8 PM WIB daily or manual `workflow_dispatch`

**Steps**: Run complete non-product Unit and static quick gates serially, then every applicable
non-networked Integration suite, then every applicable complete public-boundary E2E suite. The
ordered jobs fail closed; Integration and E2E remain outside pre-commit, pre-push, and the PR gate.

**Purpose**: Ensure libraries and executable tools receive full scheduled test-layer coverage even
when no product deployment workflow owns them.

### AyoKoding Web Release

**Release**: this repository has no workflow that releases ayokoding-www. The private repository's deploy pipeline releases `main` to a VM once it is enabled, and this repository only asks for that release (see the next section). There is no deploy branch, and Vercel does not build it. Until the pipeline is enabled, a merge to `main` is merged, not deployed.

**Purpose**: Serve ayokoding.com, a Go and htmx application, from a VM

### VM-Served Site Test and Deploy-Request Workflows

**Files**: `.github/workflows/ayokoding-web-test-deploy-prod.yml` and `.github/workflows/ose-web-test-deploy-prod.yml`

**Trigger**: Scheduled twice daily, the two sites one hour apart (times in the [CRON Schedule](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/infra/ci-conventions/github-actions-reusable-workflows-and-cron-scheduling.md#cron-schedule)) or manual `workflow_dispatch`

**Steps:**

Each workflow runs a `guard` job that fails unless the run is on `main`, then `quick`, `integration` and `e2e` in the
full-quality test order, then `deploy-request`. `deploy-request` runs only when all three passed. It sends the tested
commit and run id to the matching deploy workflow of `ose-private` (`workflow_dispatch` through the API) and records the HTTP
status in the job summary. `ayokoding-web-test-deploy-prod` also runs a read-only crawl of the public site that never gates
the request.

**Trust boundary**: no deploy credential lives in this repository and no job has a `write` permission. Only
`deploy-request` reads the dispatch token, and it ends successfully and sends nothing while the token is absent. A consumer
in another repository decides whether to deploy; this repository does not read or depend on that decision. The shape
rules are in [Scheduled Test-and-Request Workflows](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/infra/ci-conventions/github-actions-reusable-workflows-and-cron-scheduling.md#scheduled-test-and-request-workflows).

**Purpose**: Deploy a VM-served site only from a tested `main` commit, without holding the deploy credential here

### OrganicLever Web Test + Deploy Workflow

**File**: `.github/workflows/organiclever-www-test-local-deploy-prod.yml`

**Trigger**: Scheduled (6 AM and 6 PM WIB daily) or manual `workflow_dispatch`

**Steps:**

1. Detect changes in `apps/organiclever-www/` vs `prod-organiclever-www` branch
2. If changes exist (or `force_deploy=true`): install Node.js and pnpm through pinned mise
3. Install dependencies and run `nx build organiclever-www`
4. Force-push `main` to `prod-organiclever-www`; Vercel auto-builds

**Purpose**: Automated scheduled deployments for organiclever.com with change detection to avoid unnecessary builds

### Web UI Storybook Deploy Workflow

**File**: `.github/workflows/web-ui-build-deploy-prod.yml`

**Trigger**: Scheduled (daily at 00:00 UTC) or manual `workflow_dispatch`

**Steps:**

1. Compare the Storybook inputs with `prod-web-ui`: `libs/ts-web-ui/`, its `ts-web-ui-token` workspace
   dependency, and the root package, Nx, TypeScript, and pnpm configuration files that affect the
   build.
2. Build the shared `ts-web-ui` lib's Storybook (`nx run ts-web-ui:storybook:build`) only when that
   comparison finds a change.
3. Force-push `HEAD` to `prod-web-ui` only after a successful changed-input build.

**Purpose**: Poll daily for Storybook-input changes and publish the `ts-web-ui` component library's
Storybook to `prod-web-ui` only when the deployed baseline is stale. Unchanged scheduled or manual
runs are no-ops, avoiding both the Storybook build and the Vercel deployment.

The Vercel install and build commands for OrganicLever and Web UI run `scripts/vercel-toolchain.sh`.
It verifies the pinned mise release and uses Node.js 24.24.0 and pnpm 12.29.0 for the frozen install and build.
Vercel manages the function runtime within Node.js 24.x and rolls out its patch updates.

### PR Quality Gate Workflow (duplicate entry)

**File**: `.github/workflows/pr-quality-gate.yml`

**Trigger**: Pull request opened, synchronized, or reopened

**Purpose**: Runs affected tests and quality checks for pull requests (see primary entry above)

## Nx Build System

**Caching Strategy:**

- **Cacheable Operations**: `build`, `test`, `lint`
- **Cache Location**: Local + Nx Cloud (if configured)
- **Affected Detection**: Compares against `main` branch

**Build Optimization:**

- **Affected Builds**: `nx affected -t build` only builds changed projects
- **Dependency Graph**: Automatically builds dependencies first
- **Parallel Execution**: Runs independent tasks concurrently

**Target Defaults:**

```json
{
  "build": {
    "dependsOn": ["^build"],
    "outputs": ["{projectRoot}/dist"],
    "cache": true
  },
  "test": {
    "dependsOn": ["build"],
    "cache": true
  },
  "lint": {
    "cache": true
  }
}
```

## Development Workflow

### Standard Development Flow

1. **Start Development**:

   ```bash
   ./hippo run --class service --resource-tier standard --disk-path . -- pnpm exec nx dev [project-name]
   ```

2. **Make Changes**:
   - Edit code/content
   - Test locally

3. **Commit Changes**:

   ```bash
   git add .
   git commit -m "type(scope): description"
   ```

   - Pre-commit hook runs:
     - Refuses forbidden paths (`tracked-paths`)
     - Formats staged files (`format-staged`)
   - Commit-msg hook runs Commitlint on the message (`commit-message`)
   - Commit created

4. **Push to Remote** — target follows the declared Delivery Mode:

   ```bash
   # Default (`worktree-to-pr`): push the short-lived plan branch
   git push origin <plan-branch>

   # Direct-push modes, when explicitly declared:
   git push origin main
   ```

   - Pre-push hook runs (on any push target):
     - Screens the outgoing commits for public safety (the leak scan)
     - Runs no tests, no Markdown lint, and no environment check

5. **Open a Pull Request** — the default path (`worktree-to-pr`); skip only under a declared direct-push mode:
   - GitHub Actions run the full quality gate on every PR event
   - The exact current head and base must pass the required `quality-gate`
   - A focused agent pass checks the current head for secrets, protected environment values, and
     machine-specific paths
   - Applicable UI/API surface gates run before merge
   - Semantic PR review runs only when the user explicitly invokes it
   - Merge once the repository merge preconditions hold — `[AI]` by default

6. **Deploy** (for Vercel-deployed apps):

   ```bash
   git checkout prod-[app-name]
   git merge main
   git push origin prod-[app-name]
   ```

   - Vercel automatically builds and deploys

### Quality Assurance Layers

```mermaid
graph TB
    accTitle: Quality Assurance Layers
    accDescr: Code Changes leads to Public Safety Block; Public Safety Block leads to Format Auto-fix; Format Auto-fix leads to Markdown Lint Block; Markdown Lint Block leads to PR Format Verify; and 5 more links.
    CODE[Code Changes]

    subgraph "Layer 1: Local Hooks"
        L1_SAFE[Public Safety<br/>Block]
        L1_FORMAT[Format<br/>Auto-fix]
        L1_MD[Markdown Lint<br/>Block]
    end

    subgraph "Layer 2: GitHub Actions"
        L2_FORMAT[PR Format<br/>Verify]
        L2_POLICY[PR Gate Set<br/>Block]
        L2_TEST[Affected Tests<br/>Block]
    end

    subgraph "Layer 3: Nx Caching"
        L3_BUILD[Smart Builds<br/>Affected Only]
        L3_CACHE[Task Cache<br/>Skip Unchanged]
    end

    DEPLOY[Deployment]

    CODE --> L1_SAFE
    L1_SAFE --> L1_FORMAT
    L1_FORMAT --> L1_MD

    L1_MD --> L2_FORMAT
    L2_FORMAT --> L2_POLICY
    L2_POLICY --> L2_TEST

    L2_TEST --> L3_BUILD
    L3_BUILD --> L3_CACHE
    L3_CACHE --> DEPLOY

    classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef teal fill:#029E73,stroke:#000000,color:#000000
    classDef orange fill:#DE8F05,stroke:#000000,color:#000000
    classDef purple fill:#CC78BC,stroke:#000000,color:#000000
    classDef brown fill:#CA9161,stroke:#000000,color:#000000
    class CODE blue
    class L1_FORMAT,DEPLOY teal
    class L1_SAFE,L1_MD,L2_POLICY,L2_TEST orange
    class L2_FORMAT purple
    class L3_BUILD,L3_CACHE brown
    classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

### Quality Gate Categories

**Auto-fix Gates** (apply fixes locally; the PR surface verifies and never fixes):

- Formatting (`format-staged`, pre-commit)

**Blocking Gates** (Must pass to proceed; the registry owns each surface, see `./rhino gate list`):

- Staged-path guard (`tracked-paths`, pre-commit and PR)
- Public-safety screens (pre-push range scan, PR tree scan)
- Commit-message format lint (commit-msg, PR)
- Markdown linting and validators (PR)
- Environment policy validation (PR)
- Format verification (PR)
- Affected `typecheck`, `lint`, and `test:quick` (PR language jobs)

Link-target validation (`md-internal-link`), README-index validation (`md-readme-index`), and governance word
budgets (`word-budget`) scan the whole tree on the pull-request surface. Link anchors are not
validated by any gate.
