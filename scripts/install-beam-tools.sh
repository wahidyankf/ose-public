#!/usr/bin/env bash
# Build the checksum-pinned Hex archive and Rebar escript from their official sources.
set -euo pipefail
RUNNER_TEMP=${RUNNER_TEMP:?the GitHub Actions runner temporary directory is required}

source_dir="$(mktemp -d "${RUNNER_TEMP}/beam-source.XXXXXX")"
tool_dir="${BEAM_TOOLS_DIR:-$(mktemp -d "${RUNNER_TEMP}/beam-tools.XXXXXX")}"
mkdir -p "${tool_dir}"
complete=false
cleanup() {
	rm -rf "${source_dir}"
	if [[ "${complete}" != true ]]; then
		rm -rf "${tool_dir}"
	fi
}
trap cleanup EXIT

# Verify the exact runtime and identify the crypto library before fetching any dependencies.
elixir -e '"1.20.5" = System.version(); "29.2" = File.read!(Path.join([List.to_string(:code.root_dir()), "releases", "29", "OTP_VERSION"])) |> String.trim(); IO.inspect(:crypto.info_lib())'
got_uname=$(uname -s)
if [[ "${got_uname}" == Linux ]]; then
	crypto_nif="$(elixir -e 'IO.write(Path.join(List.to_string(:code.priv_dir(:crypto)), "lib/crypto.so"))')"
	crypto_library="$(ldd "${crypto_nif}" | awk '$1 == "libcrypto.so.3" && $2 == "=>" { print $3 }')"
	test -n "${crypto_library}"
	got_readlink=$(readlink -f "${crypto_library}")
	package="$(dpkg-query -S "${got_readlink}")"
	printf '%s\n' "${package}"
	[[ "${package}" == libssl3t64:* ]]
	installed="$(dpkg-query -W -f='${Version}' libssl3t64)"
	candidate="$(apt-cache policy libssl3t64 | awk '$1 == "Candidate:" {print $2}')"
	printf 'Ubuntu libssl3t64 installed=%s candidate=%s\n' "${installed}" "${candidate}"
	test -n "${candidate}"
	test "${installed}" = "${candidate}"
fi

# A restored tool directory that finished an earlier run already holds the verified Hex and Rebar.
if [[ -f "${tool_dir}/.complete" ]]; then
	complete=true
	printf 'MIX_ARCHIVES=%s\nMIX_REBAR3=%s\n' "${tool_dir}/archives" "${tool_dir}/rebar3" >>"${GITHUB_ENV}"
	exit 0
fi

fetch_verified() {
	local url="$1" expected="$2" filename="$3"
	curl --fail --location --silent --show-error "${url}" --output "${source_dir}/${filename}"
	local actual
	actual="$(sha256sum "${source_dir}/${filename}" | awk '{print $1}')"
	if [[ "${actual}" != "${expected}" ]]; then
		printf 'SHA-256 verification failed for %s\n' "${filename}" >&2
		return 1
	fi
}

fetch_verified \
	'https://codeload.github.com/hexpm/hex/tar.gz/a0e90d9519aebef0bc49b679a8caa9869e76b1e3' \
	'f8325b410131753aba91b28b341cac0b375a3f8f48db6560f58804135f8fa963' hex.tar.gz
fetch_verified \
	'https://codeload.github.com/erlang/rebar3/tar.gz/bb0f19329970e3d37cdd3b7e799a45a7c36973be' \
	'f4e7c0e7f2400d140da69bf72720cb931b1943765faced8aa9809db6e0cdf92b' rebar.tar.gz
fetch_verified \
	'https://repo.hex.pm/tarballs/ssl_verify_fun-1.1.8.tar' \
	'004014f4927a8e463fece26b2b942df6578385b3e2f77c28b8dcf0bd7e9f36c7' ssl_verify_fun.tar

# The exact public Hex source contains three PEM fixtures used only by its tests.
# Confirm their archive names and omit just those members from the production archive build.
hex_root='hex-a0e90d9519aebef0bc49b679a8caa9869e76b1e3'
hex_fixtures=(
	"${hex_root}/test/fixtures/certs/ca.cert.pem"
	"${hex_root}/test/fixtures/test_priv.pem"
	"${hex_root}/test/fixtures/test_pub.pem"
)
tar -tzf "${source_dir}/hex.tar.gz" >"${source_dir}/hex-members.txt"
for fixture in "${hex_fixtures[@]}"; do
	grep -Fxq "${fixture}" "${source_dir}/hex-members.txt"
done
tar --exclude="${hex_fixtures[0]}" --exclude="${hex_fixtures[1]}" --exclude="${hex_fixtures[2]}" \
	-xzf "${source_dir}/hex.tar.gz" -C "${source_dir}"
for fixture in "${hex_fixtures[@]}"; do
	test ! -e "${source_dir}/${fixture}"
	test ! -L "${source_dir}/${fixture}"
done
tar -xzf "${source_dir}/rebar.tar.gz" -C "${source_dir}"
rebar_source="${source_dir}/rebar3-bb0f19329970e3d37cdd3b7e799a45a7c36973be"
# Rebar3 3.28.1 vendors ssl_verify_fun 1.1.6, affected by CVE-2026-117666. Replace only that dependency.
mv "${rebar_source}/vendor/ssl_verify_fun" "${source_dir}/old_ssl_verify_fun"
mkdir "${source_dir}/ssl_verify_fun" "${rebar_source}/vendor/ssl_verify_fun"
tar -xf "${source_dir}/ssl_verify_fun.tar" -C "${source_dir}/ssl_verify_fun"
tar -xzf "${source_dir}/ssl_verify_fun/contents.tar.gz" -C "${rebar_source}/vendor/ssl_verify_fun"
cp "${source_dir}/ssl_verify_fun/metadata.config" "${rebar_source}/vendor/ssl_verify_fun/hex_metadata.config"
(
	cd "${rebar_source}"
	./bootstrap --offline
)
install -m 0755 "${rebar_source}/_build/prod/bin/rebar3" "${tool_dir}/rebar3"
"${tool_dir}/rebar3" version

export MIX_ARCHIVES="${tool_dir}/archives"
mkdir -p "${MIX_ARCHIVES}"
(
	cd "${source_dir}/hex-a0e90d9519aebef0bc49b679a8caa9869e76b1e3"
	MIX_ENV=prod mix archive.build -o "${source_dir}/hex-2.8.0.ez"
)
mix archive.install "${source_dir}/hex-2.8.0.ez" --force
GITHUB_ENV=${GITHUB_ENV:?the GitHub Actions environment file path is required}
printf 'MIX_ARCHIVES=%s\nMIX_REBAR3=%s\n' "${MIX_ARCHIVES}" "${tool_dir}/rebar3" >>"${GITHUB_ENV}"
touch "${tool_dir}/.complete"
complete=true
