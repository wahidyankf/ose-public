#!/usr/bin/env bash
# Tests for format-lint-markdown.sh. The hook exits 0 in every case, so what it must prove is that it reaches the
# repository root and runs its formatter and linter there, whatever directory Claude Code runs it from.
set -uo pipefail

SOURCE="$(cd "$(dirname "$0")" && pwd)/format-lint-markdown.sh"
pass=0
fail=0
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

repo="$scratch/repo"
calls="$scratch/calls.log"
mkdir -p "$repo/.claude/hooks" "$repo/docs/deep"
cp "$SOURCE" "$repo/.claude/hooks/format-lint-markdown.sh"
# A stand-in for ./hippo: it records its working directory and the wrapped command, and runs nothing.
cat >"$repo/hippo" <<'STUB'
#!/usr/bin/env bash
printf 'cwd=%s argv=%s\n' "$PWD" "$*" >>"$CALLS_LOG"
exit 0
STUB
chmod +x "$repo/hippo"

# run LABEL CWD PAYLOAD [ENV...]: runs the copied hook from CWD and records what it called.
run() {
	local label="$1" cwd="$2" payload="$3"
	shift 3
	: >"$calls"
	(cd "$cwd" && printf '%s' "$payload" | env "$@" CALLS_LOG="$calls" "$repo/.claude/hooks/format-lint-markdown.sh" >/dev/null 2>&1)
	local code=$?
	if [ "$code" -ne 0 ]; then
		echo "FAIL: $label - exited $code, the hook must never block"
		fail=$((fail + 1))
		return 1
	fi
	return 0
}

expect_call() {
	local label="$1" pattern="$2"
	if grep -q -- "$pattern" "$calls"; then
		pass=$((pass + 1))
	else
		echo "FAIL: $label - no call matched: $pattern"
		sed 's/^/  recorded: /' "$calls"
		fail=$((fail + 1))
	fi
}

expect_no_call() {
	local label="$1" pattern="$2"
	if grep -q -- "$pattern" "$calls"; then
		echo "FAIL: $label - unexpected call matched: $pattern"
		fail=$((fail + 1))
	else
		pass=$((pass + 1))
	fi
}

# 1. Run from a subdirectory with CLAUDE_PROJECT_DIR set: the formatter and linter run at the root on the relative path.
run "subdirectory edit" "$repo/docs/deep" \
	"{\"tool_input\":{\"file_path\":\"$repo/docs/deep/page.md\"}}" CLAUDE_PROJECT_DIR="$repo" &&
	expect_call "subdirectory edit reaches the root" "cwd=$repo argv=run --class ephemeral" &&
	expect_call "subdirectory edit formats the relative path" "scripts/format-oxfmt.mjs" &&
	expect_call "subdirectory edit formats docs/deep/page.md" "docs/deep/page.md" &&
	expect_call "subdirectory edit lints at the root" "cwd=$repo argv=run --class ephemeral --resource-tier light --disk-path . -- markdownlint-cli2"

# 2. Without CLAUDE_PROJECT_DIR the hook finds the root from its own location.
run "no project variable" "$repo/docs/deep" \
	"{\"tool_input\":{\"file_path\":\"$repo/docs/deep/page.md\"}}" -u CLAUDE_PROJECT_DIR &&
	expect_call "fallback reaches the root" "cwd=$repo argv=run --class ephemeral --resource-tier light --disk-path . -- markdownlint-cli2"

# 3. A Markdown file outside the repository is not formatted, because the formatter takes repository paths.
run "outside the repository" "$repo/docs/deep" \
	'{"tool_input":{"file_path":"/elsewhere/notes.md"}}' CLAUDE_PROJECT_DIR="$repo" &&
	expect_no_call "outside file is not formatted" "format-oxfmt"

# 4. A file that is not Markdown triggers nothing.
run "not markdown" "$repo/docs/deep" \
	"{\"tool_input\":{\"file_path\":\"$repo/docs/deep/data.json\"}}" CLAUDE_PROJECT_DIR="$repo" &&
	expect_no_call "non-Markdown file is not formatted" "format-oxfmt" &&
	expect_no_call "non-Markdown file is not linted" "markdownlint"

echo "pass=$pass fail=$fail"
[ "$fail" -eq 0 ]
