#!/usr/bin/env bash
# Cutover gate for ose-www. Builds the production release, boots it on a gate
# port with the fixture content and a throwaway secret, checks that the GraphQL
# route is absent from the release, then runs the backend e2e suite against the
# running release through WEB_BASE_URL (GraphQL-only scenarios are excluded by
# the OSE_WEB_RELEASE_GATE tag filter). The release is stopped on exit.
#
# Run from the repository root:  bash apps/ose-www/scripts/release-gate.sh
set -euo pipefail

app_dir="$(cd "$(dirname "$0")/.." && pwd)"
repo_dir="$(cd "${app_dir}/../.." && pwd)"
port="${OSE_WEB_GATE_PORT:-3230}"
release="${app_dir}/_build/prod/rel/ose_web"

cd "${app_dir}"
MIX_ENV=prod mix release --overwrite

# A throwaway secret for this gate run only; never a real value.
SECRET_KEY_BASE="$(head -c 96 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 64)"
export SECRET_KEY_BASE
export OSE_WEB_PORT="${port}"
export OSE_WEB_CONTENT_DIR="${app_dir}/tests/e2e-fixtures/content"
unset OSE_WEB_SITE_URL || true

"${release}/bin/ose_web" daemon
trap '"$release/bin/ose_web" stop || true' EXIT

ready=""
for _ in $(seq 1 60); do
	if curl -fsS "http://localhost:${port}/readyz" >/dev/null 2>&1; then
		ready=yes
		break
	fi
	sleep 1
done
test -n "${ready}" || {
	echo "release did not become ready on port ${port}" >&2
	exit 1
}

graphql_status="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' \
	-d '{"query":"{ updates { slug } }"}' "http://localhost:${port}/api/graphql")"
test "${graphql_status}" = "404" || {
	echo "GraphQL answered ${graphql_status} in the release; expected 404" >&2
	exit 1
}

cd "${repo_dir}"
OSE_WEB_RELEASE_GATE=1 WEB_BASE_URL="http://localhost:${port}" pnpm exec nx run ose-www-be-e2e:test:e2e
