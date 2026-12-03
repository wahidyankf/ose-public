#!/usr/bin/env bash
# Generate this machine's agent adapters. Git hooks, the npm prepare step, and harness session starts call this, so it
# never fails and never stalls its caller: it waits `bound` seconds for HIPPO admission and generation together, and on
# any failure prints one warning to stderr and exits 0. Generation writes files, so it takes the standard HIPPO tier.
set -uo pipefail

# CI runs no harness, so it needs no adapters.
[[ -z ${CI:-} ]] || exit 0

# Git hooks export selectors that would point Git queries away from this checkout.
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES \
	GIT_COMMON_DIR GIT_NAMESPACE GIT_PREFIX

# Seconds to wait for the run, then for it to release after TERM. Their sum stays under every session-start timeout.
bound=60
grace=15

root=$(CDPATH='' cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
generate=(./rhino harness adapters generate --local)
manual="./hippo run --class transactional --resource-tier standard --disk-path . -- ${generate[*]}"
# A caller already inside a HIPPO boundary holds the one this run needs; a second would stall.
if [[ -z ${HIPPO_SESSION:-} ]]; then
	generate=(./hippo run --class transactional --resource-tier standard --disk-path . -- "${generate[@]}")
fi

warn() {
	printf 'warning: local agent adapters were not generated (%s); run: %s\n' "$1" "$manual" >&2
}

# running_after SECONDS: wait for the run to end, at most that long; true when it is still running.
running_after() {
	local deadline=$((SECONDS + $1))
	while kill -0 "$run" 2>/dev/null; do
		((SECONDS < deadline)) || return 0
		sleep 0.2
	done
	return 1
}

# TERM is HIPPO's clean stop: a queued run leaves the queue, and a started one stops its child and frees its lease.
# Nothing is killed outright, which would strand both; a run slower than `grace` finishes stopping on its own.
stop_run() {
	kill -TERM -- "-$run" 2>/dev/null
	running_after "$grace"
}

run=''
trap '[[ -z $run ]] || stop_run; warn "interrupted"; exit 0' HUP INT TERM

set -m # the run leads its own process group, so one signal reaches every process of it
(cd "$root" && exec "${generate[@]}") >/dev/null 2>&1 </dev/null &
run=$!
set +m

if running_after "$bound"; then
	stop_run
	warn "gave up after ${bound}s"
elif ! wait "$run"; then
	warn "generation failed"
fi
exit 0
