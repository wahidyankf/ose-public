// Pinned contract for the one reviewed image-publishing workflow. This file is the only publish route that
// scripts/setup-podman-contract.test.mjs admits. Each value here is exact, so a change fails here first, and the review
// of that change happens on the pull request. Every other workflow stays refused by the guard test.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import nodePath from "node:path";
import test from "node:test";

const REPO = nodePath.resolve(import.meta.dirname, "..");
const WORKFLOW = ".github/workflows/container-images.yml";
const COSIGN_VERSION = "3.1.6";
const COSIGN_SHA256 = "318a99ade4156a0c4113aa983b46c0a0830fa7896a096c63121ee47b610a94c6";
const IDENTITY = "https://github.com/wahidyankf/ose-public/.github/workflows/container-images.yml@refs/heads/main";
const ISSUER = "https://token.actions.githubusercontent.com";
const SHA = `\${{ github.sha }}`;
const CHECKOUT = "uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6";
const APPS = [
  { name: "ose-www", dockerfile: "apps/ose-www/Dockerfile", digest: "OSE_WWW_DIGEST" },
  { name: "ayokoding-www", dockerfile: "apps/ayokoding-www/Dockerfile", digest: "AYOKODING_WWW_DIGEST" },
  { name: "ose-probe", dockerfile: "apps/ose-probe/Dockerfile", digest: "OSE_PROBE_DIGEST" },
];
const JOB_NAMES = ["e2e", "publish", "verify"];
// Every action this file may use, with its reviewed commit SHA and tag comment.
/** @type {Record<string, string[]>} */
const ACTIONS = {
  "actions/checkout": ["d23441a48e516b6c34aea4fa41551a30e30af803", "# v6"],
  "actions/upload-artifact": ["cf430e030ddbb5b0abf93d22962f4752f3646cd9", "# v7.0.2"],
  "actions/download-artifact": ["9000827ccba6bdab643e8b6fd33ac0654aef8333", "# v8.0.2"],
};
const LOCAL_ACTIONS = new Set([
  "./.github/actions/setup-podman",
  "./.github/actions/setup-node",
  "./.github/actions/setup-go",
  "./.github/actions/setup-elixir",
  "./.github/actions/setup-playwright",
]);
const ON = "on:\n  push:\n    branches:\n      - main";
const CONCURRENCY = "concurrency:\n  group: container-images\n  cancel-in-progress: false";
const PERMISSIONS = "permissions:\n  contents: read";
/** @type {Record<string, string>} */
const JOB_PERMISSIONS = {
  e2e: "    permissions:\n      contents: read",
  publish: "    permissions:\n      contents: read\n      packages: write\n      id-token: write",
  verify: "    permissions:\n      contents: read",
};
/** @type {Record<string, string[]>} */
const NEEDS = { e2e: [], publish: ["    needs: e2e"], verify: ["    needs: publish"] };
// The exact step inventory of each job, in order. A step label is its name, or its uses line for an unnamed step.
/** @type {Record<string, string[]>} */
const STEP_INVENTORY = {
  e2e: [
    CHECKOUT,
    "uses: ./.github/actions/setup-podman",
    "uses: ./.github/actions/setup-node",
    "uses: ./.github/actions/setup-go",
    "uses: ./.github/actions/setup-elixir",
    "uses: ./.github/actions/setup-playwright",
    "Build the OSE Platform image",
    "Build the OSE Platform image with the fixture content",
    "Build the AyoKoding image",
    "Build the probe image",
    "Install the pinned Trivy and check its SHA-256",
    "Scan the built images for secrets",
    "Check the probe image offers the tools its probe runs",
    "Start the containers on loopback",
    "Check the published OSE Platform image with the content-independent suite",
    "Run the OSE Platform suite in release-gate mode",
    "Run the OSE Platform frontend suite in release-gate mode",
    "Run the AyoKoding backend suite against its container",
    "Run the AyoKoding frontend suite against its container",
    "Stop and remove the containers",
    "Save the tested images",
    "Upload the tested images",
  ],
  publish: [
    CHECKOUT,
    "uses: ./.github/actions/setup-podman",
    "Download the tested images",
    "Load the tested images",
    "Install the pinned cosign and check its SHA-256",
    "Log in to GHCR with the run token",
    "Push each tested image under its commit SHA",
    "Sign each pushed digest keylessly",
    "Remove the registry credentials",
  ],
  verify: [
    CHECKOUT,
    "uses: ./.github/actions/setup-podman",
    "Install the pinned cosign and check its SHA-256",
    "Log in to GHCR with the classic read token",
    "Inspect the commit-tagged manifests",
    "Bind each commit tag to its signed digest",
    "Verify each signature against this workflow identity",
    "Remove the registry credentials",
  ],
};
const ARTIFACT_STEPS = 2;
const LOGIN_JOBS = 2;
const COSIGN_INSTALLS = 2;
// The one Trivy install checks its checksum too; the OrganicLever scan pins the same Trivy.
const TRIVY_CHECKS = 1;
// The two OSE Platform builds, the published image and the fixture image, each pass the built commit.
const REVISION_BUILD_ARGS = 2;
const CHECKOUT_JOBS = 3;
const LOGIN =
  'printf \'%s\' "$REGISTRY_TOKEN" | podman login ghcr.io --username "$REGISTRY_ACTOR" --password-stdin --authfile "$auth_file"';
const CLEANUP = `      - name: Remove the registry credentials
        if: always()
        run: rm -rf "\${RUNNER_TEMP}/ghcr-docker"`;
// The exact text of each suite step. A suite may not be made non-blocking, and its argv may not change silently.
const OSE_SUITE = `      - name: Run the OSE Platform suite in release-gate mode
        run: >-
          ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- env OSE_WEB_RELEASE_GATE=1 WEB_BASE_URL=http://127.0.0.1:3311 pnpm exec nx run ose-www-be-e2e:test:e2e`;
const AYO_BACKEND_SUITE = `      - name: Run the AyoKoding backend suite against its container
        run: >-
          ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- env BASE_URL=http://127.0.0.1:3302 pnpm exec nx run ayokoding-www-be-e2e:test:e2e`;
const AYO_FRONTEND_SUITE = `      - name: Run the AyoKoding frontend suite against its container
        run: >-
          ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- env BASE_URL=http://127.0.0.1:3302 pnpm exec nx run ayokoding-www-fe-e2e:test:e2e`;
// The tag-to-digest binding of the verify job: each commit tag must resolve to the digest that was signed.
const BIND_STEP = `      - name: Bind each commit tag to its signed digest
        env:
          OSE_WWW_DIGEST: \${{ needs.publish.outputs.ose-www-digest }}
          AYOKODING_WWW_DIGEST: \${{ needs.publish.outputs.ayokoding-www-digest }}
          OSE_PROBE_DIGEST: \${{ needs.publish.outputs.ose-probe-digest }}
        run: |
          set -euo pipefail
          auth_file="$RUNNER_TEMP/ghcr-docker/config.json"
          bind_tag() {
            local tag_ref="$1" signed_ref="$2"
            podman pull --authfile "$auth_file" "$tag_ref" > /dev/null
            if ! podman image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "$tag_ref" | grep -Fxq "$signed_ref"; then
              echo "::error::$tag_ref does not resolve to the signed digest $signed_ref" >&2
              exit 1
            fi
          }
          bind_tag "ghcr.io/wahidyankf/ose-www:\${{ github.sha }}" "ghcr.io/wahidyankf/ose-www@$OSE_WWW_DIGEST"
          bind_tag "ghcr.io/wahidyankf/ayokoding-www:\${{ github.sha }}" "ghcr.io/wahidyankf/ayokoding-www@$AYOKODING_WWW_DIGEST"
          bind_tag "ghcr.io/wahidyankf/ose-probe:\${{ github.sha }}" "ghcr.io/wahidyankf/ose-probe@$OSE_PROBE_DIGEST"`;
