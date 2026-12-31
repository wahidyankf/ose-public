// Contract for the Podman setup action and the remaining image-publication path. scripts/ imports no YAML parser, so these
// are text assertions in the style of workflow-container-lookup.test.mjs. They check the reviewed runner-tuple pin row,
// the rootless and explicit-provider assertions, the absence of Docker actions, Docker commands and Buildx, and the
// podman login/build/push argv. Triggers, permissions, GHCR image names, tags and caller image inputs are compared with
// the constants below, not with git, so the test needs no origin/main in the checkout.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import nodePath from "node:path";
import test from "node:test";

const REPO = nodePath.resolve(import.meta.dirname, "..");
const ACTION = ".github/actions/setup-podman/action.yml";
const REUSABLE = ".github/workflows/_reusable-be-build-deploy.yml";
const WORKFLOWS = readdirSync(nodePath.join(REPO, ".github/workflows"))
  .filter((name) => name.endsWith(".yml"))
  .map((name) => `.github/workflows/${name}`);
const PODMAN_FILES = [ACTION, ...WORKFLOWS];
// A new image-publishing route must restore reviewed trigger, tag and credential contracts below.
const PUBLISH_ROUTE =
  /(?:^|[\s;&|(`$])(?:podman|docker|buildah)\s+(?:login|build|push)\b|\bghcr\.io\b|uses:\s*docker\/(?:build-push-action|login-action)/mu;
const CONTAINER_WORKFLOW = ".github/workflows/container-images.yml";
// The reviewed route tags each build with its commit SHA only.
const TAGS_PER_BUILD = 1;
// The three jobs that install Podman: e2e, publish and verify.
const PODMAN_JOBS = 3;
// The three reviewed app images are published: ose-www, ayokoding-www and ose-probe.
const REVIEWED_APP_BUILDS = 3;
// The workflow passes --build-arg three times: the test-only fixture build and the two OSE Platform builds.
const BUILD_ARG_FLAGS = 3;
// The one test-only image: the OSE Platform built from the same Dockerfile with only CONTENT_SOURCE changed to the e2e
// fixture corpus. The e2e suites run against it. It is tagged localhost, is never pushed, signed, or saved, and so names
// no GHCR repository.
const TEST_ONLY_TAG = "localhost/ose-www-fixtures";
const TEST_ONLY_BUILDS = 1;
const IMAGE_BUILDS = REVIEWED_APP_BUILDS + TEST_ONLY_BUILDS;
const TEST_ONLY_BUILD =
  /^[ \t]*podman build --layers --format docker -f apps\/ose-www\/Dockerfile \\\n[ \t]*--build-arg CONTENT_SOURCE=apps\/ose-www\/tests\/e2e-fixtures\/content \\\n[ \t]*--build-arg OSE_WEB_REVISION=\$\{\{ github\.sha \}\} \\\n[ \t]*-t localhost\/ose-www-fixtures:\$\{\{ github\.sha \}\} \\$/mu;
const NON_PRODUCT = ".github/workflows/non-product-full-quality.yml";
const PODMAN_STEP = "      - uses: ./.github/actions/setup-podman";
const ASSERT_STEP = "Assert the rootless engine and the explicit provider";
const CAPABILITY_STEP = "Assert cgroup v2, netavark DNS and overlay storage before consumer workloads run";

// Pins the pre-migration externally visible contract (names, tags, triggers, permissions), captured once from origin/main.
/** @type {Record<string, string>} */
const PINNED_ON = {
  [CONTAINER_WORKFLOW]: `on:
  push:
    branches:
      - main`,
  [REUSABLE]: `on:
  workflow_call:
    inputs:
      be-project:
        required: true
        type: string
      image-name:
        required: true
        type: string
      environment:
        required: false
        type: string
        default: ""`,
};
/** @type {Record<string, string>} */
const PINNED_PERMISSIONS = {
  [REUSABLE]: `permissions:
  contents: read
  packages: write`,
  [CONTAINER_WORKFLOW]: `permissions:
  contents: read`,
};
/** @type {Record<string, readonly string[]>} */
const PINNED_TAGS = {
  [CONTAINER_WORKFLOW]: [
    `ghcr.io/wahidyankf/ayokoding-www:\${{ github.sha }}`,
    `ghcr.io/wahidyankf/ose-www:\${{ github.sha }}`,
    `ghcr.io/wahidyankf/ose-probe:\${{ github.sha }}`,
  ],
  [REUSABLE]: [`\${{ inputs.image-name }}:latest`, `\${{ inputs.image-name }}:\${{ github.sha }}`],
};

const LOGIN_LINE =
  /^[ \t]*printf '%s' "\$REGISTRY_TOKEN" \| podman login ghcr\.io --username "\$REGISTRY_ACTOR" --password-stdin --authfile "\$auth_file"$/u;
const BUILD_LINE = /^[ \t]*podman build --layers --format docker -f apps\/.+\/Dockerfile \\$/u;
const CLEANUP = /if: always\(\)\n[ \t]+run: rm -rf "\$\{RUNNER_TEMP\}\/ghcr-docker"/gu;
const IMAGE_TAG = /(?:ghcr\.io\/[\w./-]+|\$\{\{ inputs\.image-name \}\}):(?:latest|\$\{\{ github\.sha \}\})/gu;
const DOCKER_COMMAND = /(?:^|[\s;&|(`$])docker(?:\s|$)/u;

/**
 * @param {string} path
 * @returns {string}
 */
function read(path) {
  return readFileSync(nodePath.join(REPO, path), "utf8");
}

const PUBLISH_FILES = WORKFLOWS.filter((path) => PUBLISH_ROUTE.test(read(path)));

// The top-level block for `key`: its header line plus every following indented or blank line.
/**
 * @param {string} text
 * @param {string} key
 * @returns {string}
 */
function topLevelBlock(text, key) {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line === `${key}:` || line.startsWith(`${key}: `));
  assert.notEqual(start, -1, `no top-level ${key}: block`);
  const header = lines[start];
  assert.ok(header !== undefined, `no top-level ${key}: block`);
  const block = [header];
  for (const line of lines.slice(start + 1)) {
    if (line !== "" && !/^\s/u.test(line)) {
      break;
    }
    block.push(line);
  }
  return block.join("\n").trimEnd();
}

