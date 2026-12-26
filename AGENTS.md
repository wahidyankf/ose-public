# AGENTS.md

For English replies and repository text, use clear, simple, natural English; preserve localized content and user-facing values.

## What This Repository Is

open-sharia-enterprise is a pre-alpha, Sharia-compliant enterprise platform. It is an Nx monorepo that uses Node.js 24.24.0 and pnpm 12.29.0, pinned through mise. The code is MIT-licensed and public. Development is trunk-based: `main` is the only integration branch.

This repository, ose-public, is one of eight ose-projects repositories: hippo, ose-public, ose-private, rhino, ose-rules, py-typekit, ex-bdd, and super-agent. The grouping is a navigation label only. The repositories share no code, release, or parent.

Layout: `apps/` holds deployable applications, `libs/` holds libraries, `specs/` holds Gherkin specifications, C4 diagrams, and OpenAPI contracts, `docs/` holds documentation, `scripts/` holds gate scripts, `infra/` holds local development infrastructure. Project Plans live outside this repository.

## Install, Build, Test, Lint

Run project commands through the pinned HIPPO consumer, which admits work against the machine's resources:

```bash
./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm install --frozen-lockfile
./hippo run --class ephemeral --resource-tier heavy --disk-path . -- pnpm exec nx run-many -t build
./hippo run --class ephemeral --resource-tier heavy --disk-path . -- pnpm exec nx run [project]:test:quick
./hippo run --class ephemeral --resource-tier heavy --disk-path . -- pnpm exec nx affected -t build,test:quick,lint
```

Run the pull-request gate locally before you push. Its checks are declared in `repo-config.yml`:

```bash
./hippo run --class ephemeral --resource-tier standard --disk-path . -- ./rhino gate run --surface pull-request --base <base-sha> --head <head-sha>
./hippo run --class ephemeral --resource-tier standard --disk-path . -- ./rhino repo-config validate
```

`./rhino gate list --output text` prints the declared surfaces. The hooks in `.husky/` run the pre-commit, commit-msg, and pre-push surfaces. `pnpm install` sets the hooks path.

## Safety Rules

- Never commit, print, quote, or log a secret, token, key, or real environment value. Only `.env.example` templates are committable.
- Never read, write, or edit `.env.prod` or `.env.stag`.
- Never open files under `secrets/` or `credentials/`.
- Never access a production data store. Give the human the query to run instead.
- Never set or change a git identity.
- Never commit to a `prod-*` or `stag-*` branch.
- Never bypass a hook or a gate: no `--no-verify`, no lint suppression, no weakened threshold, no skipped test.
- Public repository rules: committed files hold no machine paths, host names, private addresses, or personal data.
- Add a dependency only when it is unavoidable. Pin it exactly and report it in the change. Never take a release that is 14 days old or younger, or that has a known CVE. A version bump takes the latest LTS patch, or else the newest CVE-clean release at least 60 days old. Record an exception in the [security waiver register](docs/reference/security-waivers.md).

## Live Deploys

A merge reaches production. The scheduled deploy workflows (`*-deploy-prod.yml` in `.github/workflows/`) rebuild and deploy the live sites. Before you merge a change that affects a deployed site, record the live release in the pull request. After the deploy, verify the live site. To roll back, open and merge a revert pull request.

## Test-First and Gate Expectations

- Write the failing test first, then the code that makes it pass, then refactor. The gates enforce this.
- Each behaviour needs a passing test at the narrowest layer that proves it. Unit tests are always required.
- A behaviour change that the project specifies starts with a Gherkin scenario under `specs/`.
- A bug fix needs a regression test.
- A flaky test is a defect. Fix its root cause. Never retry, sleep, widen, loosen, skip, or quarantine it.

## Delivery

- Work in a task worktree at `worktrees/<task>` inside this repository. Do not create sibling worktree directories.
- Commit with Conventional Commits: an imperative subject with no final period.
- Commit, push, or open a pull request only when the task asks for it.
- A pull request needs the green `quality-gate` check, which is the aggregate job of `pr-quality-gate.yml`. Its branch must be up to date with `main`, and every review conversation must be resolved.
- Run the outbound leak screen, `scripts/public-safety/outbound-preflight.sh`. It must exit `0`. No waiver is allowed.
- Before every push and every merge, a leak review of the exact head commit must pass. The review runs from a command center outside this repository. A new head needs a new review.
- An agent merges only a pull request that has been ready for review for at least 30 minutes.
- Pipeline outage: a pipeline may be bypassed for one change only when all of these hold. The outage is verified live against the provider's status page. The review still happened. No required check is bypassed, and where branch protection requires a result, this exception does not apply. The decision is recorded in the pull request.