// The exact signing and verifying lines. Both use the digest, never a tag.
const SIGN_OSE = `          "$RUNNER_TEMP/cosign" sign --yes "ghcr.io/wahidyankf/ose-www@$OSE_WWW_DIGEST"`;
const SIGN_AYO = `          "$RUNNER_TEMP/cosign" sign --yes "ghcr.io/wahidyankf/ayokoding-www@$AYOKODING_WWW_DIGEST"`;
const SIGN_PROBE = `          "$RUNNER_TEMP/cosign" sign --yes "ghcr.io/wahidyankf/ose-probe@$OSE_PROBE_DIGEST"`;
const VERIFY_LOOP = `          for ref in "ghcr.io/wahidyankf/ose-www@$OSE_WWW_DIGEST" "ghcr.io/wahidyankf/ayokoding-www@$AYOKODING_WWW_DIGEST" "ghcr.io/wahidyankf/ose-probe@$OSE_PROBE_DIGEST"; do`;
const VERIFY_CMD = `            "$RUNNER_TEMP/cosign" verify --certificate-identity "${IDENTITY}" --certificate-oidc-issuer "${ISSUER}" "$ref"`;
// Patterns that would let a step pass while its check fails. None may appear anywhere in the workflow.
const NON_BLOCKING = [/continue-on-error/u, /\|\|\s*true\b/u, /\|\|\s*:\s*$/mu, /\|\|\s*exit 0\b/u, /\bset \+e\b/u];

/**
 * @returns {string} The reviewed workflow text.
 */
function source() {
  return readFileSync(nodePath.join(REPO, WORKFLOW), "utf8");
}

/**
 * @param {string} text - The text to search.
 * @param {string} needle - Literal text to count.
 * @returns {number} How many times the needle occurs.
 */
function occurrences(text, needle) {
  return text.split(needle).length - 1;
}

/**
 * @param {string} job - A job key under jobs:.
 * @returns {string} The job's lines, from its header to the next job header.
 */
function jobText(job) {
  const lines = source().split("\n");
  const start = lines.indexOf(`  ${job}:`);
  assert.notEqual(start, -1, `no job ${job}`);
  const block = [];
  for (const line of lines.slice(start + 1)) {
    if (/^ {2}\S/u.test(line) || (line !== "" && !/^\s/u.test(line))) {
      break;
    }
    block.push(line);
  }
  return block.join("\n");
}

/**
 * @returns {string[]} The job keys under jobs:, in file order.
 */
function jobNames() {
  const text = source();
  const jobs = text.slice(text.indexOf("\njobs:\n") + 1);
  return jobs
    .split("\n")
    .filter((line) => /^ {2}[a-z0-9-]+:$/u.test(line))
    .map((line) => line.trim().replace(/:$/u, ""));
}

/**
 * @param {string} job - A job key under jobs:.
 * @returns {string[]} The job's steps; each starts at a line of six spaces and a dash.
 */
function stepsOf(job) {
  const lines = jobText(job).split("\n");
  const starts = lines.flatMap((line, index) => (/^ {6}- /u.test(line) ? [index] : []));
  return starts.map((start, index) =>
    lines
      .slice(start, starts[index + 1] ?? lines.length)
      .join("\n")
      .trimEnd(),
  );
}

/**
 * @param {string} step - One step's text.
 * @returns {string} The step's name, or its uses line when it has no name.
 */
function stepLabel(step) {
  const first = step.split("\n")[0] ?? "";
  const named = /^ {6}- name: (?<label>.+)$/u.exec(first);
  if (named?.groups) {
    return named.groups.label ?? "";
  }
  const used = /^ {6}- (?<label>uses: .+)$/u.exec(first);
  return used?.groups?.label ?? "";
}

/**
 * @param {string} job - A job key under jobs:.
 * @returns {string | null} The job's permissions block, or null when it has none.
 */
function permissionsOf(job) {
  const lines = jobText(job).split("\n");
  const start = lines.indexOf("    permissions:");
  if (start === -1) {
    return null;
  }
  const block = [lines[start] ?? ""];
  for (const line of lines.slice(start + 1)) {
    if (!/^ {6}\S/u.test(line)) {
      break;
    }
    block.push(line);
  }
  return block.join("\n");
}

/**
 * @param {string} job - A job key under jobs:.
 * @param {string} label - A step label.
 * @returns {string} The step's full text, or the empty string when the job has no such step.
 */
function stepNamed(job, label) {
  return stepsOf(job).find((step) => stepLabel(step) === label) ?? "";
}

test("the reviewed workflow exists at its one path", () => {
  assert.equal(existsSync(nodePath.join(REPO, WORKFLOW)), true, WORKFLOW);
});

test("the workflow runs on a push to main and on no other trigger", () => {
  const text = source();
  assert.ok(text.includes(`\n${ON}\n`), "the on block must be exactly a push to main");
  for (const trigger of [
    "pull_request",
    "pull_request_target",
    "workflow_dispatch",
    "workflow_run",
    "workflow_call",
    "schedule",
    "repository_dispatch",
  ]) {
    assert.doesNotMatch(text, new RegExp(`^  ${trigger}:`, "mu"), trigger);
  }
});

test("the concurrency group and the top-level permissions are pinned", () => {
  const text = source();
  assert.ok(text.includes(`\n${CONCURRENCY}\n`), "concurrency is pinned");
  assert.ok(text.includes(`\n${PERMISSIONS}\n`), "top-level permissions are read-only");
});

test("the jobs are exactly e2e, publish and verify, in that order", () => {
  assert.deepEqual(jobNames(), JOB_NAMES);
});

for (const job of JOB_NAMES) {
  test(`${job} holds exactly its pinned permissions`, () => {
    assert.equal(permissionsOf(job), JOB_PERMISSIONS[job]);
  });

  test(`${job} waits on exactly its pinned needs`, () => {
    assert.deepEqual(
      jobText(job)
        .split("\n")
        .filter((line) => line.startsWith("    needs:")),
      NEEDS[job],
    );
  });

  test(`${job} runs exactly its pinned step inventory, in order`, () => {
    assert.deepEqual(
      stepsOf(job).map((step) => stepLabel(step)),
      STEP_INVENTORY[job],
    );
  });
}

test("every checkout keeps its credentials out of the workspace, and there are exactly three", () => {
  assert.equal(occurrences(source(), "uses: actions/checkout@"), CHECKOUT_JOBS, "one checkout per job");
  assert.equal(
    occurrences(source(), "persist-credentials: false"),
    CHECKOUT_JOBS,
    "persist-credentials: false appears three times",
  );
  for (const job of JOB_NAMES) {
    assert.ok(stepNamed(job, CHECKOUT).includes("persist-credentials: false"), `${job} checkout keeps credentials out`);
  }
});

test("no step can be made non-blocking anywhere in the workflow", () => {
  const text = source();
  for (const pattern of NON_BLOCKING) {
    assert.doesNotMatch(text, pattern, String(pattern));
  }
});

test("the three suite steps keep their exact text", () => {
  assert.equal(stepNamed("e2e", "Run the OSE Platform suite in release-gate mode"), OSE_SUITE);
  assert.equal(stepNamed("e2e", "Run the AyoKoding backend suite against its container"), AYO_BACKEND_SUITE);
  assert.equal(stepNamed("e2e", "Run the AyoKoding frontend suite against its container"), AYO_FRONTEND_SUITE);
});

