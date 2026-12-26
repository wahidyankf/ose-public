# shellcheck shell=bash
# A commit that cannot be listed for a pushed range is a scan error. Before, `git rev-list ... || true` read an
# unlistable range as an empty one, and the push screened nothing for those commits.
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
	local repo out rc head
	repo="${CASE_TMP}/repo"
	make_fixture "${repo}" || return 1
	{
		git init -q "${repo}" &&
			printf 'ordinary text\n' >"${repo}/clean.md" &&
			git -C "${repo}" add -A &&
			git -C "${repo}" -c user.name=fixture -c user.email=fixture@example.invalid commit -q -m base
	} >/dev/null 2>&1 || {
		echo "    cannot build the fixture repository" >&2
		return 1
	}
	head=$(git -C "${repo}" rev-parse HEAD)
	local absent=1111111111111111111111111111111111111111
	local zero=0000000000000000000000000000000000000000

	# A pushed commit that does not exist in this repository cannot be listed.
	out=$(cd "${repo}" && printf 'refs/heads/main %s refs/heads/main %s\n' "${absent}" "${zero}" |
		RHINO_GATE_SURFACE=pre-push bash scripts/public-safety/check.sh 2>&1)
	rc=$?
	assert_exit 2 "${rc}" "exit code for an unlistable new-branch push" || return 1
	assert_absent "pre-push: clean" "${out}" "summary" || return 1

	# A remote tip that does not exist here leaves the update's range unlistable.
	out=$(cd "${repo}" && printf 'refs/heads/main %s refs/heads/main %s\n' "${head}" "${absent}" |
		RHINO_GATE_SURFACE=pre-push bash scripts/public-safety/check.sh 2>&1)
	rc=$?
	assert_exit 2 "${rc}" "exit code for an unlistable update range" || return 1
	assert_absent "pre-push: clean" "${out}" "summary" || return 1

	# The same push with listable commits is clean, so the refusal is not a blanket one.
	out=$(cd "${repo}" && printf 'refs/heads/main %s refs/heads/main %s\n' "${head}" "${zero}" |
		RHINO_GATE_SURFACE=pre-push bash scripts/public-safety/check.sh 2>&1)
	rc=$?
	assert_exit 0 "${rc}" "exit code for a listable new-branch push" || return 1
}
