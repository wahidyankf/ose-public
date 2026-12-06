# Common Development Workflow — Pre-commit Automation

## Automated Quality Gates

Each Husky hook runs one surface of the `repo-config.yml` gate registry through
`./rhino gate run --surface <surface>`. List the live gates with `./rhino gate list`.

**Pre-commit Hook**:

1. **Guard staged paths**: The `tracked-paths` gate refuses a secret, machine-local file, or generated
   agent adapter by its path.
2. **Format staged files**: The `format-staged` gate runs Prettier and each language's formatter on
   staged files and stages the result. The hook runs no other check; linting and validation run on the
   pull-request surface.

**Commit-msg Hook**:

- **Commit-message gate**: Runs Commitlint on the message
- **Blocks the commit** on any declared `commit-msg` gate failure

**Pre-push Hook**:

- **Declared pre-push gate**: The `public-safety-range` leak scan over the pushed commits
- No `test:quick`, Markdown lint, or environment check runs here

**PR Quality Gate** (`pr-quality-gate.yml`):

- **The whole `pull-request` surface**: Every pre-commit and commit-msg gate over the changed range;
  formatting must replay with no diff
- **Run `test:quick` for affected projects**: Language jobs run affected `typecheck`, `lint`, and
  `test:quick` — every project must expose a `test:quick` target

> **Note**: `test:integration` and `test:e2e` do NOT run in pre-commit, pre-push, or PR gates.
> Select only impacted targets manually during development/review; scheduled GitHub Actions
> workflows run the complete suites. See [Nx Target Standards](../../../../repo-governance/development/infra/nx-targets.md)
> for the full execution model.

## Trust the Automation

**Philosophy**: Focus on code quality, let automation handle style

**What This Means**:

- Don't manually format code (Prettier handles it)
- Don't worry about markdown formatting (automated)
- Run `./rhino md internal-link validate` when you add, move, or rename a Markdown file (`md-internal-link`
  checks links only on the pull request)
- Trust that affected tests run in the PR quality gate

**If Pre-commit Hook Fails**:

1. Read the error message carefully
2. Fix the reported issue
3. Re-stage files if needed
4. Commit again (creates NEW commit, don't amend unless asked)

**Common Failures**:

- **Markdown linting (PR quality gate)**: Run `npm run lint:md:fix` to auto-fix
- **Formatting replay on a PR**: Commit through the pre-commit hook so `format-staged` formats the
  file, or run `./rhino gate run --surface pre-commit` on the staged change
- **Test failures (PR quality gate)**: Fix the failing test, commit, push again
- **Commit message format**: Rewrite commit message following Conventional Commits
