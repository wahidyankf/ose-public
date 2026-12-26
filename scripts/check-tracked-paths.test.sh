#!/usr/bin/env bash
# Verify the tracked-path guard against the repository's own declared policy: a forbidden path anywhere in the Git index
# is refused, whether it is staged or already committed, as a pull-request checkout has it. Each case runs in a fixture
# repository it creates and removes; the checkout under test is never written.
set -euo pipefail

while IFS= read -r name; do
	unset "${name}"
done < <(git rev-parse --local-env-vars || true)
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null GIT_CONFIG_NOSYSTEM=1

repo=$(CDPATH='' cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
work=$(mktemp -d "${TMPDIR:-/tmp}/tracked-paths-test.XXXXXX")
work=$(CDPATH='' cd -- "${work}" && pwd -P)
trap 'rm -rf -- "$work"' EXIT HUP INT TERM
failures=0
fail() {
	printf 'FAIL: %s\n' "$1" >&2
	failures=$((failures + 1))
}

guard="${repo}/scripts/check-tracked-paths.sh"
[[ -f ${guard} ]] || {
	printf 'FAIL: the tracked-path guard is missing\n' >&2
	exit 1
}

fixture="${work}/repo"
in_fixture() {
	git -C "${fixture}" -c user.name=test -c user.email=test@example.invalid -c core.excludesFile=/dev/null "$@"
}
reset_fixture() {
	rm -rf -- "${fixture}" "${work}/linked"
	mkdir -p "${fixture}/scripts"
	cp "${guard}" "${fixture}/scripts/"
	cp "${repo}/repo-config.yml" "${repo}/rhino" "${repo}/rhino.lock" "${fixture}/"
	# `env validate` also reads the declared detector sources.
	local source
	while IFS= read -r source; do
		mkdir -p "$(dirname -- "${fixture}/${source}")"
		cp "${repo}/${source}" "${fixture}/${source}"
	done < <(sed -n '/^  detectors:/,/^[^ ]/s/^        - //p' "${repo}/repo-config.yml" || true)
	git init -q "${fixture}"
	put README.md
	in_fixture add -A
	in_fixture commit -q -m fixture
}
# put PATH...: create synthetic files.
put() {
	local path
	for path in "$@"; do
		mkdir -p "$(dirname -- "${fixture}/${path}")"
		printf 'synthetic\n' >"${fixture}/${path}"
	done
}
stage() {
	put "$@"
	in_fixture add -f -- "$@"
}
commit_paths() {
	stage "$@"
	in_fixture commit -q -m paths
}
status=0
# run_guard [ENV=VALUE...]: run the fixture's guard from its root.
run_guard() {
	status=0
	(cd "${fixture}" && env "$@" bash scripts/check-tracked-paths.sh) >"${work}/output" 2>&1 || status=$?
}
allows() {
	run_guard "${@:2}"
	if [[ ${status} != 0 ]]; then
		got_head=$(head -n 3 "${work}/output")
		fail "$1: refused with ${status}: ${got_head}"
	fi
}
# refuses CASE PATH [ENV=VALUE...]: the guard must exit 1 and name PATH.
refuses() {
	run_guard "${@:3}"
	[[ ${status} == 1 ]] || fail "$1: exit ${status}, expected 1"
	grep -Fq -- "$2" "${work}/output" || fail "$1: the finding does not name $2"
}

reset_fixture
allows 'a clean tree'

reset_fixture
commit_paths .env.example apps/web/.env.example repo-config.local.example.yml hippo.local.json.example
allows 'tracked example templates, at the root and beside a consumer'

reset_fixture
commit_paths .serena/project.yml .serena/README.md .commandcode/settings.json .claude/settings.json
allows 'tracked tool configuration beside machine-local tool files'

# `env validate` judges a staged edit by `allowed` alone, so that list names every tracked file a pattern matches. Only
# the names are read from this checkout; each fixture file is synthetic.
tracked_allowed=()
while IFS= read -r -d '' path; do
	tracked_allowed+=("${path}")
done < <(git -C "${repo}" ls-files -z -- ':(glob)**/.env.example' ':(glob)**/.serena/**' || true)
reset_fixture
commit_paths "${tracked_allowed[@]}"
for path in "${tracked_allowed[@]}"; do
	printf 'edited\n' >"${fixture}/${path}"
done
in_fixture add -f -- "${tracked_allowed[@]}"
status=0
(cd "${fixture}" && ./rhino env validate) >"${work}/output" 2>&1 || status=$?
if [[ ${status} != 0 ]]; then
	got_head=$(head -n 5 "${work}/output")
	fail "a staged edit to a tracked file: exit ${status}: ${got_head}"
fi
allows 'the guard over a staged edit to a tracked file'

reset_fixture
commit_paths docs/secrets.md src/credentials.go
allows 'ordinary files whose names only mention a protected folder'

for path in .env apps/web/.env.production apps/web/.env.example.bak apps/.env.example/.env repo-config.local.yml nested/agent-context.local.yml \
	.claude/agents/a.md .codex/agents/a.toml .opencode/agents/a.md .commandcode/agents/a.md .pi/agents/a.md \
	.agents/agents/a/AGENT.md secrets/token apps/web/secrets/key credentials/key apps/web/credentials/deep/key \
	secrets/.env.example apps/web/credentials/.env.example \
	Secrets/.env.example apps/web/CREDENTIALS/.env.example \
	hippo.local.json tools/hippo.local.json .claude/settings.local.json apps/web/.claude/settings.local.json \
	.commandcode/taste/taste.md .serena/memories/note.md .serena/cache/index .serena/project.local.yml \
	.rhino-adapter-transaction-1/a.md nested/.rhino-adapter-transaction-1/a.md \
	.commandcode/settings.local.json apps/web/.commandcode/settings.local.json apps/web/.commandcode/taste/taste.md \
	apps/web/.serena/memories/note.md; do
	reset_fixture
	commit_paths "${path}"
	refuses "${path} committed, nothing staged" "${path}"
done

reset_fixture
stage .env
refuses 'a forced add before its commit' .env

reset_fixture
stage hippo.local.json
refuses 'a forced add of the local resource policy before its commit' hippo.local.json

reset_fixture
commit_paths .env
in_fixture rm -q --cached .env
allows 'a staged removal of a tracked forbidden path'

# A partial commit hands its hook another index.
reset_fixture
cp "${fixture}/.git/index" "${work}/other-index"
put .env
GIT_INDEX_FILE="${work}/other-index" in_fixture add -f .env
allows 'the default index without the path'
refuses 'the index that Git names' .env GIT_INDEX_FILE="${work}/other-index"

reset_fixture
stage .env
refuses 'a hook environment that names the Git directory' .env GIT_DIR="${fixture}/.git" GIT_WORK_TREE="${fixture}"

reset_fixture
commit_paths .env
in_fixture worktree add -q "${work}/linked" -b linked
fixture="${work}/linked" refuses 'a linked worktree' .env
fixture="${work}/repo"

reset_fixture
printf 'not an index\n' >"${fixture}/.git/index"
run_guard
[[ ${status} != 0 ]] || fail 'an unreadable index passes'

# A cp that runs as the guard's own command stands in for what can happen while it copies the index.
shim="${work}/shim"
mkdir -p "${shim}"
# The shim expands its arguments and PPID when it runs, not here.
# shellcheck disable=SC2016
printf '#!/usr/bin/env bash\ncommand -p cp "$@"\nkill -s "$SHIM_SIGNAL" "$PPID"\n' >"${shim}/cp"
chmod +x "${shim}/cp"
reset_fixture
commit_paths .pi/agents/a.md
for stop in HUP:129 INT:130 TERM:143; do
	run_guard PATH="${shim}:${PATH}" SHIM_SIGNAL="${stop%:*}"
	[[ ${status} == "${stop#*:}" ]] || fail "${stop%:*} during the check: exit ${status}, expected ${stop#*:}"
done

printf '#!/usr/bin/env bash\nexit 0\n' >"${shim}/cp"
run_guard PATH="${shim}:${PATH}"
[[ ${status} == 1 ]] || fail "a check that judged no file of a non-empty index: exit ${status}, expected 1"
grep -Fq 'judged no file' "${work}/output" || fail 'a check that judged no file does not say so'

if ((failures > 0)); then
	printf 'tracked-path guard test: %s failure(s)\n' "${failures}" >&2
	exit 1
fi
printf 'tracked-path guard test: all cases pass\n'