test("the e2e job runs the three suites against the built containers before it saves the images", () => {
  const labels = stepsOf("e2e").map((step) => stepLabel(step));
  /** @type {(label: string) => number} */
  const at = (label) => labels.indexOf(label);
  const save = at("Save the tested images");
  const upload = at("Upload the tested images");
  for (const suite of [
    "Run the OSE Platform suite in release-gate mode",
    "Run the AyoKoding backend suite against its container",
    "Run the AyoKoding frontend suite against its container",
  ]) {
    assert.ok(at(suite) >= 0 && at(suite) < save, `${suite} must pass before the save step`);
    assert.ok(
      stepNamed("e2e", suite).includes("./hippo run --class ephemeral --resource-tier heavy --disk-path . -- "),
      `${suite} runs under HIPPO at the heavy tier`,
    );
  }
  assert.ok(save < upload, "the save step must come before the upload");
  assert.ok(
    stepNamed("e2e", "Run the OSE Platform suite in release-gate mode").includes("WEB_BASE_URL=http://127.0.0.1:3311"),
    "the OSE suite targets the fixture container",
  );
  assert.ok(
    stepNamed("e2e", "Run the AyoKoding backend suite against its container").includes(
      "BASE_URL=http://127.0.0.1:3302",
    ),
    "the AyoKoding backend suite targets its container",
  );
  assert.ok(
    stepNamed("e2e", "Run the AyoKoding frontend suite against its container").includes(
      "BASE_URL=http://127.0.0.1:3302",
    ),
    "the AyoKoding frontend suite targets its container",
  );
});

test("the e2e job builds each reviewed Dockerfile once, with the exact argv and the commit-SHA tag", () => {
  const text = jobText("e2e");
  for (const app of APPS) {
    const build = `            podman build --layers --format docker -f ${app.dockerfile} \\\n`;
    const tag = `            -t ghcr.io/wahidyankf/${app.name}:${SHA} \\\n`;
    const revision = app.name === "ose-www" ? `            --build-arg OSE_WEB_REVISION=${SHA} \\\n` : "";
    assert.equal(occurrences(text, build + revision + tag), 1, app.dockerfile);
    assert.equal(occurrences(text, tag), 1, app.name);
  }
  assert.equal(
    occurrences(source(), "podman build"),
    APPS.length + 1,
    "one build per reviewed image, plus the fixture build",
  );
});

test("only the publish job pushes and signs; only verify reads the registry back", () => {
  assert.equal(occurrences(jobText("e2e"), "podman login"), 0, "e2e never logs in");
  assert.equal(occurrences(jobText("e2e"), "podman push"), 0, "e2e never pushes");
  assert.equal(occurrences(jobText("e2e"), "id-token"), 0, "e2e holds no OIDC token");
  assert.equal(occurrences(jobText("publish"), "podman build"), 0, "publish never builds");
  assert.equal(occurrences(jobText("publish"), "podman login"), 1, "publish logs in once");
  assert.equal(occurrences(jobText("publish"), "podman push"), APPS.length, "publish pushes each image once");
  assert.equal(occurrences(jobText("verify"), "podman build"), 0, "verify never builds");
  assert.equal(occurrences(jobText("verify"), "podman push"), 0, "verify never pushes");
  assert.equal(occurrences(jobText("verify"), "podman login"), 1, "verify logs in once");
  assert.equal(
    occurrences(jobText("verify"), "podman manifest inspect"),
    APPS.length,
    "verify inspects each commit tag",
  );
});

test("every login pipes the token through --password-stdin into an ephemeral auth directory", () => {
  const text = source();
  const logins = text.split("\n").filter((line) => line.includes("podman login"));
  assert.deepEqual(
    logins.map((line) => line.trim()),
    [LOGIN, LOGIN],
  );
  assert.doesNotMatch(text, /podman login[^\n]*--password(?!-stdin)/u, "no login may pass the password as argv");
});

test("each login job removes its auth directory under if: always()", () => {
  assert.equal(occurrences(source(), CLEANUP), LOGIN_JOBS);
  assert.ok(jobText("publish").includes(CLEANUP), "publish cleans up");
  assert.ok(jobText("verify").includes(CLEANUP), "verify cleans up");
  assert.equal(occurrences(jobText("e2e"), "rm -rf"), 0, "e2e holds no registry credentials to clean up");
});

test("the publish token is the run token, and the read token is the vault secret used only by verify", () => {
  const text = source();
  assert.deepEqual(
    [...text.matchAll(/secrets\.(?<name>[A-Za-z_]+)/gu)].map((match) => match.groups?.name ?? ""),
    ["GHCR_READ_TOKEN"],
  );
  assert.equal(occurrences(jobText("verify"), "secrets.GHCR_READ_TOKEN"), 1);
  assert.equal(occurrences(text, "github.token"), 1, "the run token is read once, in publish");
  assert.equal(occurrences(jobText(`publish`), `REGISTRY_TOKEN: \${{ github.token }}`), 1);
  assert.equal(occurrences(jobText(`verify`), `REGISTRY_TOKEN: \${{ secrets.GHCR_READ_TOKEN }}`), 1);
});

test("every GHCR reference names the commit SHA as its only tag, and no mutable tag appears", () => {
  const text = source();
  assert.doesNotMatch(text, /:latest\b/u);
  assert.doesNotMatch(text, /ghcr\.io\/[\w./-]+:(?!\$\{\{ github\.sha \}\})/u);
  const names = [
    ...new Set(
      [...text.matchAll(/ghcr\.io\/wahidyankf\/(?<name>[\w-]+)[:@]/gu)].map((match) => match.groups?.name ?? ""),
    ),
  ];
  assert.deepEqual(names.toSorted(), APPS.map((app) => app.name).toSorted());
});

test("cosign is pinned to one version and one SHA-256, checked before it runs, and downloaded only twice", () => {
  const text = source();
  assert.equal(occurrences(text, `COSIGN_VERSION: "${COSIGN_VERSION}"`), COSIGN_INSTALLS);
  assert.equal(occurrences(text, `COSIGN_SHA256: "${COSIGN_SHA256}"`), COSIGN_INSTALLS);
  assert.equal(occurrences(text, `releases/download/v\${COSIGN_VERSION}/cosign-linux-amd64`), COSIGN_INSTALLS);
  assert.equal(
    occurrences(text, "sha256sum --check --strict"),
    COSIGN_INSTALLS + TRIVY_CHECKS,
    "one checksum check per cosign install and one for Trivy",
  );
  assert.equal(occurrences(text, "curl -fsSL"), COSIGN_INSTALLS, "curl appears only in the two cosign installs");
});

test("each signature is made over a digest, with the exact argv, and no signing line names a tag", () => {
  const publish = jobText("publish");
  assert.equal(occurrences(publish, `${SIGN_OSE}\n`), 1, "the OSE sign line, exactly");
  assert.equal(occurrences(publish, `${SIGN_AYO}\n`), 1, "the AyoKoding sign line, exactly");
  assert.equal(occurrences(publish, `${SIGN_PROBE}\n`), 1, "the probe sign line, exactly");
  assert.equal(occurrences(publish, " sign --yes"), APPS.length, "one signing call per image");
});

test("each signature is verified over the digest, in one loop with the exact argv", () => {
  const verify = jobText("verify");
  assert.equal(occurrences(verify, `${VERIFY_LOOP}\n`), 1, "the verify loop names both digests, exactly");
  assert.equal(occurrences(verify, `${VERIFY_CMD}\n`), 1, "the verify command checks each digest against the identity");
  assert.equal(occurrences(source(), `--certificate-identity "${IDENTITY}"`), 1);
  assert.equal(occurrences(source(), `--certificate-oidc-issuer "${ISSUER}"`), 1);
});

