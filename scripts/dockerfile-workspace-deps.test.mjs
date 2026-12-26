// The image must use the frozen workspace graph and ship Next's traced runtime files.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import nodePath from "node:path";
import test from "node:test";

const REPO = nodePath.resolve(import.meta.dirname, "..");
const APP = "apps/organiclever-www";
const SCOPE = "@open-sharia-enterprise/";
const STANDALONE = `/app/${APP}/.next/standalone`;
const STATIC = `/app/${APP}/.next/static`;

/** @param {string} path
 * @returns {string}
 */
function readRepo(path) {
  return readFileSync(nodePath.resolve(REPO, path), "utf8");
}

/** @param {unknown} value
 * @returns {value is Readonly<Record<string, unknown>>}
 */
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** @param {string} directory
 * @returns {string[]}
 */
function workspaceDependencies(directory) {
  /** @type {unknown} */
  const manifest = JSON.parse(readRepo(`${directory}/package.json`));
  assert.ok(isRecord(manifest));
  return ["dependencies", "devDependencies", "optionalDependencies"].flatMap((section) => {
    const dependencies = manifest[section];
    if (!isRecord(dependencies)) {
      return [];
    }
    return Object.entries(dependencies)
      .filter(
        ([name, specifier]) =>
          name.startsWith(SCOPE) && typeof specifier === "string" && specifier.startsWith("workspace:"),
      )
      .map(([name]) => `libs/${name.slice(SCOPE.length)}`);
  });
}

const dockerfile = readRepo(`${APP}/Dockerfile`);
const recipe = dockerfile.replaceAll("\\\n", " ");
const runtimeLine = /^FROM base AS runtime$/mu;
const mise = readRepo(".mise.toml");
const nodeVersion = /^node\s*=\s*"(?<version>\d+\.\d+\.\d+)"$/mu.exec(mise)?.groups?.version;
const pnpmVersion = /^pnpm\s*=\s*"(?<version>\d+\.\d+\.\d+)"$/mu.exec(mise)?.groups?.version;

test("the build and runtime inherit the same patched official Node image at the mise version", () => {
  const officialImage =
    /^FROM docker\.io\/library\/node:(?<version>\d+\.\d+\.\d+)-alpine3\.24@sha256:[a-f\d]{64} AS base$/mu;
  assert.ok(nodeVersion);
  assert.equal(officialImage.exec(dockerfile)?.groups?.version, nodeVersion);
  assert.match(dockerfile, /^FROM base AS build$/mu);
  assert.match(dockerfile, runtimeLine);
  assert.match(
    recipe,
    /apk add --no-cache --upgrade\s+busybox\s+busybox-binsh\s+ssl_client\s+libcrypto3\s+libssl3\s+zlib\b/u,
  );
  assert.match(recipe, /rm -f \/usr\/local\/bin\/npm \/usr\/local\/bin\/npx/u);
  assert.match(recipe, /rm -rf \/usr\/local\/lib\/node_modules\/npm/u);
});

test("the builder installs the complete workspace closure before copying sources", () => {
  const projects = new Set([APP]);
  for (const project of projects) {
    for (const dependency of workspaceDependencies(project)) {
      projects.add(dependency);
    }
  }
  const install = "RUN pnpm --filter organiclever-www... install --frozen-lockfile --ignore-scripts";
  const [manifests, sources] = recipe.split(install);
  assert.ok(manifests && sources, "the app must use the unchanged frozen pnpm workspace");
  assert.match(manifests, /^COPY package\.json pnpm-lock\.yaml pnpm-workspace\.yaml \.\/$/mu);
  for (const directory of projects) {
    assert.ok(manifests.includes(`COPY ${directory}/package.json ${directory}/package.json`), directory);
    assert.ok(sources.includes(`COPY ${directory}/src/ ${directory}/src/`), directory);
  }
  assert.match(sources, /^RUN pnpm --filter organiclever-www run build$/mu);
  assert.match(sources, /^ENV NEXT_TELEMETRY_DISABLED=1 ORGANICLEVER_WWW_STANDALONE_ROOT=\/app$/mu);
  assert.doesNotMatch(recipe, /\b(?:npm|npx)\s+(?:install|ci|next)\b/u);
  assert.ok(pnpmVersion);
  assert.ok(manifests.includes(`pnpm_version=${pnpmVersion}`));
  assert.match(manifests, /pnpm-linux-\$\{architecture\}-musl\.tar\.gz/u);
  assert.match(manifests, /\bx64\) checksum=[a-f\d]{64} ;;/u);
  assert.match(manifests, /\barm64\) checksum=[a-f\d]{64} ;;/u);
  const verify = 'sha256sum -c "$checksum_file";';
  const [beforeVerify, afterVerify] = manifests.split(verify);
  assert.ok(beforeVerify && afterVerify, "the builder must verify the archive against a checksum file");
  assert.match(beforeVerify, /RUN set -eu;/u);
  assert.match(beforeVerify, /checksum_file="\$\{archive\}\.sha256";/u);
  assert.ok(beforeVerify.includes('wget -q -O "$archive" "$archive_url";'));
  assert.ok(beforeVerify.includes(String.raw`printf '%s  %s\n' "$checksum" "$archive" > "$checksum_file";`));
  assert.match(afterVerify, /tar -xzf "\$archive" -C \/opt\/pnpm;\s+rm "\$archive" "\$checksum_file";/u);
});

