#!/usr/bin/env bash
# Release build for ayokoding-www. It copies the shared datasets into the directory embed.go reads, then bundles each
# browser entry under assets/js into the directory server.go embeds. This is the one copy of the recipe: the Nx target
# build:assets runs it, and the production deploy controller runs it instead of keeping its own copy, so a layout
# change edits this file and nothing else.
#
# Contract: it may be started from any directory, because it changes to the app directory itself. ESBUILD_BIN names
# the esbuild binary; the default is ../../node_modules/.bin/esbuild, relative to the app directory, and a bare command
# name found on PATH also works. It takes no arguments. Exit 0 means every output was written. Any failure stops the
# script with a non-zero status before the next step runs. Stderr carries esbuild's messages and one summary line.
set -euo pipefail

# The datasets that embed.go reads by name. The list stays explicit so a new dataset is a deliberate edit here.
readonly DATA_SOURCE="../../libs/ayokoding-data/data"
readonly DATA_TARGET="internal/adapters/out/shareddata/data"
readonly DIST_DIR="internal/adapters/in/web/assets/dist"
readonly DATASETS=(ai-benchmark.json cost-of-living.json fx.json)

# Each bundle is "<entry under assets/js> <output name in the dist directory>", both without extensions.
readonly BUNDLES=(
	"progress progress"
	"copy copy"
	"last-updated last-updated"
	"mobile-nav-width mobile-nav-width"
	"search-dialog search-dialog"
	"swap-focus swap-focus"
	"shell shell"
	"calculator-request-entry calculator-request"
)

fail() {
	printf 'build-assets: %s\n' "$*" >&2
	exit 1
}

main() {
	if [[ "$#" -ne 0 ]]; then
		fail "takes no arguments"
	fi

	local app_dir esbuild_bin dataset pair entry name
	app_dir=$(CDPATH='' cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
	cd -- "${app_dir}"

	esbuild_bin=${ESBUILD_BIN:-../../node_modules/.bin/esbuild}
	if ! command -v "${esbuild_bin}" >/dev/null 2>&1; then
		fail "esbuild not found or not executable: ${esbuild_bin}"
	fi

	mkdir -p -- "${DATA_TARGET}"
	for dataset in "${DATASETS[@]}"; do
		cp -- "${DATA_SOURCE}/${dataset}" "${DATA_TARGET}/"
	done

	for pair in "${BUNDLES[@]}"; do
		entry=${pair%% *}
		name=${pair#* }
		"${esbuild_bin}" "assets/js/${entry}.ts" --bundle --minify --format=iife --outfile="${DIST_DIR}/${name}.js"
	done

	printf 'build-assets: copied %d datasets and bundled %d scripts into %s\n' \
		"${#DATASETS[@]}" "${#BUNDLES[@]}" "${DIST_DIR}" >&2
}

main "$@"