/**
 * @param {string} text
 * @returns {string[]}
 */
function commandLines(text) {
  return text.split("\n").filter((line) => !/^\s*#/u.test(line));
}

/**
 * @param {string} text
 * @returns {string[]}
 */
function dockerCommands(text) {
  return commandLines(text)
    .map((line) => line.replaceAll(/--format\s+docker\b/gu, ""))
    .filter((line) => DOCKER_COMMAND.test(line));
}

/**
 * @param {string} text
 * @returns {string[]}
 */
function imageTags(text) {
  return [...text.matchAll(IMAGE_TAG)].map((match) => match[0]).toSorted();
}

// The lines of one job under the top-level jobs: map: its header line plus every following line up to the next job.
/**
 * @param {string} text
 * @param {string} job
 * @returns {string[]}
 */
function jobLines(text, job) {
  const lines = text.split("\n");
  const start = lines.indexOf(`  ${job}:`);
  assert.notEqual(start, -1, `no job ${job}`);
  const block = [];
  for (const line of lines.slice(start + 1)) {
    if (/^ {2}\S/u.test(line) || (line !== "" && !/^\s/u.test(line))) {
      break;
    }
    block.push(line);
  }
  return block;
}

// The steps of the composite action: each `    - name:` line opens one step, which runs to the next such line.
/**
 * @param {string} text
 * @returns {{name: string, body: string}[]}
 */
function actionSteps(text) {
  const lines = text.split("\n");
  const prefix = "    - name: ";
  const starts = lines.flatMap((line, index) =>
    line.startsWith(prefix) ? [{ index, name: line.slice(prefix.length) }] : [],
  );
  return starts.map((start, index) => ({
    name: start.name,
    body: lines.slice(start.index, starts[index + 1]?.index ?? lines.length).join("\n"),
  }));
}

function capabilityStepBody() {
  const step = actionSteps(read(ACTION)).find((candidate) => candidate.name === CAPABILITY_STEP);
  assert.ok(step, `setup-podman lacks the step named: ${CAPABILITY_STEP}`);
  return step.body;
}

/**
 * @param {RegExpMatchArray} match
 * @returns {string}
 */
function readTag(match) {
  const tag = match.groups?.tag;
  assert.ok(tag !== undefined, "the publication regex must capture a tag");
  return tag;
}

test("setup-podman pins one reviewed Podman row for ubuntu/resolute/amd64 and refuses every other tuple", () => {
  const action = read(ACTION);
  assert.match(action, /ubuntu\/resolute\/amd64\)\n(?:[ \t]*#[^\n]*\n)*[ \t]+podman_pin="[^"]+"/u);
  assert.equal(action.match(/podman_pin="/gu)?.length ?? 0, 1, "exactly one reviewed pin row");
  assert.match(action, /\*\)\n\s+echo "::error::No reviewed Podman pin for runner tuple/u);
});

test("setup-podman asserts a rootless engine and the explicit podman-compose 1.6.0 provider", () => {
  const action = read(ACTION);
  for (const needle of [
    "podman info --format json | jq -e '.host.security.rootless == true'",
    'grep -Fxq "podman-compose version 1.6.0" <<< "$version"',
    'test "$PODMAN_COMPOSE_PROVIDER" = "$(command -v podman-compose)"',
    'echo "PODMAN_COMPOSE_PROVIDER=$(command -v podman-compose)" >> "$GITHUB_ENV"',
    'pipx install --python "$(command -v python3)" podman-compose==1.6.0',
  ]) {
    assert.ok(action.includes(needle), `setup-podman lacks: ${needle}`);
  }
});

test("setup-podman checks the Ubuntu candidate, its archive origin and the installed Podman against the pin", () => {
  const action = read(ACTION);
  for (const needle of [
    'if [ "$candidate" != "$PODMAN_PIN" ]',
    `grep -Eq "\${VERSION_CODENAME}/universe \${arch}(v[0-9])? Packages" <<< "$origins"`,
    'if [ "$installed" != "$PODMAN_PIN" ]',
  ]) {
    assert.ok(action.includes(needle), `setup-podman lacks: ${needle}`);
  }
});

test("the publication guard detects direct commands, registry references and publishing actions", () => {
  for (const route of [
    "podman login ghcr.io",
    "podman build -t example .",
    "podman push example",
    ["docker", "push example"].join(" "),
    "buildah build .",
    "echo ghcr.io/example",
    "uses: docker/build-push-action@v1",
    "uses: docker/login-action@v1",
  ]) {
    assert.match(route, PUBLISH_ROUTE, route);
  }
  assert.doesNotMatch("pnpm exec nx run ts-web-ui:storybook:build", PUBLISH_ROUTE);
});

test("retired backend image publishing stays absent until a new route is reviewed", () => {
  assert.equal(existsSync(nodePath.join(REPO, REUSABLE)), false);
  assert.deepEqual(
    PUBLISH_FILES,
    [CONTAINER_WORKFLOW],
    "a new image-publishing route needs reviewed trigger, tag and credential contracts",
  );
  for (const path of WORKFLOWS) {
    assert.doesNotMatch(read(path), /_reusable-be-build-deploy\.yml|publish-images\.yml/u, path);
  }
});

test(`${CONTAINER_WORKFLOW} names the test-only image exactly three times: build, secret scan and run`, () => {
  const text = read(CONTAINER_WORKFLOW);
  const references = 3;
  assert.equal(
    text.split(TEST_ONLY_TAG).length - 1,
    references,
    "the fixture image is built, scanned and run, and never saved, tagged or pushed",
  );
});

test(`${CONTAINER_WORKFLOW} passes --build-arg three times: the fixture content, and the built commit to both OSE Platform builds`, () => {
  assert.equal(
    read(CONTAINER_WORKFLOW).split("--build-arg").length - 1,
    BUILD_ARG_FLAGS,
    "only the test-only build changes CONTENT_SOURCE, and both OSE Platform builds pass the built commit",
  );
});

for (const path of PODMAN_FILES) {
  test(`${path} uses no Docker action, no docker command and no Buildx`, () => {
    const text = read(path);
    assert.deepEqual(
      text.split("\n").filter((line) => /uses:\s*docker\//u.test(line)),
      [],
      "Docker actions must not be used",
    );
    assert.deepEqual(dockerCommands(text), [], "docker command lines must not remain");
    assert.deepEqual(
      commandLines(text).filter((line) => /buildx/iu.test(line)),
      [],
      "Buildx must not be used",
    );
  });
}

for (const path of PUBLISH_FILES) {
  test(`${path} logs in only with --password-stdin and an ephemeral auth file, and removes that file`, () => {
    const text = read(path);
    const logins = commandLines(text).filter((line) => line.includes("podman login"));
    assert.ok(logins.length > 0, "at least one podman login step");
    assert.equal(
      logins.filter((line) => LOGIN_LINE.test(line)).length,
      logins.length,
      "every login must pipe the token to --password-stdin with --authfile",
    );
    assert.doesNotMatch(text, /podman login[^\n]*--password(?!-stdin)/u, "no login may pass the password as argv");
    assert.equal(
      text.match(CLEANUP)?.length ?? 0,
      logins.length,
      "each login job removes its auth file under if: always()",
    );
    assert.equal(
      text.match(/uses: \.\/\.github\/actions\/setup-podman$/gmu)?.length ?? 0,
      PODMAN_JOBS,
      "each of the three jobs (e2e, publish, verify) installs Podman through the setup action",
    );
  });

  test(`${path} builds with podman build --layers --format docker and pushes every tag it builds`, () => {
    const text = read(path);
    const builds = commandLines(text).filter((line) => line.includes("podman build"));
    assert.equal(
      builds.filter((line) => BUILD_LINE.test(line)).length,
      builds.length,
      "every build must use the exact podman build argv",
    );
    assert.equal(builds.length, IMAGE_BUILDS, "three reviewed app images, and one test-only fixture image");
    assert.equal(
      [...text.matchAll(new RegExp(TEST_ONLY_BUILD.source, "gmu"))].length,
      TEST_ONLY_BUILDS,
      "the test-only build differs from the reviewed one only in CONTENT_SOURCE",
    );
    const tags = [...text.matchAll(/^[ \t]*-t (?<tag>.+?) \\$/gmu)].map((match) => readTag(match));
    const testOnly = tags.filter((tag) => tag.startsWith(`${TEST_ONLY_TAG}:`));
    const published = tags.filter((tag) => !testOnly.includes(tag)).toSorted();
    const pushes = [
      ...text.matchAll(/^[ \t]*podman push --authfile "\$auth_file" --digestfile "[^"]+" (?<tag>.+?)[ \t]*$/gmu),
    ]
      .map((match) => readTag(match))
      .toSorted();
    assert.equal(tags.length, TAGS_PER_BUILD * builds.length, "each build tags its commit SHA only");
    assert.equal(testOnly.length, TEST_ONLY_BUILDS, "the test-only build is tagged once");
    assert.deepEqual(pushes, published, "each published tag is pushed once with the auth file");
    assert.doesNotMatch(
      text,
      new RegExp(`podman (?:push|save)[^\\n]*${TEST_ONLY_TAG}`, "u"),
      "the test-only image is never pushed or saved",
    );
  });
}

for (const path of PUBLISH_FILES) {
  test(`${path} keeps the pinned triggers and permissions`, () => {
    const text = read(path);
    assert.equal(topLevelBlock(text, "on"), PINNED_ON[path], "triggers changed");
    assert.equal(topLevelBlock(text, "permissions"), PINNED_PERMISSIONS[path], "permissions changed");
  });

  test(`${path} keeps the pinned GHCR image names and tags`, () => {
    const tags = PINNED_TAGS[path];
    assert.ok(tags, `no reviewed tags for ${path}`);
    assert.deepEqual([...new Set(imageTags(read(path)))], tags.toSorted());
  });
}

test(`${NON_PRODUCT} installs Podman once in the e2e job before the test:e2e run, and not in integration`, () => {
  const text = read(NON_PRODUCT);
  const e2e = jobLines(text, "e2e");
  assert.equal(
    e2e.filter((line) => line === PODMAN_STEP).length,
    1,
    "the e2e job must install Podman through the setup action exactly once, so the e2e container adapters find podman-compose",
  );
  const run = e2e.findIndex((line) => /nx run-many -t test:e2e\b/u.test(line));
  assert.notEqual(run, -1, "the e2e job must run nx run-many -t test:e2e");
  assert.ok(
    e2e.indexOf(PODMAN_STEP) < run,
    "setup-podman must come before the first step that runs nx run-many -t test:e2e",
  );
  assert.ok(
    !jobLines(text, "integration").includes(PODMAN_STEP),
    "the integration job must not install Podman: its adapter uses a fake container CLI",
  );
});

test("setup-podman adds one capability step as the last step, after the rootless and provider assertion", () => {
  const names = actionSteps(read(ACTION)).map((step) => step.name);
  assert.equal(names.filter((name) => name === CAPABILITY_STEP).length, 1, "exactly one capability step");
  assert.notEqual(names.indexOf(ASSERT_STEP), -1, "the rootless and provider assertion step must remain");
  assert.ok(
    names.indexOf(CAPABILITY_STEP) > names.indexOf(ASSERT_STEP),
    "the capability step must come after the rootless and provider assertion",
  );
  assert.equal(names.at(-1), CAPABILITY_STEP, "the capability step must be the last step");
});

test("the setup-podman capability step reads podman info once and parses it with jq", () => {
  const body = capabilityStepBody();
  assert.ok(body.includes('info="$(podman info --format json)"'), "podman info is read once");
  assert.ok(body.includes('<<< "$info"'), "jq parses the captured podman info");
});

test("the setup-podman capability step requires cgroup v2 with the cpu, memory and pids controllers", () => {
  const body = capabilityStepBody();
  assert.ok(body.includes('.host.cgroupVersion == "v2"'), "cgroup v2 check missing");
  assert.ok(
    body.includes('.host.cgroupControllers | contains(["cpu", "memory", "pids"])'),
    "cpu, memory, pids check missing",
  );
});

test("the setup-podman capability step requires the netavark backend with an aardvark-dns path", () => {
  const body = capabilityStepBody();
  assert.ok(body.includes('.host.networkBackend == "netavark"'), "netavark check missing");
  assert.ok(body.includes(".host.networkBackendInfo.dns.path"), "aardvark-dns path check missing");
  assert.ok(body.includes('test("(^|/)aardvark-dns$")'), "aardvark-dns basename check missing");
});

test("the setup-podman capability step requires overlay storage", () => {
  assert.ok(capabilityStepBody().includes('.store.graphDriverName == "overlay"'), "overlay check missing");
});

test("the setup-podman capability step fails with an ::error:: message and pulls nothing from the network", () => {
  const body = capabilityStepBody();
  assert.match(body, /echo "::error::[^\n]*" >&2\n\s+exit 1/u, "each failed check must emit ::error:: and exit 1");
  assert.doesNotMatch(body, /podman (?:pull|run)|\bcurl\b|\bwget\b|apt-get|\bdocker\b/u);
});