test("the non-root runtime copies traced files and keeps the existing port and health contract", () => {
  const runtime = recipe.split(runtimeLine).at(1);
  assert.ok(runtime);
  assert.ok(runtime.includes(`COPY --from=build --chown=app:app ${STANDALONE}/ ./`));
  assert.ok(runtime.includes(`COPY --from=build --chown=app:app ${STATIC}/ ${APP}/.next/static/`));
  assert.doesNotMatch(runtime, /\/app\/node_modules|\/opt\/pnpm/u);
  assert.match(runtime, /^USER app$/mu);
  assert.match(runtime, /http:\/\/127\.0\.0\.1:\$\{ORGANICLEVER_WWW_PORT\}\//u);
  assert.match(runtime, /^ENV ORGANICLEVER_WWW_PORT=3200 HOSTNAME="0\.0\.0\.0"/mu);
  assert.ok(runtime.includes(`"--env", "ORGANICLEVER_WWW_PORT", "--default", "3200", "--server", "${APP}/server.js"`));
});

test("the OrganicLever AMD64 image is built, smoked, and scanned in the read-only PR gate", () => {
  const workflow = readRepo(".github/workflows/pr-quality-gate.yml");
  const lane = workflow.split("\n  organiclever-image-amd64:\n").at(1)?.split("\n  quality-gate:\n").at(0);
  assert.ok(lane, "the aggregate needs an isolated OrganicLever job");
  assert.ok(workflow.includes("\npermissions:\n  contents: read\n"));
  assert.ok(workflow.includes("\n        organiclever-image-amd64,\n"));
  assert.match(workflow, /require_success organiclever-image-amd64 "\$NEEDS_ORGANICLEVER_IMAGE_AMD64"/u);
  assert.match(lane, /runs-on: ubuntu-latest/u);
  assert.match(lane, /persist-credentials: false/u);
  assert.match(lane, /ref: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/u);
  assert.match(lane, /run: \.\/scripts\/verify-organiclever-image\.sh --affected/u);
  assert.match(lane, /\.\/\.github\/actions\/setup-podman/u);
  assert.match(
    lane,
    /\.\/hippo run --class ephemeral --resource-tier heavy --disk-path \. --\s+\.\/scripts\/verify-organiclever-image\.sh --verify/u,
  );
  assert.equal(lane.match(/\.\/hippo run/gu)?.length, 1);
  assert.doesNotMatch(lane, /\b(?:environment|secrets|deploy):/u);

  const verify = readRepo("scripts/verify-organiclever-image.sh");
  assert.match(verify, /podman build --layers --format docker --platform linux\/amd64/u);
  assert.match(verify, /podman run --detach --network none/u);
  assert.ok(verify.includes(`! \${started} =~ ^[a-f0-9]{64}$`));
  assert.ok(verify.includes(`! \${uid} =~ ^[1-9][0-9]*$`));
  assert.match(verify, /podman save --format docker-archive --output "\$\{archive\}" "\$\{tag\}"/u);
  assert.match(verify, /sha256sum --check "\$\{checksum_file\}"\ntar -xzf/u);
  assert.match(verify, /image --input "\$\{archive\}" --scanners vuln --pkg-types os,library/u);
  assert.match(verify, /env -i HOME="\$\{work\}\/scanner-home"/u);
  assert.match(verify, /--config "\$\{work\}\/scanner\.yaml"/u);
  assert.match(verify, /--ignorefile "\$\{ignore_file\}" --show-suppressed/u);
  assert.match(verify, /--severity UNKNOWN,LOW,MEDIUM,HIGH,CRITICAL/u);
  assert.match(verify, /jq -e -f "\$\{scan_filter\}" "\$\{work\}\/trivy\.json"/u);
  assert.match(
    readRepo("scripts/organiclever-image-scan.jq"),
    /\(\.ExperimentalModifiedFindings \/\/ \[\]\) \| all\(\.Status == "ignored"\)/u,
  );
  assert.match(verify, /--exit-code 1/u);
  assert.match(readRepo("scripts/organiclever-image-scan.jq"), /\.Class == "os-pkgs" and \.Type == "alpine"/u);
  assert.match(readRepo("scripts/organiclever-image-scan.jq"), /\.Class == "lang-pkgs" and \.Type == "node-pkg"/u);
});