test("no cosign line names an image by tag", () => {
  for (const line of source().split("\n")) {
    if (line.includes("cosign")) {
      assert.doesNotMatch(line, /ghcr\.io\/wahidyankf\/[\w.-]+:/u, line);
    }
  }
});

test("verify binds each commit tag to its signed digest, and fails on a mismatch", () => {
  const bind = stepNamed("verify", "Bind each commit tag to its signed digest");
  assert.equal(bind, BIND_STEP, "the binding step keeps its exact text");
  assert.ok(bind.includes('grep -Fxq "$signed_ref"'), "the tag's digests must match the signed digest exactly");
  assert.ok(bind.includes("exit 1"), "a mismatch must fail the job");
  const labels = stepsOf("verify").map((step) => stepLabel(step));
  assert.ok(
    labels.indexOf("Inspect the commit-tagged manifests") < labels.indexOf("Bind each commit tag to its signed digest"),
  );
  assert.ok(
    labels.indexOf("Bind each commit tag to its signed digest") <
      labels.indexOf("Verify each signature against this workflow identity"),
  );
});

test("the publish outputs carry the pushed digests, and verify reads them from needs", () => {
  const publish = jobText("publish");
  const verify = jobText("verify");
  assert.ok(publish.includes(`ose-www-digest: \${{ steps.push.outputs.ose-www-digest }}`));
  assert.ok(publish.includes(`ose-probe-digest: \${{ steps.push.outputs.ose-probe-digest }}`));
  assert.ok(publish.includes(`ayokoding-www-digest: \${{ steps.push.outputs.ayokoding-www-digest }}`));
  assert.ok(verify.includes(`\${{ needs.publish.outputs.ose-www-digest }}`));
  assert.ok(verify.includes(`\${{ needs.publish.outputs.ose-probe-digest }}`));
  assert.ok(verify.includes(`\${{ needs.publish.outputs.ayokoding-www-digest }}`));
});

test("the saved images are the ones the suites tested, moved by one workflow artifact", () => {
  const text = source();
  assert.equal(occurrences(text, `name: container-images-\${{ github.sha }}`), ARTIFACT_STEPS);
  assert.equal(occurrences(text, `path: \${{ runner.temp }}/images`), ARTIFACT_STEPS);
  assert.equal(occurrences(jobText("publish"), "podman load --input"), APPS.length);
});

