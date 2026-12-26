# shellcheck shell=bash
# An unreadable index makes `git ls-files` fail. A listing that cannot run is a scan error:
# the gate must not print clean over a tree it never listed.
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
	local repo out rc surface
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

	printf 'not an index\n' >"${repo}/.git/index"

	for surface in pre-commit pre-push pull-request; do
		out=$(cd "${repo}" && RHINO_GATE_SURFACE="${surface}" bash scripts/public-safety/check.sh </dev/null 2>&1)
		rc=$?
		assert_exit 2 "${rc}" "exit code for ${surface} over an unreadable index" || return 1
		assert_contains "scan-error" "${out}" "diagnostic for ${surface}" || return 1
		assert_absent "${surface}: clean" "${out}" "summary for ${surface}" || return 1
	done
}
