---
description: "Fixes for oxfmt, commitlint, and non-running hooks."
when_to_use: "Use when oxfmt, commitlint, or a hook misbehaves."
---

# Troubleshooting: oxfmt, Commitlint, and Hooks Not Running

## oxfmt Fails to Format

**Symptom**: Pre-commit hook fails with oxfmt errors

**Solutions**:

1. Check if the file has syntax errors (oxfmt can't format invalid code)
2. Run oxfmt manually to see detailed error:
   `rtk ./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec oxfmt [file]`
3. Fix syntax errors, then commit again

## Commit-msg Hook Blocks a Commit

**Symptom**: Commit-msg hook fails but the message looks like Conventional Commits

**Cause**: The hook runs the `commit-message` gate, which runs Commitlint. A failure means the message breaks the
format, and Commitlint names the rule (for example `[type-empty]`).

**Solutions**:

1. Read the rule Commitlint reports
2. Amend the message to the format below and commit again

## Commitlint Rejects a Message You Checked

**Symptom**: The commit-msg hook, or an on-demand Commitlint run, exits 1

**Solutions**:

1. Verify message follows exact format: `<type>(<scope>): <description>`
2. Check type is lowercase and from valid list
3. Ensure description is in imperative mood
4. See [Commit Message Convention](../../workflow/commit-messages.md) for complete rules

## Hooks Not Running

**Symptom**: Git hooks don't execute when committing or pushing

**Solutions**:

1. Run `./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm install --frozen-lockfile` to ensure Husky is set up
2. Check `.husky/` directory exists with hook files
3. Verify hook files are executable: `ls -la .husky/`
4. If needed, make executable: `chmod +x .husky/pre-commit .husky/commit-msg .husky/pre-push`
