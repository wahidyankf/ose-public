// Pinned contract for the one reviewed image-publishing workflow. This file is the only publish route that
// scripts/setup-podman-contract.test.mjs admits. Each value here is exact, so a change fails here first, and the review
// of that change happens on the pull request. Every other workflow stays refused by the guard test.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import nodePath from "node:path";
import test from "node:test";

const REPO = nodePath.resolve(import.meta.dirname, "..");
const WORKFLOW = ".github/workflows/container-images.yml";
const COSIGN_VERSION = "3.1.6";
const COSIGN_SHA256 = "318a99ade4156a0c4113aa983b46c0a0830fa7896a096c63121ee47b610a94c6";
const IDENTITY = "https://github.com/wahidyankf/ose-public/.github/workflows/container-images.yml@refs/heads/main";
const ISSUER = "https://token.actions.githubusercontent.com";
const SHA = `\${{ github.sha }}`;
const APPS = [
  { name: "ose-www", dockerfile: "apps/ose-www/Dockerfile" },
  { name: "ayokoding-www", dockerfile: "apps/ayokoding-www/Dockerfile" },
];
const JOB_NAMES = ["e2e", "publish", "verify"];
// Jobs that log in and install cosign, and the artifact steps that save and restore the images.
const LOGIN_JOBS = 2;
const COSIGN_INSTALLS = 2;
const ARTIFACT_STEPS = 2;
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
const LOGIN =
  'printf \'%s\' "$REGISTRY_TOKEN" | podman login ghcr.io --username "$REGISTRY_ACTOR" --password-stdin --authfile "$auth_file"';
const CLEANUP = `      - name: Remove the registry credentials
        if: always()
        run: rm -rf "\${RUNNER_TEMP}/ghcr-docker"`;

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
  return starts.map((start, index) => lines.slice(start, starts[index + 1] ?? lines.length).join("\n"));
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
  const block = [lines[start]];
  for (const line of lines.slice(start + 1)) {
    if (!/^ {6}\S/u.test(line)) {
      break;
    }
    block.push(line);
  }
  return block.join("\n");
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
}

test("the e2e job runs the three suites against the built containers before it saves the images", () => {
  const steps = stepsOf("e2e");
  /** @type {(needle: string) => number} */
  const at = (needle) => steps.findIndex((step) => step.includes(needle));
  const ose = at("ose-www-be-e2e:test:e2e");
  const ayoBackend = at("ayokoding-www-be-e2e:test:e2e");
  const ayoFrontend = at("ayokoding-www-fe-e2e:test:e2e");
  const save = at("podman save");
  const upload = at("actions/upload-artifact@");
  const oseStep = steps[ose] ?? "";
  const ayoBackendStep = steps[ayoBackend] ?? "";
  const ayoFrontendStep = steps[ayoFrontend] ?? "";
  assert.ok(ose >= 0 && ayoBackend >= 0 && ayoFrontend >= 0, "all three suites must run");
  assert.ok(ose < save && ayoBackend < save && ayoFrontend < save, "every suite must pass before the save step");
  assert.ok(save < upload, "the save step must come before the upload");
  assert.ok(oseStep.includes("OSE_WEB_RELEASE_GATE=1"), "the OSE suite runs in release-gate mode");
  assert.ok(oseStep.includes("WEB_BASE_URL=http://127.0.0.1:3310"), "the OSE suite targets its container");
  assert.ok(
    ayoBackendStep.includes("BASE_URL=http://127.0.0.1:3302"),
    "the AyoKoding backend suite targets its container",
  );
  assert.ok(
    ayoFrontendStep.includes("BASE_URL=http://127.0.0.1:3302"),
    "the AyoKoding frontend suite targets its container",
  );
  for (const step of [oseStep, ayoBackendStep, ayoFrontendStep]) {
    assert.ok(
      step.includes("./hippo run --class ephemeral --resource-tier heavy --disk-path . -- "),
      "each suite runs under the HIPPO wrapper with the heavy resource tier the workflow uses",
    );
  }
});

test("the e2e job builds each reviewed Dockerfile once, with the exact argv and the commit-SHA tag", () => {
  const text = jobText("e2e");
  for (const app of APPS) {
    const build = `            podman build --layers --format docker -f ${app.dockerfile} \\\n`;
    const tag = `            -t ghcr.io/wahidyankf/${app.name}:${SHA} \\\n`;
    assert.equal(occurrences(text, build), 1, app.dockerfile);
    assert.equal(occurrences(text, tag), 1, app.name);
  }
  assert.equal(occurrences(source(), "podman build"), APPS.length, "one build per reviewed image in the whole file");
});

