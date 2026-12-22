#!/bin/bash
# Claude Code PostToolUse hook for Markdown formatting and linting. An edited Markdown file is formatted by the
# repository's Oxfmt route, the only Markdown formatter, then linted by markdownlint-cli2. Both run inside a HIPPO
# boundary. A failure is reported and never blocks Claude Code.

# Extract file path from stdin JSON using jq
file_path=$(jq -r '.tool_input.file_path' 2>/dev/null)

# ./hippo, the formatter, and the linter are repository-relative, so the hook runs from the repository root whatever
# directory Claude Code runs it in. Without a project directory, the root is the one that holds this hook.
hook_dir="$(cd "$(dirname "$0")" && pwd)"
cd "${CLAUDE_PROJECT_DIR:-$hook_dir/../..}" || exit 0

# Only process markdown files
if [[ "$file_path" =~ \.md$ ]]; then
	# The formatter takes repository-relative paths, so an edit outside the repository root is left unformatted.
	relative_path="${file_path#"$PWD"/}"
	if [[ "$relative_path" != /* ]]; then
		./hippo run --class ephemeral --resource-tier light --disk-path . -- pnpm exec node scripts/format-oxfmt.mjs staged -- "$relative_path" || true
	fi

	# Run markdownlint-cli2 second (linting and auto-fixing)
	./hippo run --class ephemeral --resource-tier light --disk-path . -- markdownlint-cli2 --fix "$file_path" 2>/dev/null || true
fi

# Always exit 0 to avoid blocking Claude Code
exit 0
