#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
cd "${repo_root}"

case "$(uname -m)" in
x86_64)
	platform=x64
	expected=78c52668fc94bc7e4b82a902f9a192f80296edd7a04990c4ff4da47d174ccdef
	;;
aarch64 | arm64)
	platform=arm64
	expected=1ce80ad2b79f13e322c33ae25ecb221b1951fc25c85d5c52a19d05d5d6772395
	;;
*)
	printf '%s\n' 'Unsupported Vercel build architecture' >&2
	exit 1
	;;
esac

scratch="$(mktemp -d "${TMPDIR:-/tmp}/ose-vercel-mise.XXXXXXXX")"
trap 'rm -rf -- "$scratch"' EXIT
curl --fail --location --silent --show-error \
	"https://github.com/jdx/mise/releases/download/v2026.12.6/mise-v2026.12.6-linux-${platform}" \
	--output "${scratch}/mise"
printf '%s  %s\n' "${expected}" "${scratch}/mise" | sha256sum --check --status
chmod 755 "${scratch}/mise"
"${scratch}/mise" trust .mise.toml
"${scratch}/mise" install node pnpm
got_scratch_mise_2=$("${scratch}/mise" exec -- node --version)
test "${got_scratch_mise_2}" = v24.24.0
got_scratch_mise=$("${scratch}/mise" exec -- pnpm --version)
test "${got_scratch_mise}" = 12.29.0

case "${1:-}" in
install) "${scratch}/mise" exec -- pnpm install --frozen-lockfile --ignore-scripts ;;
organic) "${scratch}/mise" exec -- pnpm --dir apps/organiclever-www exec next build ;;
storybook) "${scratch}/mise" exec -- pnpm exec nx run ts-web-ui:storybook:build ;;
*)
	printf '%s\n' 'Expected install, organic, or storybook' >&2
	exit 1
	;;
esac
