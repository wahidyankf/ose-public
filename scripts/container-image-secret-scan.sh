#!/usr/bin/env bash
# Scans each built container image for secrets with a pinned Trivy, before any image is saved or pushed. It prints each
# image's history, and it never prints a matched value: a finding is reported by image, file, rule and line only.
#
# Usage: scripts/container-image-secret-scan.sh <trivy-binary> <image-reference>...
#
#   exit 0  no finding in any image
#   exit 1  at least one finding; every image is still scanned
#   exit 2  usage
#   exit 4  Trivy wrote no usable report: empty, not JSON, or not a completed container-image scan
#   other   the scanner or podman failed; that status stops the scan, and it is not a pass
set -euo pipefail

if (($# < 2)); then
	printf '%s\n' 'usage: container-image-secret-scan.sh <trivy-binary> <image-reference>...' >&2
	exit 2
fi
trivy_bin=$1
shift

work=$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/image-secret-scan.XXXXXXXX")
trap 'rm -rf -- "${work}"' EXIT
mkdir "${work}/home"

findings=0
index=0
for image in "$@"; do
	index=$((index + 1))
	archive="${work}/image-${index}.tar"
	report="${work}/image-${index}.json"
	printf '== history of %s\n' "${image}"
	podman history --no-trunc "${image}"
	podman save --format docker-archive --output "${archive}" "${image}"
	env -i HOME="${work}/home" PATH=/usr/bin:/bin "${trivy_bin}" image \
		--input "${archive}" --scanners secret --format json --output "${report}"
	# Trivy exits 0 with an empty or "{}" report when nothing ran, so a report is counted only after it shows a completed
	# container-image scan. Trivy 0.77.0 sets SchemaVersion, CreatedAt and ArtifactType on every report, and it omits Results
	# when nothing was found (pkg/types/report.go), so Results may be absent, null or an array.
	if ! jq -e '.SchemaVersion == 2 and .ArtifactType == "container_image" and (.CreatedAt | type == "string") and ((.Results == null) or (.Results | type == "array"))' "${report}" >/dev/null 2>&1; then
		printf 'secret scan: no usable Trivy report for %s; the scan is not a pass\n' "${image}" >&2
		exit 4
	fi
	count=$(jq '[.Results[]? | (.Secrets // [])[]] | length' "${report}")
	if ((count > 0)); then
		jq -r --arg image "${image}" \
			'.Results[]? as $result | ($result.Secrets // [])[] | "finding image=\($image) file=\($result.Target) rule=\(.RuleID) severity=\(.Severity) line=\(.StartLine)"' \
			"${report}"
		findings=$((findings + count))
	fi
	rm -f -- "${archive}" "${report}"
done

if ((findings > 0)); then
	printf 'secret scan: %s finding(s); the images are not published\n' "${findings}" >&2
	exit 1
fi
printf '%s\n' 'secret scan: no finding in any image'
