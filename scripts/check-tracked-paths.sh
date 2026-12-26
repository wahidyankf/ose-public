#!/usr/bin/env bash
# Refuse a forbidden path anywhere in the Git index. `env validate` judges the changes staged against HEAD, and a
# pull-request checkout stages nothing, so it is shown the whole index instead: a copy of it beside an empty Git
# directory, where every path is new. The patterns stay in `environment.staged` in repo-config.yml. Only names are
# judged; no file is opened for them.
set -euo pipefail

repo_root=$(CDPATH='' cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
cd -- "${repo_root}"

# Read the index path before clearing Git's variables: a hook names the index it is committing.
index=$(git rev-parse --git-path index)
tracked=$(git ls-files)
scratch=$(mktemp -d "${TMPDIR:-/tmp}/tracked-paths.XXXXXX")
# A signal must end the run: going on after the clean-up would judge an empty index and pass.
trap 'rm -rf -- "$scratch"' EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
cp -- "${index}" "${scratch}/index"
while IFS= read -r name; do
	unset "${name}"
done < <(git rev-parse --local-env-vars || true)
# `allowed` takes exact paths only, so the one template each consumer may keep leaves the copy first. A template in a
# protected folder stays, as the agent policy protects the whole folder.
GIT_INDEX_FILE="${scratch}/index" git ls-files -z -- ':(glob)**/.env.example' \
	':(exclude,glob,icase)**/secrets/**' ':(exclude,glob,icase)**/credentials/**' |
	GIT_INDEX_FILE="${scratch}/index" git update-index -z --force-remove --stdin
git init -q "${scratch}/empty"
# What `env validate` is about to judge. Its count cannot say this: it also counts the declared detector sources.
judged=$(GIT_DIR="${scratch}/empty/.git" GIT_WORK_TREE="${repo_root}" GIT_INDEX_FILE="${scratch}/index" \
	git diff --cached --name-only --diff-filter=d)

status=0
report=$(GIT_DIR="${scratch}/empty/.git" GIT_WORK_TREE="${repo_root}" GIT_INDEX_FILE="${scratch}/index" \
	./rhino env validate 2>&1) || status=$?
printf '%s\n' "${report}"
((status == 0)) || exit "${status}"
# A pass that judged nothing is no pass while the index tracks files.
if [[ -n ${tracked} && -z ${judged} ]]; then
	printf '[tracked-paths] the guard judged no file of a non-empty index\n' >&2
	exit 1
fi