test("every uses line is a local action or a reviewed action pinned to its SHA", () => {
  for (const match of source().matchAll(/uses: (?<ref>\S+)(?<comment> #[^\n]*)?$/gmu)) {
    const ref = match.groups?.ref ?? "";
    const comment = (match.groups?.comment ?? "").trim();
    if (ref.startsWith("./")) {
      assert.ok(LOCAL_ACTIONS.has(ref), ref);
      continue;
    }
    const [name = "", sha = ""] = ref.split("@");
    assert.ok(Object.hasOwn(ACTIONS, name), `unreviewed action ${name}`);
    assert.deepEqual([sha, comment], ACTIONS[name], name);
  }
});

test("the workflow uses no Docker action, no Docker command and no Buildx", () => {
  const text = source().replaceAll("--format docker", "");
  assert.doesNotMatch(text, /uses: docker\//u);
  assert.doesNotMatch(text, /(?:^|[\s;&|(`$])docker(?:\s|$)/mu);
  assert.doesNotMatch(text, /buildx/iu);
});

test("the only images this workflow names are the reviewed apps, and the probe is ose-probe alone", () => {
  const names = [
    ...new Set(
      [...source().matchAll(/ghcr\.io\/wahidyankf\/(?<name>[a-z-]+)[:@]/gu)].map((match) => match.groups?.name ?? ""),
    ),
  ];
  assert.deepEqual(names.toSorted(), APPS.map((app) => app.name).toSorted());
  const probeWords = [
    ...new Set([...source().matchAll(/[\w-]*probe[\w-]*/giu)].map((match) => match[0].toLowerCase())),
  ];
  for (const word of probeWords) {
    assert.match(
      word,
      /^(?:ose-probe(?:-digest)?|ose_probe_digest|probe)$/u,
      `${word} is not the reviewed probe image or its digest`,
    );
  }
});

test("no step prints a credential or copies a secret path into an image", () => {
  const text = source();
  assert.doesNotMatch(
    text,
    /(?:echo|printf|cat)[^\n]*(?:REGISTRY_TOKEN|GHCR_READ_TOKEN|github\.token)[^\n]*(?:>>|\|\s*tee)/u,
  );
  assert.doesNotMatch(text, /COPY[^\n]*(?:\.env|secret|credential)/iu);
});

test("each reviewed Dockerfile exists", () => {
  for (const app of APPS) {
    assert.equal(existsSync(nodePath.join(REPO, app.dockerfile)), true, app.dockerfile);
  }
});

// The toolchain composite action that each project's test:e2e dependencies need, keyed by the dependency project.
/** @type {Record<string, string>} */
const TOOLCHAIN_ACTIONS = {
  "ose-www": "uses: ./.github/actions/setup-elixir",
  "ayokoding-www": "uses: ./.github/actions/setup-go",
};
const SUITE_PROJECTS = ["ose-www-be-e2e", "ayokoding-www-be-e2e", "ayokoding-www-fe-e2e"];

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * @param {unknown} project - The parsed project.json of a suite.
 * @param {string} name - The project's name, for the message.
 * @returns {string[]} The projects its test:e2e target depends on.
 */
function e2eDependencyProjects(project, name) {
  if (!isRecord(project) || !isRecord(project.targets)) {
    throw new Error(`${name}: project.json has no targets`);
  }
  const target = project.targets["test:e2e"];
  if (!isRecord(target) || !Array.isArray(target.dependsOn)) {
    throw new Error(`${name}: the test:e2e target has no dependsOn list`);
  }
  if (target.dependsOn.length === 0) {
    throw new Error(`${name}: the test:e2e dependsOn list is empty`);
  }
  /** @type {string[]} */
  const names = [];
  for (const dependency of target.dependsOn) {
    if (!isRecord(dependency) || typeof dependency.projects !== "string") {
      throw new Error(`${name}: a test:e2e dependency names no project`);
    }
    names.push(dependency.projects);
  }
  return names;
}

/**
 * @param {string} project - A project name under apps/.
 * @returns {string[]} The projects that its test:e2e target depends on, as its project.json names them.
 */
function e2eDependencies(project) {
  /** @type {unknown} */
  const config = JSON.parse(readFileSync(nodePath.join(REPO, "apps", project, "project.json"), "utf8"));
  return e2eDependencyProjects(config, project);
}

test("the e2e job installs the toolchain that each suite's test:e2e dependencies run", () => {
  const labels = new Set(stepsOf("e2e").map((step) => stepLabel(step)));
  for (const suite of SUITE_PROJECTS) {
    for (const dependency of e2eDependencies(suite)) {
      const action = TOOLCHAIN_ACTIONS[dependency] ?? "";
      assert.notEqual(action, "", `${suite} depends on ${dependency}, which has no reviewed toolchain action`);
      assert.ok(labels.has(action), `${suite} depends on ${dependency}, so the e2e job must run ${action}`);
    }
  }
});

test("every local action the e2e job uses exists in the repository", () => {
  for (const label of stepsOf("e2e").map((step) => stepLabel(step))) {
    const local = /^uses: (?<path>\.\/\S+)$/u.exec(label);
    if (local?.groups?.path) {
      assert.equal(existsSync(nodePath.join(REPO, local.groups.path, "action.yml")), true, local.groups.path);
    }
  }
});

test("setup-node, the toolchains and Playwright are installed before any suite runs", () => {
  const labels = stepsOf("e2e").map((step) => stepLabel(step));
  const firstSuite = labels.indexOf("Run the OSE Platform suite in release-gate mode");
  assert.ok(firstSuite > 0, "the OSE suite step must exist");
  const setups = [
    "uses: ./.github/actions/setup-node",
    "uses: ./.github/actions/setup-go",
    "uses: ./.github/actions/setup-elixir",
    "uses: ./.github/actions/setup-playwright",
  ];
  for (const setup of setups) {
    const position = labels.indexOf(setup);
    assert.ok(position !== -1 && position < firstSuite, `${setup} must run before the first suite`);
  }
  assert.ok(
    labels.indexOf("uses: ./.github/actions/setup-node") < labels.indexOf("uses: ./.github/actions/setup-playwright"),
    "setup-node must run before setup-playwright",
  );
});

// Container mode of the AyoKoding frontend suite: the container job's BASE_URL must make the suite test that
// container, never a server Playwright starts itself.
const AYO_FE = "apps/ayokoding-www-fe-e2e";
const AYO_REAL_CONFIG = "playwright.real-corpus.config.ts";
const AYO_FIXTURE_CONFIG = "playwright.fixture.config.ts";
const MIN_REASON_LENGTH = 40;

/**
 * @param {string} relative - A path under the AyoKoding frontend suite.
 * @returns {string} The file text.
 */
const feFile = (relative) => readFileSync(nodePath.join(REPO, AYO_FE, relative), "utf8");

/** @returns {string} The command of the suite's test:e2e target. */
function feE2eCommand() {
  /** @type {unknown} */
  const project = JSON.parse(feFile("project.json"));
  if (!isRecord(project) || !isRecord(project.targets)) {
    throw new Error("the frontend project.json has no targets");
  }
  const target = project.targets["test:e2e"];
  if (!isRecord(target) || !isRecord(target.options) || typeof target.options.command !== "string") {
    throw new Error("the frontend test:e2e target has no command");
  }
  return target.options.command;
}

test("the AyoKoding frontend BASE_URL branch runs the real-corpus config only, and the default lane runs both", () => {
  const command = feE2eCommand();
  const branch = /if \[ -n "\$BASE_URL" \]; then (?<container>.*?); else (?<local>.*); fi$/u.exec(command);
  assert.ok(branch?.groups, "the command must branch on BASE_URL");
  const container = branch.groups?.container ?? "";
  const local = branch.groups?.local ?? "";
  assert.ok(container.includes(AYO_REAL_CONFIG), "container mode must run the real-corpus config");
  assert.equal(container.includes(AYO_FIXTURE_CONFIG), false, "container mode must not run the fixture config");
  assert.ok(
    local.includes(AYO_REAL_CONFIG) && local.includes(AYO_FIXTURE_CONFIG),
    "the default lane must run both configs",
  );
  assert.ok(local.indexOf(AYO_REAL_CONFIG) < local.indexOf(AYO_FIXTURE_CONFIG), "the default lane keeps its order");
});

/**
 * @param {string} text - The text to search.
 * @param {RegExp} pattern - A global pattern.
 * @returns {number} How many times it matches.
 */
function countMatches(text, pattern) {
  return (text.match(pattern) ?? []).length;
}

test("the real-corpus config starts no server when BASE_URL names one, and points at it", () => {
  const config = feFile(AYO_REAL_CONFIG);
  assert.match(config, /const baseUrl = process\.env\.BASE_URL;/u);
  assert.match(config, /const containerMode = baseUrl !== undefined && baseUrl !== "";/u);
  assert.match(config, /baseURL:\s*containerMode \? baseUrl : "http:\/\/localhost:3191"/u);
  assert.match(config, /webServer:\s*containerMode\s*\?\s*undefined/u);
  assert.doesNotMatch(config, /baseUrl \?\?/u, "no path may read BASE_URL with ?? while another reads containerMode");
  assert.equal(
    countMatches(config, /baseUrl !== undefined/gu),
    1,
    "only the containerMode definition compares BASE_URL",
  );
});

/**
 * @param {string} config - The real-corpus config text.
 * @param {string} name - An exclusion constant's name.
 * @returns {{ key: string, reason: string }[]} The entries that constant declares, in order.
 */
function exclusionEntries(config, name) {
  const body = new RegExp(`const ${name}[^=]*=\\s*\\{(?<body>[\\s\\S]*?)\\n\\};`, "u").exec(config)?.groups?.body ?? "";
  return [...body.matchAll(/"(?<key>[^"]+)":\s*"(?<reason>[^"]+)"/gu)].map((entry) => ({
    key: entry.groups?.key ?? "",
    reason: entry.groups?.reason ?? "",
  }));
}

test("the container mode excludes only explicit specs and features, each with a reason that says why", () => {
  const config = feFile(AYO_REAL_CONFIG);
  /** @type {[string, string][]} */
  const exclusions = [
    ["CONTAINER_EXCLUDED_SPECS", nodePath.join(REPO, AYO_FE, "tests/e2e")],
    ["CONTAINER_EXCLUDED_FEATURES", nodePath.join(REPO, "specs/apps/ayokoding/www/behaviours")],
  ];
  for (const [name, root] of exclusions) {
    const entries = exclusionEntries(config, name);
    assert.ok(entries.length > 0, `${name} must declare its exclusions`);
    for (const entry of entries) {
      assert.ok(
        entry.reason.length >= MIN_REASON_LENGTH,
        `${entry.key} needs a reason that says why the container cannot run it`,
      );
      assert.ok(existsSync(nodePath.join(root, entry.key)), `${entry.key} must exist`);
    }
  }
});

test("the container mode excludes exactly one spec and exactly one feature, no more and no fewer", () => {
  const config = feFile(AYO_REAL_CONFIG);
  assert.deepEqual(
    exclusionEntries(config, "CONTAINER_EXCLUDED_SPECS").map((entry) => entry.key),
    ["playwright-owned-server.spec.ts"],
  );
  assert.deepEqual(
    exclusionEntries(config, "CONTAINER_EXCLUDED_FEATURES").map((entry) => entry.key),
    ["local-development/local-development.feature"],
  );
});

test("each excluded spec is one the default lane runs", () => {
  const config = feFile(AYO_REAL_CONFIG);
  for (const entry of exclusionEntries(config, "CONTAINER_EXCLUDED_SPECS")) {
    assert.ok(config.includes(`"${entry.key}",`), `${entry.key} must be in the default specFiles list`);
  }
});

test("container mode is wired into both spec selection and feature selection", () => {
  const config = feFile(AYO_REAL_CONFIG);
  assert.equal(
    countMatches(config, /testMatch: specFilesForTarget,/gu),
    1,
    "the specs project must select specFilesForTarget",
  );
  assert.equal(
    countMatches(config, /\.\.\.containerExcludedFeatures\]/gu),
    1,
    "the features list must spread containerExcludedFeatures",
  );
  assert.equal(
    countMatches(config, /const specFilesForTarget = containerMode \?/gu),
    1,
    "specFilesForTarget must follow containerMode",
  );
});

test("the e2e dependency reader refuses a project.json it cannot read", () => {
  /** @type {unknown[]} */
  const unreadable = [
    {},
    { targets: {} },
    { targets: { "test:e2e": {} } },
    { targets: { "test:e2e": { dependsOn: "ose-www" } } },
    { targets: { "test:e2e": { dependsOn: [] } } },
    { targets: { "test:e2e": { dependsOn: [{ target: "install" }] } } },
  ];
  for (const project of unreadable) {
    assert.throws(() => e2eDependencyProjects(project, "fixture"), /fixture/u);
  }
});

test("the e2e dependency reader returns the project names of a real suite", () => {
  /** @type {unknown} */
  const project = JSON.parse(feFile("project.json"));
  assert.deepEqual(e2eDependencyProjects(project, AYO_FE), ["ayokoding-www"]);
});

test("the fixture config refuses to run against an external server", () => {
  assert.match(feFile(AYO_FIXTURE_CONFIG), /process\.env\.BASE_URL[\s\S]{0,120}throw new Error/u);
});

test("the port the frontend suite's BASE_URL names is the port the AyoKoding container publishes", () => {
  const port = /BASE_URL=http:\/\/127\.0\.0\.1:(?<port>\d+)/u.exec(AYO_FRONTEND_SUITE)?.groups?.port ?? "";
  assert.notEqual(port, "", "the frontend step must name a loopback BASE_URL");
  const run =
    /podman run -d --name ayokoding-www[\s\S]*?ghcr\.io\/wahidyankf\/ayokoding-www/u.exec(source())?.[0] ?? "";
  assert.ok(run.includes(`-p 127.0.0.1:${port}:`), "the AyoKoding container must publish the port the suite targets");
});

// The OSE Platform frontend suite runs against the release container in release-gate mode, like the backend suite.
const OSE_FRONTEND_SUITE = `      - name: Run the OSE Platform frontend suite in release-gate mode
        run: >-
          ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- env OSE_WEB_RELEASE_GATE=1 WEB_BASE_URL=http://127.0.0.1:3311 pnpm exec nx run ose-www-fe-e2e:test:e2e`;

// The secret scan of every built image, before any container starts and before any image is saved or pushed.
const SECRET_SCAN = `      - name: Scan the built images for secrets
        run: |
          set -euo pipefail
          bash scripts/container-image-secret-scan.sh "$RUNNER_TEMP/trivy" \\
            ghcr.io/wahidyankf/ose-www:${SHA} \\
            localhost/ose-www-fixtures:${SHA} \\
            ghcr.io/wahidyankf/ayokoding-www:${SHA} \\
            ghcr.io/wahidyankf/ose-probe:${SHA}`;

// The probe image offers the tools its check runs: sh, sleep, busybox wget and nslookup, as UID 65534.
// The check runs in the e2e job after the images are scanned, and before the containers start.
const PROBE_TOOLS_STEP = `      - name: Check the probe image offers the tools its probe runs
        run: |
          set -euo pipefail
          podman run --rm --network none --pull never ghcr.io/wahidyankf/ose-probe:${SHA} sh -c 'test "$(id -u)" = 65534 && for tool in sleep wget nslookup; do command -v "$tool" > /dev/null || exit 1; done'`;

const PROBE_DOCKERFILE = "apps/ose-probe/Dockerfile";

/**
 * @param {string} relative - A path under the repository.
 * @returns {string} The file text.
 */
function repoFile(relative) {
  return readFileSync(nodePath.join(REPO, relative), "utf8");
}

/**
 * @param {string} dockerfile - The text of a Dockerfile stage that starts its apk instruction.
 * @returns {string[]} The name=version pins of its apk add instruction, sorted.
 */
function apkPins(dockerfile) {
  const start = dockerfile.indexOf("RUN apk add --no-cache");
  if (start === -1) {
    return [];
  }
  const instruction = [];
  for (const line of dockerfile.slice(start).split("\n")) {
    instruction.push(line);
    if (!line.trimEnd().endsWith("\\")) {
      break;
    }
  }
  return [...instruction.join(" ").matchAll(/\b(?<pin>[a-z][\w.+-]*=[^\s\\]+)/gu)]
    .map((match) => match.groups?.pin ?? "")
    .toSorted();
}

/**
 * @param {string} text - A Dockerfile text.
 * @returns {string} The digest-pinned Node 24 Alpine base of its first FROM line, or the empty string.
 */
function nodeBaseOf(text) {
  return (
    /^FROM (?<base>docker\.io\/library\/node:24\.24\.0-alpine3\.24@sha256:[0-9a-f]{64})/mu.exec(text)?.groups?.base ??
    ""
  );
}

test("the probe image is one stage on the pinned Node 24 Alpine base the OrganicLever runtime uses", () => {
  const base = nodeBaseOf(repoFile(PROBE_DOCKERFILE));
  assert.notEqual(base, "", "the probe base is the Node 24 Alpine image, pinned by digest");
  assert.equal(
    base,
    nodeBaseOf(repoFile("apps/organiclever-www/Dockerfile")),
    "the same Node base digest as the OrganicLever runtime",
  );
  assert.equal(countMatches(repoFile(PROBE_DOCKERFILE), /^FROM /gmu), 1, "one stage");
});

test("the probe image runs the Node version the repository pins, with npm, npx, corepack, yarn and yarnpkg removed and checked", () => {
  const probe = repoFile(PROBE_DOCKERFILE);
  assert.match(repoFile(".mise.toml"), /^node = "24\.24\.0"$/mu, "the repository pins Node 24.24.0");
  assert.match(probe, /test "\$\(node --version\)" = v24\.24\.0/u, "the build checks the Node version");
  assert.match(probe, /rm -rf .*\/opt\/yarn-\*/u, "the yarn tree the official image ships under /opt is removed");
  for (const tool of ["npm", "npx", "corepack", "yarn", "yarnpkg"]) {
    assert.match(probe, new RegExp(`/usr/local/bin/${tool}\\b`, "u"), `${tool} is removed`);
    assert.match(probe, new RegExp(`! command -v ${tool}`, "u"), `the build checks ${tool} is absent`);
  }
  for (const pkg of ["npm", "corepack", "yarn"]) {
    assert.match(
      probe,
      new RegExp(`rm -rf [^\\n]*/usr/local/lib/node_modules/${pkg}\\b`, "u"),
      `the ${pkg} package tree is removed`,
    );
  }
});

// Zlib is the one probe pin the AyoKoding runtime does not review. The ose-www runtime reviews zlib=1.4-r0, the version that
// fixes CVE-2026-4738, so that single pin is the explicit allowance.
const ZLIB_ALLOWANCE = ["zlib=1.4-r0"];

test("the probe image pins only apk versions the AyoKoding runtime reviews, plus the zlib allowance", () => {
  const reviewed = apkPins(
    repoFile("apps/ayokoding-www/Dockerfile").slice(repoFile("apps/ayokoding-www/Dockerfile").indexOf("AS runtime")),
  );
  const oseReviewed = apkPins(
    repoFile("apps/ose-www/Dockerfile").slice(repoFile("apps/ose-www/Dockerfile").indexOf("AS runtime")),
  );
  const probePins = apkPins(repoFile(PROBE_DOCKERFILE));
  assert.ok(reviewed.length > 0, "the AyoKoding reviewed runtime pins exist");
  assert.ok(probePins.length > 0, "the probe image pins its packages");
  assert.ok(
    ZLIB_ALLOWANCE.every((pin) => oseReviewed.includes(pin)),
    "the zlib allowance is a version the ose-www runtime reviews",
  );
  for (const pin of probePins) {
    assert.ok(
      reviewed.includes(pin) || ZLIB_ALLOWANCE.includes(pin),
      `${pin} must be a version the AyoKoding runtime reviews, or the zlib allowance`,
    );
  }
});

test("the probe image keeps busybox at the reviewed version, which provides the tools its probe runs", () => {
  const pins = apkPins(repoFile(PROBE_DOCKERFILE));
  assert.ok(pins.includes("busybox=1.37.0-r35"));
  assert.ok(pins.includes("busybox-binsh=1.37.0-r35"));
  assert.ok(pins.includes("zlib=1.4-r0"), "zlib is pinned at the version that fixes CVE-2026-4738");
});

test("the probe image runs as a fixed numeric UID, copies nothing in, and sleeps", () => {
  const probe = repoFile(PROBE_DOCKERFILE);
  assert.match(probe, /^USER 65534:65534$/mu);
  assert.equal(countMatches(probe, /^(?:COPY|ADD) /gmu), 0, "the probe image copies nothing in");
  assert.match(probe, /^CMD \["sleep", "600"\]$/mu);
  assert.doesNotMatch(probe, /^(?:ENV|ARG) .*(?:SECRET|TOKEN|PASSWORD|KEY)/mu);
});

test("the probe image has its README, as every new directory does", () => {
  assert.ok(existsSync(nodePath.join(REPO, "apps/ose-probe/README.md")));
});

test("the e2e job checks the probe image after it is scanned, and before any container starts, with its exact text", () => {
  const labels = stepsOf("e2e").map((step) => stepLabel(step));
  const check = labels.indexOf("Check the probe image offers the tools its probe runs");
  assert.notEqual(check, -1, "the tools check must exist");
  assert.ok(check > labels.indexOf("Build the probe image"), "the check follows the probe build");
  assert.ok(
    check > labels.indexOf("Scan the built images for secrets"),
    "the scan reads every image before the check runs one",
  );
  assert.ok(
    check < labels.indexOf("Start the containers on loopback"),
    "the check runs before the containers start, after the scan",
  );
  assert.ok(jobText("e2e").includes(PROBE_TOOLS_STEP), "the tools check keeps its exact text");
});

/** @returns {{ version: string, sha256: string }} The Trivy pin that the OrganicLever image scan uses. */
function organicleverTrivyPin() {
  const script = readFileSync(nodePath.join(REPO, "scripts/verify-organiclever-image.sh"), "utf8");
  return {
    version: /trivy_version=(?<version>\d+\.\d+\.\d+)/u.exec(script)?.groups?.version ?? "",
    sha256: /printf '%s {2}%s\\n' (?<sha>[0-9a-f]{64}) /u.exec(script)?.groups?.sha ?? "",
  };
}

test("the e2e job pins Trivy to the version and checksum the OrganicLever image scan uses", () => {
  const pin = organicleverTrivyPin();
  assert.match(pin.version, /^\d+\.\d+\.\d+$/u, "the OrganicLever scan must pin a Trivy version");
  assert.match(pin.sha256, /^[0-9a-f]{64}$/u, "the OrganicLever scan must pin a Trivy checksum");
  const job = jobText("e2e");
  assert.ok(
    job.includes(
      `https://github.com/aquasecurity/trivy/releases/download/v${pin.version}/trivy_${pin.version}_Linux-64bit.tar.gz`,
    ),
    "the Trivy download must name the pinned version",
  );
  assert.ok(
    job.includes(String.raw`printf '%s  %s\n' ${pin.sha256} "$work/trivy.tar.gz"`),
    "the checksum line must carry the pinned checksum",
  );
});

test("the e2e job installs Trivy over https and checks its checksum before it runs it", () => {
  const job = jobText("e2e");
  assert.ok(job.includes("--proto '=https' --proto-redir '=https'"), "the Trivy download must be https only");
  const check = job.indexOf("sha256sum --check --strict");
  const run = job.indexOf('scripts/container-image-secret-scan.sh "$RUNNER_TEMP/trivy"');
  assert.ok(check !== -1 && run !== -1 && check < run, "the checksum must be checked before the scanner runs");
});

test("the e2e job scans the built images for secrets after they are built and before any container starts", () => {
  const labels = stepsOf("e2e").map((step) => stepLabel(step));
  const scan = labels.indexOf("Scan the built images for secrets");
  assert.notEqual(scan, -1, "the scan step must exist");
  assert.ok(scan > labels.indexOf("Build the AyoKoding image"), "the scan follows the builds");
  assert.ok(scan < labels.indexOf("Start the containers on loopback"), "the scan precedes the containers");
  assert.ok(scan < labels.indexOf("Save the tested images"), "the scan precedes any saved image");
  assert.ok(jobText("e2e").includes(SECRET_SCAN), "the scan step must name every built image by commit SHA");
});

test("the OSE Platform frontend suite runs in release-gate mode against the container it publishes", () => {
  const job = jobText("e2e");
  assert.ok(job.includes(OSE_FRONTEND_SUITE), "the frontend step must keep its exact text");
  const port = /WEB_BASE_URL=http:\/\/127\.0\.0\.1:(?<port>\d+)/u.exec(OSE_FRONTEND_SUITE)?.groups?.port ?? "";
  assert.notEqual(port, "", "the frontend step must name a loopback WEB_BASE_URL");
  assert.ok(
    source().includes(`-p 127.0.0.1:${port}:3210`),
    "the OSE Platform container must publish the port the frontend suite targets",
  );
});

const OSE_FE_CONFIG = "apps/ose-www-fe-e2e/playwright.config.ts";
const OSE_FE_STEP_DIR = "apps/ose-www-fe-e2e/src/steps";
const OSE_FEATURE_DIR = "specs/apps/ose/www/behaviours";

/**
 * @param {string} dir - A directory under the repository.
 * @returns {string[]} Every file under it, relative to the repository.
 */
function filesUnder(dir) {
  const found = [];
  for (const entry of readdirSync(nodePath.join(REPO, dir), { withFileTypes: true })) {
    const relative = nodePath.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...filesUnder(relative));
    } else {
      found.push(relative);
    }
  }
  return found;
}

/** @returns {string[]} The step texts of every step definition whose body calls graphql(). */
function graphqlStepTexts() {
  const texts = [];
  for (const file of filesUnder(OSE_FE_STEP_DIR)) {
    if (!file.endsWith(".steps.ts")) {
      continue;
    }
    const contents = readFileSync(nodePath.join(REPO, file), "utf8");
    for (const chunk of contents.split(/\n(?=(?:given|when|then|Given|When|Then)\()/u)) {
      const text = /^(?:given|when|then|Given|When|Then)\(\s*"(?<text>[^"]+)"/u.exec(chunk)?.groups?.text;
      if (text !== undefined && chunk.includes("graphql(")) {
        texts.push(text);
      }
    }
  }
  return texts;
}

/**
 * @param {string} text - A step text, with {string} and {int} placeholders.
 * @returns {RegExp} A pattern for the same step line in a feature file.
 */
function stepPattern(text) {
  const escaped = text.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
  const body = escaped.replaceAll(String.raw`\{string\}`, '"[^"]*"').replaceAll(String.raw`\{int\}`, String.raw`\d+`);
  return new RegExp(`^(?:Given|When|Then|And|But) ${body}$`, "u");
}

/** @returns {{ feature: string, title: string, graphqlTag: boolean, exempt: boolean, steps: string[] }[]} Every scenario in the OSE corpus. */
function scenarios() {
  const result = [];
  for (const file of filesUnder(OSE_FEATURE_DIR)) {
    if (!file.endsWith(".feature")) {
      continue;
    }
    const lines = readFileSync(nodePath.join(REPO, file), "utf8")
      .split("\n")
      .map((line) => line.trim());
    /** @type {string[]} */
    let tags = [];
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index] ?? "";
      if (line.startsWith("@")) {
        tags.push(...line.split(/\s+/u));
        continue;
      }
      const heading = /^Scenario(?: Outline)?:\s*(?<title>.+)$/u.exec(line)?.groups?.title;
      if (heading === undefined) {
        continue;
      }
      const steps = [];
      for (let next = index + 1; next < lines.length; next += 1) {
        const body = lines[next] ?? "";
        if (/^(?:Scenario|Feature|Rule|Background|Examples|@)/u.test(body)) {
          break;
        }
        if (/^(?:Given|When|Then|And|But) /u.test(body)) {
          steps.push(body);
        }
      }
      result.push({
        feature: file,
        title: heading.trim(),
        graphqlTag: tags.includes("@graphql"),
        exempt: tags.includes("@e2e-exempt"),
        steps,
      });
      tags = [];
    }
  }
  return result;
}

/** @returns {{ feature: string, title: string, graphqlTag: boolean, exempt: boolean }[]} The scenarios that run a GraphQL-calling step. */
function graphqlScenarios() {
  const patterns = graphqlStepTexts().map((text) => stepPattern(text));
  return scenarios()
    .filter((scenario) => scenario.steps.some((step) => patterns.some((pattern) => pattern.test(step))))
    .map(({ feature, title, graphqlTag, exempt }) => ({ feature, title, graphqlTag, exempt }));
}

/**
 * @param {string} config - The OSE frontend Playwright config text.
 * @returns {{ title: string, reason: string }[]} The entries of RELEASE_GATE_EXCLUDED_SCENARIOS.
 */
function releaseGateExclusions(config) {
  const block =
    /const RELEASE_GATE_EXCLUDED_SCENARIOS[^=]*=\s*\[(?<body>[\s\S]*?)\n\];/u.exec(config)?.groups?.body ?? "";
  return [...block.matchAll(/title:\s*"(?<title>[^"]+)",\s*reason:\s*"(?<reason>[^"]+)"/gu)].map((entry) => ({
    title: entry.groups?.title ?? "",
    reason: entry.groups?.reason ?? "",
  }));
}

test("the OSE frontend config derives its base URL and its server from one container flag", () => {
  const config = readFileSync(nodePath.join(REPO, OSE_FE_CONFIG), "utf8");
  assert.match(config, /const containerMode = externalBaseUrl !== undefined && externalBaseUrl !== "";/u);
  assert.match(config, /baseURL:\s*containerMode \? externalBaseUrl : localBaseUrl/u);
  assert.match(config, /webServer:\s*containerMode\s*\?\s*undefined/u);
  assert.doesNotMatch(
    config,
    /externalBaseUrl \?\? localBaseUrl/u,
    "no path may read the base URL with ?? while another reads containerMode",
  );
});

test("the default lane keeps its tag expression, and release-gate mode adds only the @graphql tag and the listed titles", () => {
  const config = readFileSync(nodePath.join(REPO, OSE_FE_CONFIG), "utf8");
  assert.match(config, /tags: isReleaseGate \? "not @e2e-exempt and not @graphql" : "not @e2e-exempt"/u);
  assert.match(config, /grepInvert:\s*isReleaseGate\s*\?\s*RELEASE_GATE_EXCLUDED_SCENARIOS\.map\(/u);
});

test("release-gate mode excludes exactly the untagged scenarios whose setup calls /api/graphql, and no other", () => {
  const config = readFileSync(nodePath.join(REPO, OSE_FE_CONFIG), "utf8");
  const untagged = graphqlScenarios()
    .filter((scenario) => !scenario.graphqlTag && !scenario.exempt)
    .map((scenario) => scenario.title)
    .toSorted();
  const listed = releaseGateExclusions(config)
    .map((entry) => entry.title)
    .toSorted();
  assert.deepEqual(listed, untagged);
  assert.ok(
    graphqlScenarios().some((scenario) => scenario.graphqlTag),
    "the @graphql tag must cover the other GraphQL scenarios",
  );
});

test("each release-gate exclusion names why the scenario needs GraphQL", () => {
  const entries = releaseGateExclusions(readFileSync(nodePath.join(REPO, OSE_FE_CONFIG), "utf8"));
  assert.ok(entries.length > 0, "the exclusions must be declared");
  for (const entry of entries) {
    assert.ok(entry.reason.length >= MIN_REASON_LENGTH, `${entry.title} needs a reason`);
    assert.match(entry.reason, /GraphQL|\/api\/graphql/u, `${entry.title} must name GraphQL as its reason`);
  }
});

test("the release build compiles GraphQL out, which is the premise of the release-gate exclusions", () => {
  assert.match(
    readFileSync(nodePath.join(REPO, "apps/ose-www/config/prod.exs"), "utf8"),
    /config :ose_web, graphql_enabled: false/u,
  );
});

// The published image is checked by the content-independent suite before any suite runs, and the suites run against the
// fixture image, which the same Dockerfile builds with only its content source changed.
const SMOKE_STEP = `      - name: Check the published OSE Platform image with the content-independent suite
        run: >-
          ./hippo run --class ephemeral --resource-tier light --disk-path . -- node scripts/ose-www-image-smoke.mjs http://127.0.0.1:3310`;

test("the e2e job builds a second OSE Platform image from the same Dockerfile, changing only the content source", () => {
  const text = jobText("e2e");
  const build =
    "            podman build --layers --format docker -f apps/ose-www/Dockerfile \\\n" +
    "            --build-arg CONTENT_SOURCE=apps/ose-www/tests/e2e-fixtures/content \\\n" +
    `            --build-arg OSE_WEB_REVISION=\${{ github.sha }} \\\n` +
    `            -t localhost/ose-www-fixtures:\${{ github.sha }} \\\n`;
  assert.equal(occurrences(text, build), 1, "the fixture build keeps the Dockerfile and changes only CONTENT_SOURCE");
});

test("the e2e job passes the built commit to both OSE Platform builds, and to no other build", () => {
  const text = jobText("e2e");
  assert.equal(
    occurrences(text, `--build-arg OSE_WEB_REVISION=\${{ github.sha }} \\\n`),
    REVISION_BUILD_ARGS,
    "the published and the fixture OSE Platform builds bake the commit",
  );
  assert.equal(
    occurrences(source(), "OSE_WEB_REVISION"),
    REVISION_BUILD_ARGS,
    "no other step names the revision variable",
  );
});

test("no step mounts the fixture corpus or sets the removed content override", () => {
  assert.doesNotMatch(source(), /OSE_WEB_CONTENT_DIR/u);
  assert.doesNotMatch(source(), /e2e-fixtures\/content:\/fixtures/u);
});

test("the published image is checked by the content-independent suite before any suite runs", () => {
  const labels = stepsOf("e2e").map((step) => stepLabel(step));
  const smoke = labels.indexOf("Check the published OSE Platform image with the content-independent suite");
  assert.notEqual(smoke, -1, "the smoke step must exist");
  assert.ok(smoke > labels.indexOf("Start the containers on loopback"), "the smoke check follows the containers");
  assert.ok(
    smoke < labels.indexOf("Run the OSE Platform suite in release-gate mode"),
    "the smoke check precedes the suites",
  );
  assert.ok(jobText("e2e").includes(SMOKE_STEP), "the smoke step keeps its exact text");
});

test("the OSE suites target the fixture image only, and only the published images are saved", () => {
  for (const suite of [
    "Run the OSE Platform suite in release-gate mode",
    "Run the OSE Platform frontend suite in release-gate mode",
  ]) {
    assert.match(stepNamed("e2e", suite), /WEB_BASE_URL=http:\/\/127\.0\.0\.1:3311 /u, suite);
  }
  const save = stepNamed("e2e", "Save the tested images");
  assert.doesNotMatch(save, /fixtures/u, "the fixture image is never saved");
  assert.match(save, /ose-www\.tar/u, "the published OSE Platform image is saved");
});
