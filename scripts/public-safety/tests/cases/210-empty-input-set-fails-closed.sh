# shellcheck shell=bash
# A surface that must have inputs never reports clean over an empty input set. A surface whose
# inputs are legitimately empty still passes, and the cases below say which is which.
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
	git init -q "${repo}" >/dev/null 2>&1 || return 1
	git -C "${repo}" -c user.name=fixture -c user.email=fixture@example.invalid commit -q --allow-empty -m "no files" >/dev/null 2>&1 || return 1

	# The tracked tree lists no file: nothing was screened, so the gate must refuse.
	out=$(cd "${repo}" && RHINO_GATE_SURFACE=pull-request bash scripts/public-safety/check.sh 2>&1)
	rc=$?
	assert_exit 2 "${rc}" "pull-request exit code for an empty tracked tree" || return 1
	out=$(cd "${repo}" && RHINO_GATE_SURFACE=pre-push bash scripts/public-safety/check.sh </dev/null 2>&1)
	rc=$?
	assert_exit 2 "${rc}" "pre-push exit code for an empty tracked tree" || return 1

	# An empty commit over a tracked tree is legitimate: nothing is staged, and the tree is screened.
	printf 'ordinary text\n' >"${repo}/clean.md"
	git -C "${repo}" add -A >/dev/null 2>&1 &&
		git -C "${repo}" -c user.name=fixture -c user.email=fixture@example.invalid commit -q -m "add file" >/dev/null 2>&1 || return 1
	git -C "${repo}" -c user.name=fixture -c user.email=fixture@example.invalid commit -q --allow-empty -m "empty" >/dev/null 2>&1 || return 1
	out=$(cd "${repo}" && RHINO_GATE_SURFACE=pre-commit bash scripts/public-safety/check.sh 2>&1)
	rc=$?
	assert_exit 0 "${rc}" "pre-commit exit code for an empty commit over a tracked tree" || return 1

	# A declared range with no commits has no outbound history: legitimately empty, clean.
	head=$(git -C "${repo}" rev-parse HEAD)
	out=$(cd "${repo}" && RHINO_GATE_SURFACE=pre-push PUBLIC_SAFETY_BASE="${head}" PUBLIC_SAFETY_HEAD="${head}" bash scripts/public-safety/check.sh </dev/null 2>&1)
	rc=$?
	assert_exit 0 "${rc}" "pre-push exit code for an empty declared range" || return 1

	# Nothing tracked and nothing staged: pre-commit has nothing to screen, so it refuses.
	local bare="${CASE_TMP}/bare"
	make_fixture "${bare}" || return 1
	git init -q "${bare}" >/dev/null 2>&1 || return 1
	out=$(cd "${bare}" && RHINO_GATE_SURFACE=pre-commit bash scripts/public-safety/check.sh 2>&1)
	rc=$?
	assert_exit 2 "${rc}" "pre-commit exit code with nothing tracked or staged" || return 1
	assert_contains "scan-error" "${out}" "diagnostic" || return 1

	# Nothing tracked yet, one file staged: the staged file is screened and passes.
	printf 'ordinary text\n' >"${bare}/first.md"
	git -C "${bare}" add -A >/dev/null 2>&1 || return 1
	out=$(cd "${bare}" && RHINO_GATE_SURFACE=pre-commit bash scripts/public-safety/check.sh 2>&1)
	rc=$?
	assert_exit 0 "${rc}" "pre-commit exit code for a first staged file" || return 1
}