test("only the publish job pushes and signs; only verify reads the registry back", () => {
  assert.equal(occurrences(jobText("e2e"), "podman login"), 0, "e2e never logs in");
  assert.equal(occurrences(jobText("e2e"), "podman push"), 0, "e2e never pushes");
  assert.equal(occurrences(jobText("e2e"), "id-token"), 0, "e2e holds no OIDC token");
  assert.equal(occurrences(jobText("publish"), "podman build"), 0, "publish never builds");
  assert.equal(occurrences(jobText("publish"), "podman login"), 1, "publish logs in once");
  assert.equal(occurrences(jobText("publish"), "podman push"), APPS.length, "publish pushes each image once");
  assert.equal(
    occurrences(jobText("publish"), `" sign --yes "ghcr.io/wahidyankf/`),
    APPS.length,
    "publish signs each image once",
  );
  assert.equal(occurrences(jobText("verify"), "podman build"), 0, "verify never builds");
  assert.equal(occurrences(jobText("verify"), "podman push"), 0, "verify never pushes");
  assert.equal(occurrences(jobText("verify"), " sign --yes"), 0, "verify never signs");
  assert.equal(occurrences(jobText("verify"), "podman login"), 1, "verify logs in once");
  assert.equal(
    occurrences(jobText("verify"), "podman manifest inspect"),
    APPS.length,
    "verify inspects each commit tag",
  );
  assert.equal(
    occurrences(jobText("verify"), " verify --certificate-identity"),
    1,
    "verify checks each signature in one loop",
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
  assert.equal(occurrences(jobText("publish"), `REGISTRY_TOKEN: \${{ github.token }}`), 1);
  assert.equal(occurrences(jobText("verify"), `REGISTRY_TOKEN: \${{ secrets.GHCR_READ_TOKEN }}`), 1);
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
  assert.deepEqual(new Set(names), new Set(APPS.map((app) => app.name)));
});

test("cosign is pinned to one version and one SHA-256, checked before it runs, and downloaded only twice", () => {
  const text = source();
  assert.equal(occurrences(text, `COSIGN_VERSION: "${COSIGN_VERSION}"`), COSIGN_INSTALLS);
  assert.equal(occurrences(text, `COSIGN_SHA256: "${COSIGN_SHA256}"`), COSIGN_INSTALLS);
  assert.equal(occurrences(text, `releases/download/v\${COSIGN_VERSION}/cosign-linux-amd64`), COSIGN_INSTALLS);
  assert.equal(occurrences(text, "sha256sum --check --strict"), COSIGN_INSTALLS);
  assert.equal(occurrences(text, "curl -fsSL"), COSIGN_INSTALLS, "curl appears only in the two cosign installs");
});

test("each digest is signed keylessly, and each signature is verified against this workflow identity", () => {
  const text = source();
  assert.equal(occurrences(jobText("publish"), `"$RUNNER_TEMP/cosign" sign --yes`), APPS.length);
  assert.equal(occurrences(text, `--certificate-identity "${IDENTITY}"`), 1);
  assert.equal(occurrences(text, `--certificate-oidc-issuer "${ISSUER}"`), 1);
  assert.equal(occurrences(jobText("verify"), `--certificate-identity "${IDENTITY}"`), 1);
});

test("the publish outputs carry the pushed digests, and verify reads them from needs", () => {
  const publish = jobText("publish");
  const verify = jobText("verify");
  assert.ok(publish.includes(`ose-www-digest: \${{ steps.push.outputs.ose-www-digest }}`));
  assert.ok(publish.includes(`ayokoding-www-digest: \${{ steps.push.outputs.ayokoding-www-digest }}`));
  assert.ok(verify.includes(`\${{ needs.publish.outputs.ose-www-digest }}`));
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
    const trimmed = (match.groups?.comment ?? "").trim();
    if (ref.startsWith("./")) {
      assert.ok(LOCAL_ACTIONS.has(ref), ref);
      continue;
    }
    const [name = "", sha = ""] = ref.split("@");
    assert.ok(Object.hasOwn(ACTIONS, name), `unreviewed action ${name}`);
    assert.deepEqual([sha, trimmed], ACTIONS[name], name);
  }
});

test("the workflow uses no Docker action, no Docker command and no Buildx", () => {
  const text = source().replaceAll("--format docker", "");
  assert.doesNotMatch(text, /uses: docker\//u);
  assert.doesNotMatch(text, /(?:^|[\s;&|(`$])docker(?:\s|$)/mu);
  assert.doesNotMatch(text, /buildx/iu);
});

test("no probe image is built or published from this workflow", () => {
  assert.doesNotMatch(source(), /probe/iu);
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
