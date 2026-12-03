#!/usr/bin/env bash
# Verify the remote-dispatch target, refusal, and placement contract (RD-A2).
set -euo pipefail

repo_root=$(CDPATH='' cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)

module="$repo_root/repo-governance/development/practice/resource-aware-development/remote-dispatch.md"
entrypoint="$repo_root/repo-governance/development/practice/resource-aware-development.md"
map="$repo_root/repo-governance/development/practice/resource-aware-development/README.md"

failed() {
	printf 'FAIL: %s\n' "$1" >&2
	exit 1
}
# Assertions use short phrases: proseWrap reflows long lines, so a long phrase can split. A line break inside a phrase
# counts as a space.
requires() {
	local text
	text=$(tr -s '[:space:]' ' ' <"$1")
	[[ $text == *"$2"* ]] || failed "${1#"$repo_root/"} does not state \`$2\`"
}

for document in "$module" "$entrypoint" "$map"; do
	[[ -r "$document" ]] || failed "${document#"$repo_root/"} is missing or unreadable"
done

# The environment binding is retired: targets come from the agent context listing.
! grep -Fq 'REMOTE_DISPATCH_HOME' "$module" "$entrypoint" || failed 'the retired REMOTE_DISPATCH_HOME binding is named'

grep -Fxq '# Remote Dispatch' "$module" || failed 'the module has no Remote Dispatch heading'
# The backticks are literal Markdown.
# shellcheck disable=SC2016
for phrase in '43d7a58' 'context list' '`machines`' 'context: none' 'machines: none' 'invalid' 'command is unavailable' \
	'must not happen' 'recorded' 'refusal' 'Never dispatch to' 'non-normal' 'read normal' 'HIPPO boundary' \
	'placed on the target host' 'before remote work' 'delete it last' 'max-worktree' 'never suffices' \
	'public-outbound-safety.md' 'no-secrets-in-committed-files.md' 'no-machine-specific-commits.md'; do
	requires "$module" "$phrase"
done
requires "$entrypoint" 'remote-dispatch.md'
requires "$entrypoint" 'sits on the target'
requires "$map" 'remote-dispatch.md'

printf '%s\n' 'Remote-dispatch refusal contract: PASS'
