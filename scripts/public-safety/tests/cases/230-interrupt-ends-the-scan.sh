# shellcheck shell=bash
# A signal stops the scan. Bash runs a trap only after the foreground command returns, and resumes the
# script unless the trap exits; an interrupted gate must end as a scan error, not finish as clean.
# run.sh exports these before it sources this case; a missing one fails here, not mid-assertion.
CASE_TMP=${CASE_TMP:?run.sh exports CASE_TMP}
PUBLIC_SAFETY_ROOT=${PUBLIC_SAFETY_ROOT:?run.sh exports PUBLIC_SAFETY_ROOT}

# A fixture repository holding copies of the gate, so the scan runs against it.
make_fixture() {
	local repo=$1
	mkdir -p "${repo}/scripts/public-safety" || return 1
	cp "${PUBLIC_SAFETY_ROOT}/scripts/public-safety/check.sh" \
		"${PUBLIC_SAFETY_ROOT}/scripts/public-safety/outbound-preflight.sh" \
		"${PUBLIC_SAFETY_ROOT}/scripts/public-safety/shape-terms.txt" \
		"${repo}/scripts/public-safety/" || return 1
	chmod +x "${repo}/scripts/public-safety/check.sh" "${repo}/scripts/public-safety/outbound-preflight.sh"
}

run() {
	local repo msg out rc
	repo="${CASE_TMP}/repo"
	make_fixture "${repo}" || return 1
	# A stand-in leaf that interrupts the wrapper that started it, then reports success.
	cat >"${repo}/scripts/public-safety/outbound-preflight.sh" <<'STUB'
#!/usr/bin/env bash
kill -INT "$PPID"
exit 0
STUB
	chmod +x "${repo}/scripts/public-safety/outbound-preflight.sh"
	msg="${CASE_TMP}/message.txt"
	printf 'ordinary commit message\n' >"${msg}"
	git init -q "${repo}" >/dev/null 2>&1 || return 1

	out=$(cd "${repo}" && RHINO_GATE_SURFACE=commit-msg bash scripts/public-safety/check.sh "${msg}" 2>&1)
	rc=$?
	assert_exit 2 "${rc}" "exit code for a scan interrupted by a signal" || return 1
	assert_contains "scan-error" "${out}" "diagnostic" || return 1
	assert_absent "commit-msg: clean" "${out}" "summary" || return 1
}
