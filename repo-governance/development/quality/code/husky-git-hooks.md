---
description: "How Husky wires git hooks in this repository."
when_to_use: "Use when configuring or debugging a Husky git hook."
---

# Husky - Git Hooks

**Purpose**: Manage git hooks to run automated checks at specific points in the git workflow.

**Hooks Configured**:

- `.husky/pre-commit` - Runs before commit is created
- `.husky/commit-msg` - Runs after commit message is entered
- `.husky/pre-push` - Runs before pushing to remote
- `.husky/post-merge` and `.husky/post-checkout` - Generate this machine's agent adapters after a merge or a branch
  checkout; they run no check and never fail

**Why Husky**: Ensures all developers have the same git hooks configured automatically after running `pnpm install --frozen-lockfile`. Hooks are stored in the repository (`.husky/` directory) for version control.
