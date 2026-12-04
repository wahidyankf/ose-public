#!/usr/bin/env bash
# The remote-dispatch contract check passes on the repository's own rule and fails, naming the missing obligation, when
# any obligation is removed or the retired binding returns. Each case edits a copy in a directory this test creates.
set -euo pipefail

repo=$(CDPATH='' cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
work=$(mktemp -d "${TMPDIR:-/tmp}/remote-dispatch.XXXXXX")
trap 'rm -rf -- "$work"' EXIT HUP INT TERM
failures=0
fail() {
	printf 'FAIL: %s\n' "$1" >&2
	failures=$((failures + 1))
}

practice='repo-governance/development/practice'
module="$practice/resource-aware-development/remote-dispatch.md"
reset_fixture() {
	rm -rf -- "$work/repo"
	mkdir -p "$work/repo/scripts" "$work/repo/${module%/*}"
	cp "$repo/scripts/check-remote-dispatch-refusal.sh" "$work/repo/scripts/"
	cp "$repo/$module" "$work/repo/$module"
	cp "$repo/$practice/resource-aware-development.md" "$work/repo/$practice/"
	cp "$repo/$practice/resource-aware-development/README.md" "$work/repo/$practice/resource-aware-development/"
}
status=0
run_check() {
	status=0
	bash "$work/repo/scripts/check-remote-dispatch-refusal.sh" >"$work/stdout" 2>"$work/stderr" || status=$?
}
# refused CASE TEXT: the check must fail and name TEXT.
refused() {
	run_check
	[[ $status != 0 ]] || fail "$1: the check passed"
	grep -Fq -- "$2" "$work/stderr" || fail "$1: the failure does not name \`$2\`"
}

reset_fixture
run_check
[[ $status == 0 ]] || fail 'the repository rule does not pass its own check'

# One short phrase per obligation: where targets come from, each refusal, self, pressure, placement, and teardown.
# The backticks are literal Markdown.
# shellcheck disable=SC2016
for phrase in '43d7a58' 'context list' '`machines`' 'context: none' 'machines: none' 'invalid' 'command is unavailable' \
	'must not happen' 'recorded' 'refusal' 'Never dispatch to' 'non-normal' 'read normal' 'HIPPO boundary' \
	'placed on the target host' 'before remote work' 'delete it last' 'max-worktree' 'never suffices' \
	'public-outbound-safety.md' 'no-secrets-in-committed-files.md' 'no-machine-specific-commits.md'; do
	reset_fixture
	content=$(<"$work/repo/$module")
	# A phrase may wrap, so the copy is joined onto one line before the phrase leaves it.
	content=$(tr -s '[:space:]' ' ' <<<"$content")
	printf '%s\n' "${content//"$phrase"/removed}" >"$work/repo/$module"
	# Joining also removes the heading line; restore it so only the removed phrase can fail the check.
	printf '# Remote Dispatch\n' >>"$work/repo/$module"
	refused "without \`$phrase\`" "$phrase"
done

reset_fixture
printf '\nSet REMOTE_DISPATCH_HOME to a binding.\n' >>"$work/repo/$module"
refused 'the retired binding returns' 'REMOTE_DISPATCH_HOME'

reset_fixture
rm "$work/repo/$module"
refused 'missing module' 'missing'

if ((failures > 0)); then
	printf 'remote-dispatch check test: %s failure(s)\n' "$failures" >&2
	exit 1
fi
printf 'remote-dispatch check test: all cases pass\n'
