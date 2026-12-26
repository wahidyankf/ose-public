#!/usr/bin/env bash
# Builds and inspects one local OrganicLever image on the native AMD64 PR runner.
set -euo pipefail

app=apps/organiclever-www
ignore_file="${PWD}/scripts/organiclever-image.trivyignore.yaml"
scan_filter="${PWD}/scripts/organiclever-image-scan.jq"
image_inputs=(
	.dockerignore package.json pnpm-lock.yaml pnpm-workspace.yaml
	"${app}/Dockerfile" "${app}/package.json" "${app}/next-env.d.ts" "${app}/next.config.ts"
	"${app}/postcss.config.mjs" "${app}/tsconfig.json" "${app}/src"
	libs/ts-web-ui/package.json libs/ts-web-ui/src libs/ts-web-ui-token/package.json libs/ts-web-ui-token/src
	libs/ts-env-loader/package.json libs/ts-env-loader/src scripts/next-with-port.mjs
)
actual_head=$(git rev-parse HEAD)
if [[ ! ${PR_HEAD:?} =~ ^[0-9a-f]{40}$ || ${actual_head} != "${PR_HEAD}" ]]; then
	printf '%s\n' 'Checkout does not match the exact pull request head.' >&2
	exit 1
fi

if [[ ${1:-} == --affected ]]; then
	if [[ ! ${PR_BASE:?} =~ ^[0-9a-f]{40}$ ]]; then
		printf '%s\n' 'The pull request base is not a full commit SHA.' >&2
		exit 1
	fi
	if git diff --quiet "${PR_BASE}...${PR_HEAD}" -- "${image_inputs[@]}" .mise.toml .github/actions/setup-podman \
		.github/workflows/pr-quality-gate.yml scripts/verify-organiclever-image.sh \
		scripts/organiclever-image.trivyignore.yaml scripts/organiclever-image-scan.jq; then
		printf 'affected=false\n' >>"${GITHUB_OUTPUT:?}"
		printf '%s\n' 'The OrganicLever image inputs are unaffected.'
	elif [[ $? == 1 ]]; then
		printf 'affected=true\n' >>"${GITHUB_OUTPUT:?}"
	else
		exit 1
	fi
	exit 0
fi

got_uname=$(uname -m)
if [[ ${1:-} != --verify || ${got_uname} != x86_64 ]]; then
	printf '%s\n' 'Image verification requires the native Linux x64 lane.' >&2
	exit 1
fi
podman info --format json | jq -e '.host.security.rootless == true' >/dev/null
work=$(mktemp -d "${RUNNER_TEMP:?}/organiclever-proof.XXXXXXXX")
context="${work}/context"
tag="localhost/organiclever-proof:${work##*.}"
container=""
built=false
cleanup() {
	if [[ -n ${container} ]]; then podman rm -f "${container}" >/dev/null || true; fi
	if [[ ${built} == true ]]; then podman image rm "${tag}" >/dev/null || true; fi
	rm -rf -- "${work}"
}
trap cleanup EXIT

mkdir "${context}"
git diff --exit-code "${PR_HEAD}" -- "${image_inputs[@]}"
git ls-files -z -- "${image_inputs[@]}" >"${work}/paths"
while IFS= read -r -d '' file; do
	case "/${file}/" in
	*/.env*/* | */.ssh/* | */*.local.yml/* | */*conflicted\ copy*/*)
		printf '%s\n' 'Unexpected repository-only path in the image context.' >&2
		exit 1
		;;
	*) ;;
	esac
	if [[ ! -f ${file} || -L ${file} ]]; then
		printf '%s\n' 'Image context contains a nonregular input.' >&2
		exit 1
	fi
	mkdir -p -- "$(dirname -- "${context}/${file}")"
	cp -p -- "${file}" "${context}/${file}"
done <"${work}/paths"
(
	cd "${context}"
	xargs -0 sha256sum -- <"${work}/paths" >"${work}/source.sha256"
)
got_sha256sum=$(sha256sum "${work}/source.sha256" | cut -d ' ' -f1)
printf 'head=%s contextManifestSHA256=%s\n' "${PR_HEAD}" "${got_sha256sum}"

podman build --layers --format docker --platform linux/amd64 --file "${context}/${app}/Dockerfile" --tag "${tag}" "${context}"
built=true
image_id=$(podman image inspect "${tag}" | jq -er '.[0] | select(.Architecture == "amd64" and .Os == "linux") | .Id')
printf 'imageID=%s\n' "${image_id}"

smoke() {
	local expected_port=$1
	shift
	local started
	started=$(podman run --detach --network none --pull never "$@" "${tag}")
	if [[ ! ${started} =~ ^[a-f0-9]{64}$ ]]; then
		printf '%s\n' 'Podman did not return a valid container ID.' >&2
		return 1
	fi
	container=${started}
	local ready=false health attempt
	for attempt in {1..60}; do
		health=0
		podman healthcheck run "${container}" >/dev/null 2>&1 || health=$?
		if [[ ${health} == 0 ]]; then
			ready=true
			break
		fi
		[[ ${health} == 1 ]] || return "${health}"
		if [[ ${attempt} == 60 ]]; then
			printf 'Image health check did not succeed for port %s after %s attempts.\n' "${expected_port}" "${attempt}" >&2
		fi
		sleep 1
	done
	if [[ ${ready} != true ]]; then return 1; fi
	local uid version
	uid=$(podman exec "${container}" id -u)
	version=$(podman exec "${container}" node --version)
	if [[ ! ${uid} =~ ^[1-9][0-9]*$ || ${version} != v24.24.0 ]]; then
		printf '%s\n' 'Expected a nonroot container with Node.js v24.24.0.' >&2
		return 1
	fi
	podman exec "${container}" sh -euc '
    for tool in npm npx pnpm; do
      if command -v "$tool" > /dev/null; then exit 1; fi
    done
  '
	podman exec "${container}" node --input-type=module --eval '
    import assert from "node:assert/strict";
    const origin = `http://127.0.0.1:${process.argv[1]}`;
    const home = await fetch(origin, { redirect: "error" });
    assert.equal(home.status, 200);
    const asset = /(?:href|src)="(?<path>\/_next\/static\/[^"\s]+)"/u.exec(await home.text())?.groups?.path;
    assert.ok(asset, "expected a Next static asset in the home page");
    const response = await fetch(`${origin}${asset}`, { redirect: "error" });
    assert.equal(response.status, 200);
    assert.ok((await response.arrayBuffer()).byteLength > 0);
  ' -- "${expected_port}"
	podman rm -f "${container}" >/dev/null
	container=""
	printf 'Healthy nonroot runtime and static asset on port %s\n' "${expected_port}"
}

smoke 3200
smoke 3320 --env ORGANICLEVER_WWW_PORT=3320

trivy_version=0.77.0
release_file="trivy_${trivy_version}_Linux-64bit.tar.gz"
download="${work}/${release_file}"
checksum_file="${work}/trivy.sha256"
curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' \
	--output "${download}" "https://github.com/aquasecurity/trivy/releases/download/v${trivy_version}/${release_file}"
printf '%s  %s\n' c9504e6ff8184b91e8e7266c84ad8538f76347f1e5488e07cb083855883cd9a6 "${download}" >"${checksum_file}"
sha256sum --check "${checksum_file}"
tar -xzf "${download}" -C "${work}" trivy

archive="${work}/organiclever-image.tar"
got_podman=$(podman image inspect --format '{{.Id}}' "${tag}")
test "${got_podman}" = "${image_id}"
podman save --format docker-archive --output "${archive}" "${tag}"
mkdir "${work}/scanner-home"
printf '{}\n' >"${work}/scanner.yaml"
run_scanner() (
	cd "${work}"
	env -i HOME="${work}/scanner-home" PATH=/usr/bin:/bin \
		"${work}/trivy" --config "${work}/scanner.yaml" --cache-dir "${work}/trivy-cache" "$@"
)
run_scanner image --input "${archive}" --scanners vuln --pkg-types os,library \
	--db-repository ghcr.io/aquasecurity/trivy-db:2 --ignorefile "${ignore_file}" --show-suppressed \
	--severity UNKNOWN,LOW,MEDIUM,HIGH,CRITICAL --list-all-pkgs --exit-code 1 --exit-on-eol 1 \
	--format json --output "${work}/trivy.json"
jq -e -f "${scan_filter}" "${work}/trivy.json" >/dev/null
expiry=$(jq -er '.NextUpdate' "${work}/trivy-cache/db/metadata.json")
got_date_2=$(date -u -d "${expiry}" +%s)
got_date=$(date -u +%s)
[[ ${got_date_2} -gt ${got_date} ]]
run_scanner --version
sha256sum "${archive}" "${work}/trivy.json"
printf '%s\n' 'Final AMD64 image: Alpine and Node packages were scanned with zero unwaived vulnerabilities.'
