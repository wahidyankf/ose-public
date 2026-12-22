import { env as inheritedEnvironment } from "node:process";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
  mkdirSync,
  symlinkSync,
  lstatSync,
  renameSync,
  unlinkSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

const ARCHIVE_BUFFER_BYTES = 1_073_741_824;
const SHA256_HEX_LENGTH = 64;
const root = path.resolve(import.meta.dirname, "..");

await test("the managed CI Node retirement handles npm, recovery, and untrusted paths", () => {
  const result = spawnSync("python3", ["-I", "-B", "scripts/test-ci-node-npm.py"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
});

// Node provisioning is checked per job over the parsed YAML of every workflow and composite action.
/** @type {string[]} */
const setupStep = [
  "      - uses: jdx/mise-action@138657d3802327733c2c415677eb495ff96a46ca # v5.6.0",
  "        with:",
  "          install_args: node pnpm",
];
/** @type {[string, string]} */
const retireStep = [
  "      - name: Retire bundled npm from managed Node",
  '        run: python3 -I -B scripts/retire-ci-node-npm.py "$(command -v mise)"',
];
/** @type {string[]} */
const installStep = ["      - run: pnpm install --frozen-lockfile --ignore-scripts"];

/**
 * @param {string} key
 * @returns {string[]}
 */
function retireWith(key) {
  return [retireStep[0], `        ${key}`, retireStep[1]];
}

/**
 * @param {string} name
 * @param {string[][]} steps
 * @returns {string}
 */
function jobText(name, ...steps) {
  return [`  ${name}:`, "    runs-on: ubuntu-latest", "    steps:", ...steps.flat()].join("\n");
}

/**
 * @param {string[]} jobs
 * @returns {string}
 */
function workflowText(...jobs) {
  return `name: Test\non: push\njobs:\n${jobs.join("\n")}\n`;
}

/**
 * @param {string[]} lines
 * @returns {string}
 */
function compositeText(...lines) {
  return `${lines.join("\n")}\n`;
}

/**
 * @param {(relative: string, text: string) => { status: number | null, stderr: string }} runChecker
 * @param {string} file
 * @param {[string, string, number][]} cases
 * @returns {string[]}
 */
function provisioningMismatches(runChecker, file, cases) {
  const errors = [];
  for (const [label, text, expected] of cases) {
    const result = runChecker(file, text);
    if (result.status !== expected || (expected === 1 && !/rule 4:/u.test(result.stderr))) {
      errors.push(`${label}: expected ${expected}, got ${result.status}: ${result.stderr}`);
    }
  }
  return errors;
}

/**
 * @param {(relative: string, text: string) => { status: number | null, stderr: string }} runChecker
 */
function assertNodeProvisioning(runChecker) {
  /** @type {[string, string, number][]} */
  const nodeCases = [
    ["the retired shape", workflowText(jobText("test", setupStep, retireStep, installStep)), 0],
    [
      "two jobs, each retired",
      workflowText(jobText("a", setupStep, retireStep, installStep), jobText("b", setupStep, retireStep, installStep)),
      0,
    ],
    [
      "a commented mise action",
      workflowText(jobText("test", ["      # - uses: jdx/mise-action@1234"], installStep)),
      0,
    ],
    [
      "a mise action for pnpm alone",
      workflowText(
        jobText(
          "test",
          ["      - uses: jdx/mise-action@1234", "        with:", "          install_args: pnpm"],
          installStep,
        ),
      ),
      0,
    ],
    ["a mise run for pnpm alone", workflowText(jobText("test", ["      - run: mise install pnpm"], installStep)), 0],
    [
      "a mise run for node, retired",
      workflowText(jobText("test", ["      - run: mise install node"], retireStep, installStep)),
      0,
    ],
    ["the setup without retirement", workflowText(jobText("test", setupStep, installStep)), 1],
    [
      "a setup at the end of one job, retirement in the next",
      workflowText(jobText("a", setupStep), jobText("b", retireStep, installStep)),
      1,
    ],
    [
      "an if: with a space before the colon",
      workflowText(jobText("test", setupStep, retireWith("if : always()"), installStep)),
      1,
    ],
    ["a quoted if key", workflowText(jobText("test", setupStep, retireWith('"if": always()'), installStep)), 1],
    [
      "continue-on-error with a space before the colon",
      workflowText(jobText("test", setupStep, retireWith("continue-on-error : true"), installStep)),
      1,
    ],
    [
      "working-directory on the retirement",
      workflowText(jobText("test", setupStep, retireWith("working-directory: sub"), installStep)),
      1,
    ],
    [
      "a trailing command on the retirement",
      workflowText(
        jobText(
          "test",
          setupStep,
          [retireStep[0], '        run: python3 -I -B scripts/retire-ci-node-npm.py "$(command -v mise)" || true'],
          installStep,
        ),
      ),
      1,
    ],
    ["the install before the retirement", workflowText(jobText("test", setupStep, installStep, retireStep)), 1],
    [
      "an install without --frozen-lockfile",
      workflowText(jobText("test", setupStep, retireStep, ["      - run: pnpm install --ignore-scripts"])),
      1,
    ],
    [
      "npm ci joined to the frozen install",
      workflowText(jobText("test", setupStep, retireStep, ["      - run: npm ci && pnpm install --frozen-lockfile"])),
      1,
    ],
    [
      "a later npm install step",
      workflowText(jobText("test", setupStep, retireStep, installStep, ["      - run: npm install"])),
      1,
    ],
    [
      "a later unfrozen pnpm install in another job",
      workflowText(jobText("a", setupStep, retireStep, installStep), jobText("b", ["      - run: pnpm install"])),
      1,
    ],
    [
      "a mise run for node without retirement",
      workflowText(jobText("test", ["      - run: mise install node"], installStep)),
      1,
    ],
    [
      "a mise use for node without retirement",
      workflowText(jobText("test", ["      - run: mise use --global node@24"], installStep)),
      1,
    ],
    [
      "a bare mise install without retirement",
      workflowText(jobText("test", ["      - run: mise install"], installStep)),
      1,
    ],
    [
      "a mise action without install_args",
      workflowText(jobText("test", ["      - uses: jdx/mise-action@1234"], installStep)),
      1,
    ],
    [
      "a setup-node step without retirement",
      workflowText(jobText("test", ["      - uses: actions/setup-node@v4"], installStep)),
      1,
    ],
    [
      "a frozen install two steps after retirement",
      workflowText(jobText("test", setupStep, retireStep, ["      - run: echo ready"], installStep)),
      1,
    ],
    [
      "a mise action with only flags in install_args",
      workflowText(
        jobText(
          "test",
          [
            "      - uses: jdx/mise-action@1234",
            "        with:",
            "          install_args: --yes -y --verbose --jobs=2",
          ],
          installStep,
        ),
      ),
      1,
    ],
    [
      "a mise action naming nodejs",
      workflowText(
        jobText(
          "test",
          ["      - uses: jdx/mise-action@1234", "        with:", "          install_args: nodejs pnpm"],
          installStep,
        ),
      ),
      1,
    ],
    [
      "a mise action naming core:node",
      workflowText(
        jobText(
          "test",
          ["      - uses: jdx/mise-action@1234", "        with:", "          install_args: core:node"],
          installStep,
        ),
      ),
      1,
    ],
    [
      "a mise action with an expression in install_args",
      workflowText(
        jobText(
          "test",
          ["      - uses: jdx/mise-action@1234", "        with:", `          install_args: '\${{ matrix.tools }}'`],
          installStep,
        ),
      ),
      1,
    ],
    [
      "a mise run with a flag value read as a tool",
      workflowText(jobText("test", ["      - run: mise install --jobs 4"], installStep)),
      1,
    ],
    [
      "a mise run with a variable tool",
      workflowText(jobText("test", ['      - run: mise install "$TOOLS"'], installStep)),
      1,
    ],
    ["a mise use naming nodejs", workflowText(jobText("test", ["      - run: mise use nodejs@24"], installStep)), 1],
    [
      "a mise run with a global flag before install",
      workflowText(jobText("test", ["      - run: mise -y install"], installStep)),
      1,
    ],
    [
      "a mise run with a global option taking a value",
      workflowText(jobText("test", ["      - run: mise --cd web install node"], installStep)),
      1,
    ],
    [
      "a mise install of a boolean flag and pnpm",
      workflowText(jobText("test", ["      - run: mise install --yes pnpm"], installStep)),
      0,
    ],
    ["a mise use of a pinned pnpm", workflowText(jobText("test", ["      - run: mise use pnpm@9"], installStep)), 0],
    [
      "a mise exec of a pnpm install after a retired job",
      workflowText(
        jobText("test", setupStep, retireStep, installStep, [
          "      - run: mise exec -- pnpm install --frozen-lockfile",
        ]),
      ),
      0,
    ],
    [
      "a mise exec of a pnpm exec install after a retired job",
      workflowText(
        jobText("test", setupStep, retireStep, installStep, [
          "      - run: mise exec -- pnpm exec playwright install --with-deps chromium",
        ]),
      ),
      0,
    ],
    [
      "a mise run of a task named install after a retired job",
      workflowText(jobText("test", setupStep, retireStep, installStep, ["      - run: mise run install"])),
      0,
    ],
    [
      "a mise exec after a global option taking a value",
      workflowText(
        jobText("test", setupStep, retireStep, installStep, [
          "      - run: mise -j 4 exec -- pnpm install --frozen-lockfile",
        ]),
      ),
      0,
    ],
  ];
  assert.deepEqual(provisioningMismatches(runChecker, ".github/workflows/fixture.yml", nodeCases), []);
  /** @type {[string, string, number][]} */
  const compositeCases = [
    [
      "a composite setup with retirement",
      compositeText(
        "runs:",
        "  using: composite",
        "  steps:",
        "    - uses: jdx/mise-action@1234",
        "    - name: Retire bundled npm from managed Node",
        '      run: python3 -I -B scripts/retire-ci-node-npm.py "$(command -v mise)"',
        "      shell: bash",
        "    - run: pnpm install --frozen-lockfile",
        "      shell: bash",
      ),
      0,
    ],
    [
      "a composite setup without retirement",
      compositeText(
        "runs:",
        "  using: composite",
        "  steps:",
        "    - uses: jdx/mise-action@1234",
        "    - run: pnpm install --frozen-lockfile",
        "      shell: bash",
      ),
      1,
    ],
  ];
  runChecker(".github/workflows/fixture.yml", workflowText(jobText("test", ["      - run: echo ready"])));
  assert.deepEqual(provisioningMismatches(runChecker, ".github/actions/setup-node/action.yml", compositeCases), []);
}

/** @param {string} fixture
 * @param {NodeJS.ProcessEnv} env
 */
function assertFixture(fixture, env) {
  assert.equal(env.GIT_WORK_TREE, undefined);
  const discoveryEnv = { ...env };
  delete discoveryEnv.GIT_DIR;
  const top = execFileSync("git", ["rev-parse", "--show-toplevel"], {
    cwd: fixture,
    encoding: "utf8",
    env: discoveryEnv,
  }).trim();
  assert.equal(realpathSync(top), realpathSync(fixture));
  const gitDir = execFileSync("git", ["rev-parse", "--absolute-git-dir"], {
    cwd: fixture,
    encoding: "utf8",
    env,
  }).trim();
  assert.equal(realpathSync(gitDir), realpathSync(path.join(fixture, ".git")));
}

/**
 * @param {(body: string) => void} writeWorkflow
 * @param {string} fixture
 * @param {NodeJS.ProcessEnv} env
 */
function assertShellExecutionCases(writeWorkflow, fixture, env) {
  const shellExecutionCases = [
    ["(pnpm install)", 1],
    ["{ pnpm install; }", 1],
    ["timeout 60 pnpm install", 1],
    ["sudo timeout --signal TERM 60 pnpm install", 1],
    ["bash -c 'pnpm install'", 1],
    ["bash -c 'echo \"pnpm install\"'", 0],
    ["bash -c 'timeout 60 pnpm install'", 1],
    ["sh -c 'pnpm install --frozen-lockfile'", 0],
    ["(pnpm install --frozen-lockfile)", 0],
    ["{ pnpm install --frozen-lockfile; }", 0],
    ["timeout 60 pnpm install --frozen-lockfile", 0],
    ["echo '(pnpm install)'", 0],
    ["printf '%s' 'bash -c pnpm install'", 0],
    ["timeout --help pnpm install", 0],
    ["timeout --version pnpm install", 0],
    ["timeout --signal pnpm 60 echo install", 0],
    ["echo '{ pnpm install; }'", 0],
    ["echo 'timeout 60 pnpm install'", 0],
  ];
  const shellExecutionErrors = [];
  for (const [command, expected] of shellExecutionCases) {
    writeWorkflow(`steps:\n  - run: |\n      ${command}\n`);
    const run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], {
      cwd: fixture,
      encoding: "utf8",
      env,
    });
    if (run.status !== expected || (expected === 1 && !/rule 4:/u.test(run.stderr))) {
      shellExecutionErrors.push(`${command}: expected ${expected}, got ${run.status}: ${run.stderr}`);
    }
  }
  assert.deepEqual(shellExecutionErrors, []);
}

await test("the toolchain checker accepts supported headings and rejects class f", () => {
  const fixture = mkdtempSync(path.join(os.tmpdir(), "toolchain-test-"));
  const templates = path.join(fixture, "empty-templates");
  mkdirSync(templates);
  const env = Object.fromEntries(Object.entries(inheritedEnvironment).filter(([key]) => !key.startsWith("GIT_")));
  Object.assign(env, {
    GIT_CEILING_DIRECTORIES: path.dirname(fixture),
    GIT_CONFIG_GLOBAL: os.devNull,
    GIT_CONFIG_SYSTEM: os.devNull,
    GIT_DIR: path.join(fixture, ".git"),
  });
  try {
    const archiveEnv = { ...env };
    delete archiveEnv.GIT_DIR;
    delete archiveEnv.GIT_CEILING_DIRECTORIES;
    const archive = execFileSync("git", ["archive", "HEAD"], {
      cwd: root,
      env: archiveEnv,
      maxBuffer: ARCHIVE_BUFFER_BYTES,
    });
    execFileSync("tar", ["-xf", "-", "-C", fixture], { input: archive });
    mkdirSync(path.join(fixture, "node_modules"));
    symlinkSync(realpathSync(path.join(root, "node_modules/js-yaml")), path.join(fixture, "node_modules/js-yaml"));
    copyFileSync(
      path.join(root, "scripts/check-js-toolchain.mjs"),
      path.join(fixture, "scripts/check-js-toolchain.mjs"),
    );
    execFileSync("git", ["init", "--quiet", `--template=${templates}`, fixture], { env });
    const fixturePath = realpathSync(fixture);
    const gitPath = path.join(fixturePath, ".git");
    const rootIdentity = lstatSync(fixturePath);
    const gitIdentity = lstatSync(gitPath);
    /** @param {string[]} args */
    const guardedGit = (args) => {
      assert.equal(realpathSync(fixture), fixturePath);
      const currentRoot = lstatSync(fixturePath);
      const currentGit = lstatSync(gitPath);
      assert.ok(currentRoot.isDirectory() && currentGit.isDirectory());
      assert.equal(currentRoot.dev, rootIdentity.dev);
      assert.equal(currentRoot.ino, rootIdentity.ino);
      assert.equal(currentGit.dev, gitIdentity.dev);
      assert.equal(currentGit.ino, gitIdentity.ino);
      assertFixture(fixture, env);
      execFileSync("git", args, { cwd: fixture, env });
    };
    const other = mkdtempSync(path.join(os.tmpdir(), "toolchain-other-"));
    try {
      const otherEnv = { ...env, GIT_DIR: path.join(other, ".git") };
      execFileSync("git", ["init", "--quiet", `--template=${templates}`, other], { env: otherEnv });
      assert.throws(() => assertFixture(fixture, otherEnv));
      const otherIndex = execFileSync("git", ["ls-files", "--stage"], { cwd: other, env: otherEnv });
      renameSync(gitPath, `${gitPath}.saved`);
      try {
        symlinkSync(path.join(other, ".git"), gitPath);
        assert.throws(() => guardedGit(["add", "-A"]));
        assert.deepEqual(execFileSync("git", ["ls-files", "--stage"], { cwd: other, env: otherEnv }), otherIndex);
      } finally {
        unlinkSync(gitPath);
        renameSync(`${gitPath}.saved`, gitPath);
      }
      renameSync(fixturePath, `${fixturePath}.saved`);
      try {
        mkdirSync(fixturePath);
        assert.throws(() => guardedGit(["add", "-A"]));
        assert.deepEqual(execFileSync("git", ["ls-files", "--stage"], { cwd: other, env: otherEnv }), otherIndex);
      } finally {
        rmSync(fixturePath, { recursive: true });
        renameSync(`${fixturePath}.saved`, fixturePath);
      }
    } finally {
      rmSync(other, { force: true, recursive: true });
    }
    assertFixture(fixture, env);
    guardedGit(["add", "-A"]);
    const config = path.join(fixture, ".oxlintrc.json");
    const original = readFileSync(config, "utf8");
    for (const [letter, expected] of [
      ["a", 0],
      ["e", 0],
      ["f", 1],
    ]) {
      writeFileSync(config, `// (${letter}) regression fixture\n${original}`);
      const run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], {
        cwd: fixture,
        encoding: "utf8",
        env,
      });
      assert.equal(run.status, expected, run.stderr);
      if (letter === "f") {
        assert.match(run.stderr, /heading that is not one of the classes/u);
      }
    }
    writeFileSync(config, original);
    const action = path.join(fixture, ".github/actions/setup-node/action.yml");
    mkdirSync(path.dirname(action), { recursive: true });
    const actionOriginal =
      "runs:\n  using: composite\n  steps:\n    - run: pnpm install --frozen-lockfile\n      shell: bash\n";
    writeFileSync(action, actionOriginal);
    guardedGit(["add", ".github/actions/setup-node/action.yml"]);
    writeFileSync(action, actionOriginal.replace("pnpm install --frozen-lockfile", "pnpm install"));
    let run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 1, run.stderr);
    assert.match(run.stderr, /installs without --frozen-lockfile/u);
    for (const command of [
      '"/tmp/dir space/pnpm" install',
      "/tmp/日本語//pnpm install",
      "$HOME/bin/pnpm install",
      "/usr/bin/sudo -n pnpm install",
      "/usr/bin/env -i npm ci",
      "/usr/bin/time -p pnpm install",
      "./bin/pnpm install",
      "/usr/bin/npm ci",
      '"/usr/bin/pnpm" install',
      "/usr/bin/sudo -n /usr/bin/env -i ./bin/pnpm install",
      "sudo npm ci",
      "sudo pnpm install",
      "time -- pnpm install",
      "time -p -- npm ci",
      "time -p -p pnpm install",
      "time pnpm install",
      "set -x; sudo npm install",
      "env -i npm ci",
      "env --ignore-environment pnpm install",
      "env -u NODE_ENV pnpm install",
      "sudo CI=1 -n pnpm install",
      "sudo CI=1 -- npm ci",
      "sudo -u NAME=VALUE -n pnpm install",
      "sudo -N pnpm install",
      "sudo --no-update npm ci",
      "sudo -Nnu root pnpm install",
      "sudo -Nnuroot npm ci",
      "sudo -h host pnpm install",
      "sudo --host=host npm ci",
      "sudo -i pnpm install",
      "sudo -s npm ci",
      "sudo --login pnpm install",
      "sudo --shell npm ci",
      "sudo -ni pnpm install",
      "sudo -nu root pnpm install",
      "sudo -nuroot npm ci",
      "sudo -A npm ci",
      "sudo -B pnpm install",
      "env --default-signal pnpm install",
      "env --ignore-signal=TERM npm ci",
      "env --block-signal pnpm install",
      "env --list-signal-handling npm ci",
      "env --env0-from source pnpm install",
      "env --quoting-style=literal npm ci",
      "env --ignore-env pnpm install",
      "env --un NODE_ENV npm ci",
      "env -a custom pnpm install",
      "env --argv0=custom npm ci",
      "env -f fixture.env pnpm install",
      "sudo --shel pnpm install",
      "sudo --no-updat npm ci",
      "command -pp npm ci",
      "command -pp pnpm install",
      "command -p npm ci",
    ]) {
      writeFileSync(action, actionOriginal.replace("pnpm install --frozen-lockfile", command));
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, 1, command);
      assert.match(run.stderr, /rule 4:/u);
    }
    writeFileSync(
      action,
      `description: "Run pnpm install"\n${actionOriginal.replace("pnpm install --frozen-lockfile", "sudo pnpm install --frozen-lockfile")}`,
    );
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    writeFileSync(action, `description: "Run pnpm install"\n${actionOriginal}`);
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    const vercel = path.join(fixture, "scripts/vercel-toolchain.sh");
    const vercelOriginal =
      'test "$("$scratch/mise" exec -- node --version)" = v24.24.0\ntest "$("$scratch/mise" exec -- pnpm --version)" = 12.29.0\n';
    mkdirSync(path.dirname(vercel), { recursive: true });
    writeFileSync(vercel, vercelOriginal);
    guardedGit(["add", "scripts/vercel-toolchain.sh"]);
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    writeFileSync(vercel, vercelOriginal.replace("v24.24.0", "v24.23.0"));
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 1, "a Vercel Node.js literal that differs from .mise.toml must be rejected");
    assert.match(run.stderr, /scripts\/vercel-toolchain\.sh pins Node\.js 24\.23\.0/u);
    writeFileSync(vercel, vercelOriginal.replace("= 12.29.0", "= 12.28.0"));
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 1, "a Vercel pnpm literal that differs from packageManager must be rejected");
    writeFileSync(vercel, vercelOriginal);
    const pinDockerfile = path.join(fixture, "apps/organiclever-www/Dockerfile");
    mkdirSync(path.dirname(pinDockerfile), { recursive: true });
    writeFileSync(pinDockerfile, 'RUN pnpm_version=12.29.0; \\\n    test "$(pnpm --version)" = "$pnpm_version"\n');
    guardedGit(["add", "apps/organiclever-www/Dockerfile"]);
    writeFileSync(pinDockerfile, 'RUN pnpm_version=12.28.0; \\\n    test "$(pnpm --version)" = "$pnpm_version"\n');
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 1, "a Dockerfile pnpm literal that differs from packageManager must be rejected");
    assert.match(run.stderr, /apps\/organiclever-www\/Dockerfile pins pnpm 12\.28\.0/u);
    writeFileSync(pinDockerfile, 'RUN pnpm_version=12.29.0; \\\n    test "$(pnpm --version)" = "$pnpm_version"\n');
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    const workflow = path.join(fixture, ".github/workflows/fixture.yml");
    writeFileSync(
      workflow,
      "name: Test\non: push\nenv:\n  run: >-\n    pnpm\n    install\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo ready\n",
    );
    guardedGit(["add", ".github/workflows/fixture.yml"]);
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    /** @param {string} body */
    const writeWorkflow = (body) => {
      const indented = body
        .split("\n")
        .map((line) => (line ? `    ${line}` : line))
        .join("\n");
      writeFileSync(workflow, `name: Test\non: push\njobs:\n  test:\n    runs-on: ubuntu-latest\n${indented}`);
    };
    writeWorkflow("env:\n  node-version: harmless\nsteps:\n  - run: echo ready\n");
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    assertShellExecutionCases(writeWorkflow, fixture, env);
    assertNodeProvisioning((relative, text) => {
      writeFileSync(path.join(fixture, relative), text);
      return spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    });
    writeFileSync(action, actionOriginal);
    writeFileSync(workflow, workflowText(jobText("test", ["      - run: echo ready"])));
    const hippoRun = "./hippo run --class transactional --resource-tier standard --disk-path . --";
    for (const [command, expected] of [
      [`${hippoRun} pnpm install`, 1],
      [`${hippoRun} npm ci`, 1],
      [`${hippoRun} yarn install`, 1],
      [`${hippoRun} pnpm install --frozen-lockfile --no-frozen-lockfile`, 1],
      [`${hippoRun} pnpm install --frozen-lockfile`, 0],
      [`${hippoRun} pnpm --filter=test install --frozen-lockfile`, 0],
      [`sudo -n ${hippoRun} env CI=1 /usr/bin/pnpm install`, 1],
      [`${hippoRun} /usr/bin/time -p npm ci`, 1],
      [`${hippoRun} echo pnpm install`, 0],
      [`echo "${hippoRun} npm ci"`, 0],
      [`${hippoRun} CI=1 pnpm install`, 0],
      [`CI=1 ${hippoRun} pnpm install`, 1],
      ["hippo run -- pnpm install", 1],
      ['"/tmp/dir space/hippo" run -- npm ci', 1],
      ["./hippo --color never --output=json run -- pnpm install", 1],
      ["./hippo --color=never --output json run -- pnpm install", 1],
      ["./hippo run --tag checkout=worktree --tag scope=tests -- pnpm install", 1],
      ["./hippo run --label 'pnpm install' -- echo ready", 0],
      ["./hippo run --label='npm ci' -- echo ready", 0],
      ["./hippo run --label= -- pnpm install", 1],
      ["./hippo run --label -- pnpm install", 0],
      ["./hippo run --class -- pnpm install", 0],
      ["./hippo run --label 'run -- pnpm install'", 0],
      ["./hippo run --label 'npm ci' pnpm install", 0],
      ["./hippo run --hel -- pnpm install", 0],
      ["./hippo run --lease -- pnpm install", 0],
      ["./hippo run --unknown=flag -- pnpm install", 0],
      ["./hippo run --unknown flag -- pnpm install", 0],
      ["./hippo run -h -- pnpm install", 0],
      ["./hippo run --help -- pnpm install", 0],
      ["./hippo run --help=true -- pnpm install", 0],
      ["./hippo --help run -- pnpm install", 0],
      ["./hippo help run -- pnpm install", 0],
      ["./hippo status -- pnpm install", 0],
      ["./hippo run --help=false -- pnpm install", 1],
      ["./hippo run -h=false -- pnpm install", 1],
      ["./hippo run -- pnpm install --help --frozen-lockfile", 0],
      ["./hippo run --color never pnpm install --", 0],
      ["./hippo run --", 0],
      ["./hippo --class transactional run -- pnpm install", 1],
      ["./hippo --class=transactional run -- pnpm install", 1],
    ]) {
      writeWorkflow(`steps:\n  - run: |\n      ${command}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, expected, `${command}: ${run.stderr}`);
      if (expected === 1) {
        assert.match(run.stderr, /rule 4:/u);
      }
    }
    const hippoFlags = {
      class: "transactional",
      color: "never",
      "concurrency-env": "JOBS",
      config: "hippo.json",
      cwd: ".",
      "disk-path": ".",
      label: "install",
      "lease-max": "9000",
      "lease-min": "8000",
      "lease-owner": "fixture",
      "lease-port": "8080",
      output: "text",
      profile: "balanced",
      "reserve-cpu": "1",
      "reserve-memory-mib": "2048",
      "resource-tier": "standard",
      source: "fixture",
      tag: "checkout=worktree",
      "wait-for-admission": "30s",
    };
    for (const [flag, value] of Object.entries(hippoFlags)) {
      for (const separator of [" ", "="]) {
        const command = `./hippo run --${flag}${separator}${value} -- pnpm install`;
        writeWorkflow(`steps:\n  - run: |\n      ${command}\n`);
        run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
        assert.equal(run.status, 1, command);
        assert.match(run.stderr, /rule 4:/u);
        writeWorkflow(`steps:\n  - run: |\n      ${command} --frozen-lockfile\n`);
        run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
        assert.equal(run.status, 0, `${command}: ${run.stderr}`);
      }
    }
    writeWorkflow(
      "steps:\n  - run: |\n      ./hippo run --class transactional \\\n        --resource-tier standard --disk-path . -- pnpm install\n",
    );
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 1, run.stderr);
    assert.match(run.stderr, /rule 4:/u);
    writeWorkflow(
      "steps:\n  - run: >-\n      ./hippo run --class transactional\n      --resource-tier standard --disk-path . -- pnpm install --frozen-lockfile\n",
    );
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    writeFileSync(action, actionOriginal.replace("pnpm install --frozen-lockfile", `${hippoRun} npm ci`));
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 1, run.stderr);
    assert.match(run.stderr, /rule 4: \.github\/actions\/setup-node\/action.yml runs npm or yarn/u);
    writeFileSync(
      action,
      actionOriginal.replace("pnpm install --frozen-lockfile", `${hippoRun} pnpm install --frozen-lockfile`),
    );
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    writeFileSync(action, actionOriginal);
    writeWorkflow("steps:\n  - uses: actions/setup-node@v4\n    with:\n      node-version: 24\n");
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /rule 6/u);
    writeWorkflow("uses: example/reusable.yml\nwith:\n  node-version: 24\n");
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /rule 6/u);
    writeWorkflow(
      "steps:\n  - run: |\n      # pnpm install\n      pnpm install --frozen-lockfile\n    name: pnpm install\n",
    );
    guardedGit(["add", ".github/workflows/fixture.yml"]);
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    for (const command of ['"npm ci"', '"pnpm install"']) {
      writeWorkflow(`steps:\n  - run: ${command}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, 1, command);
    }
    for (const command of [
      "pnpm -rC . install",
      "pnpm --global-dir .generated-global install",
      "pnpm --cache-dir .generated-cache install",
      "pnpm --modules-dir .generated-modules install",
      "pnpm --virtual-store-dir .generated-store install",
      "pnpm --prefix . install",
      "pnpm --store .generated-store install",
      "pnpm --lockfile true install",
      "pnpm pm install",
      "pnpm with current install",
      "pnpm recursive pm with current install",
      "pnpm with -C . current install",
      "pnpm -rC. install",
      "pnpm -rC=. install",
      "pnpm -rF fixture install",
      "pnpm -rFfixture install",
      "pnpm -rF=fixture install",
      "pnpm --child-concurrency -1 install",
      "pnpm --hoist-pattern fixture install",
      "pnpm --local-address 127.0.0.1 install",
      "pnpm --minimum-release-age 7 install",
      "pnpm --minimum-release-age-exclude fixture install",
      "pnpm --package-import-method copy install",
      "pnpm --pm-on-fail ignore install",
      "pnpm --public-hoist-pattern fixture install",
      "pnpm --runtime-on-fail ignore install",
      "pnpm --trust-policy no-downgrade install",
      "pnpm --trust-policy-exclude fixture install",
      "pnpm --trust-policy-ignore-after 7 install",
      "pnpm --allow-unused-patches true install",
      "pnpm --dangerously-allow-all-builds false install",
      "pnpm --engine-strict TRUE install",
      "pnpm --force-legacy-deploy 0 install",
      "pnpm --hoist 1 install",
      "pnpm --link-workspace-packages false install",
      "pnpm --lockfile-include-tarball-url true install",
      "pnpm --node-experimental-package-map false install",
      "pnpm --optimistic-repeat-install true install",
      "pnpm --prefer-workspace-packages false install",
      "pnpm --save-workspace-protocol true install",
      "pnpm --shamefully-hoist false install",
      "pnpm --shared-workspace-lockfile true install",
      "pnpm --side-effects-cache false install",
      "pnpm --side-effects-cache-readonly true install",
      "pnpm --strict-peer-dependencies false install",
      "pnpm --strict-ssl true install",
      "pnpm --unsafe-perm false install",
      "pnpm --verify-store-integrity true install",
      "pnpm --virtual-store-only false install",
      "pnpm install --frozen-lockfile=0",
      "pnpm install --frozen-lockfile --frozen-lockfile=FALSE",
      "pnpm install --frozen-lockfile --no-frozen-lockfile=1",
      "pnpm install --no-frozen-lockfile=false",
      "pnpm install --frozen-lockfile --fix-lockfile",
      "pnpm --fix-lockfile install --frozen-lockfile",
      "pnpm install --fix-lockfile=true --frozen-lockfile",
      "pnpm it --frozen-lockfile --fix-lockfile",
      "pnpm it -rC. --frozen-lockfile",
      "pnpm it -rC=. --frozen-lockfile",
      "pnpm it -rFfixture --frozen-lockfile",
      "pnpm it -rF=fixture --frozen-lockfile",
      "pnpm it -rs --frozen-lockfile",
      "pnpm it --no-production --help",
      "pnpm it --if-present --help",
      "pnpm it --cache-dir --help",
      "pnpm it --minimum-release-age --help",
      "pnpm it --minimum-release-age=nope --help",
      "pnpm it --config.lockfile=maybe --help",
      "pnpm it --offline true --help",
      "pnpm it --resume-from fixture -- --help",
    ]) {
      writeWorkflow(`steps:\n  - run: |\n      ${command}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, 1, command);
    }
    for (const command of [
      "pnpm --help install",
      "pnpm it -rC . --frozen-lockfile",
      "pnpm it -rF fixture --frozen-lockfile",
      "pnpm it -s --frozen-lockfile",
      "pnpm it --resume-from fixture --help",
      "pnpm it --report-summary --help",
      "pnpm it --progress --help",
      "pnpm it --no-reverse --help",
      "pnpm it --bail --help",
      "pnpm it --verify-deps-before-run-install --help",
      "pnpm it --no-dry-run --help",
      "pnpm it --no-prod --help",
      "pnpm it --global-dir .generated-global --help",
      "pnpm it --minimum-release-age 7 --help",
      "pnpm it --engine-strict false --help",
      "pnpm it --config.lockfile=true --help",
      "pnpm it -rhC .",
      "pnpm it --prefix . --help",
      "pnpm pm with current it --help",
      "pnpm with current pm recursive it --help",
      "pnpm pm run install",
      "pnpm with current run install",
      "pnpm install --frozen-lockfile=1",
      "pnpm install --frozen-lockfile --no-frozen-lockfile --no-frozen-lockfile=false",
      "pnpm install --fix-lockfile --no-fix-lockfile --frozen-lockfile",
      "pnpm install --frozen-lockfile --prefer-frozen-lockfile=false",
      "pnpm install --frozen-lockfile --lockfile=false",
      "pnpm install --frozen-lockfile --no-lockfile",
      "pnpm it --frozen-lockfile example --fix-lockfile",
      "pnpm ci",
      "pnpm ci --no-frozen-lockfile",
      "pnpm -h install",
      "pnpm install --help",
      "pnpm i -h",
      "pnpm --version install",
      "pnpm -v install",
      "pnpm recursive --version install",
      "pnpm m -h i",
      "pnpm multi it --help",
      "pnpm -r --help install",
      "pnpm -rh install",
      "pnpm -rv install",
      "pn --help install",
      "pn -v it",
      "pnpm install other-package --help",
      "pnpm install --reporter append-only --help",
      "pnpm it --offline --help",
      "pnpm it --filter foo --help",
      "pnpm it --cpu arm64 x64 --help",
      "pnpm it --os darwin linux --help",
      "pnpm it --libc glibc musl --help",
      "pnpm it --cpu arm64 example --frozen-lockfile",
      "pnpm it -rPh",
      "pnpm it --no-bail --help",
      "pnpm it --silent --help",
      "pnpm it --config.registry=https://registry.example --help",
      "pnpm it --color=always --help",
      "pnpm it --offline=true --help",
      "pnpm install --no-frozen-lockfile=true --frozen-lockfile",
      "pnpm it --frozen-lockfile example --no-frozen-lockfile",
      "pnpm it --frozen-lockfile --unknown-test-flag --no-frozen-lockfile",
    ]) {
      writeWorkflow(`steps:\n  - run: |\n      ${command}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, 0, command);
    }
    for (const command of [
      '"/tmp/dir space/pnpm" install',
      "/tmp/日本語//pnpm install",
      "$HOME/bin/pnpm install",
      "/usr/bin/sudo -n pnpm install",
      "/usr/bin/env -i npm ci",
      "/usr/bin/time -p pnpm install",
      "/usr/bin/npm ci",
      '"/usr/bin/pnpm" install',
      "./bin/pnpm install",
      "/usr/bin/sudo -n /usr/bin/env -i ./bin/pnpm install",
      "pnpm install --frozen-lockfile --no-frozen-lockfile",
      "pnpm i --no-frozen-lockfile",
      "pnpm --frozen-lockfile install --no-frozen-lockfile",
      "pnpm --frozen-lockfile install --no-frozen-lockfile=true",
      "pnpm install --frozen-lockfile --no-frozen-lockfile=true",
      "pnpm it --frozen-lockfile --no-frozen-lockfile=true",
      "pnpm install -- --frozen-lockfile",
      "pnpm install -- --help",
      "pnpm install -- --version",
      "pnpm install --lockfile-dir --help",
      "pnpm install --lockfile-dir --version",
      "pnpm it --version",
      "pnpm it -v",
      "pnpm it --version --help",
      "pnpm it -- --help",
      "pnpm it --cpu=arm64 x64 --help",
      "pnpm it --cpu arm64 -- --help",
      "pnpm install-test other-package --help",
      "pnpm it --unknown-test-flag --help",
      "pnpm it --silent=true --help",
      "pnpm it --silent=false --help",
      "pnpm it -C. --help",
      "pnpm it -Ffixture --help",
      "pnpm it example --frozen-lockfile",
      "pnpm recursive it example --frozen-lockfile",
      "pnpm it --unknown-test-flag --frozen-lockfile",
      "pnpm it --version --frozen-lockfile",
      "pnpm install --lockfile-dir --frozen-lockfile",
      "pnpm --node-linker hoisted install",
      "pnpm --fetch-timeout 100 install",
      "pnpm --cpu arm64 install",
      "pnpm --allow-build example install",
      "pnpm install --frozen-lockfile other-package --no-frozen-lockfile",
      "pn install",
      "pnpm recursive --filter probe install --offline",
      "pnpm multi install --offline",
      "pnpm m i --offline",
      "pnpm install-test --offline",
      "pnpm it --offline",
      "pnpm -F app install",
      "pnpm --filter-prod app install",
      "pnpm --registry https://registry.example install",
      "pnpm --config.registry=https://registry.example install",
      "pnpm --silent install",
      "pnpm -w install",
      "pnpm -r install",
      "pnpm --recursive install",
      "pnpm --reporter append-only install",
      "pnpm --reporter=append-only i",
      "pnpm --filter app -r --reporter append-only install",
      "pnpm --dir . install --no-frozen-lockfile",
      "pnpm -C . install --no-frozen-lockfile",
      "pnpm --filter test install --no-frozen-lockfile",
      "pnpm --dir=. install --no-frozen-lockfile",
      "pnpm --filter=test install --no-frozen-lockfile",
      "pnpm -C. install --no-frozen-lockfile",
      "env -i npm ci",
      "env --ignore-environment pnpm install",
      "env -u NODE_ENV pnpm install",
      "env --unset=NODE_ENV pnpm install",
      "env -uNODE_ENV pnpm install",
      "env -i -- pnpm install",
      "env -i CI=1 pnpm install",
      "env -C . pnpm install",
      "sudo CI=1 -n pnpm install",
      "sudo CI=1 -- npm ci",
      "sudo -u NAME=VALUE -n pnpm install",
      "sudo -N pnpm install",
      "sudo --no-update npm ci",
      "sudo -Nnu root pnpm install",
      "sudo -Nnuroot npm ci",
      "sudo -h host pnpm install",
      "sudo --host=host npm ci",
      "sudo -i pnpm install",
      "sudo -s npm ci",
      "sudo --login pnpm install",
      "sudo --shell npm ci",
      "sudo -ni pnpm install",
      "sudo -nu root pnpm install",
      "sudo -nuroot npm ci",
      "sudo -A npm ci",
      "sudo -B pnpm install",
      "sudo --askpass npm ci",
      "sudo --bell pnpm install",
      "env --default-signal pnpm install",
      "env --ignore-signal=TERM npm ci",
      "env --block-signal pnpm install",
      "env --list-signal-handling npm ci",
      "env --env0-from source pnpm install",
      "env --quoting-style=literal npm ci",
      "env --ignore-env pnpm install",
      "env --un NODE_ENV npm ci",
      "env -a custom pnpm install",
      "env --argv0=custom npm ci",
      "env -f fixture.env pnpm install",
      "sudo --shel pnpm install",
      "sudo --no-updat npm ci",
      "command -pp npm ci",
      "command -pp pnpm install",
      "command -p npm ci",
      "command -p -- pnpm install",
      "command -p env -i sudo -B pnpm install",
      '"/tmp/dir space/pnpm" install',
      "/tmp/日本語//pnpm install",
      "$HOME/bin/pnpm install",
      "/usr/bin/sudo -n pnpm install",
      "/usr/bin/env -i npm ci",
      "/usr/bin/time -p pnpm install",
      "./bin/pnpm install",
      "/usr/bin/npm ci",
      '"/usr/bin/pnpm" install',
      "/usr/bin/sudo -n /usr/bin/env -i ./bin/pnpm install",
      "sudo npm ci",
      "sudo pnpm install",
      "time -- pnpm install",
      "time -p -- npm ci",
      "time -p -p pnpm install",
      "time pnpm install",
      "set -x; sudo npm install",
      "sudo -n pnpm i",
      "sudo -u root npm ci",
      "sudo --user=root pnpm install --no-frozen-lockfile",
      "sudo -- pnpm install",
      "time -p pnpm install",
      "sudo env CI=1 time -p pnpm install",
      "sudo 'pnpm' 'install'",
      "sudo pnpm install --frozen-lockfile --no-frozen-lockfile",
      "sudo yarn install",
      "sudo pnpm install # --frozen-lockfile",
      "pnpm install --frozen-lockfile && sudo pnpm install",
      "command pnpm install",
      "if pnpm install; then true; fi",
      "CI=1 pnpm install",
      "env CI=1 pnpm install",
      "pnpm install --frozen-lockfile=false",
      "pnpm install # --frozen-lockfile",
      "pnpm install --frozen-lockfile && pnpm install",
    ]) {
      writeWorkflow(`steps:\n  - run: |\n      ${command}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, 1, command);
    }
    writeWorkflow("steps:\n  - run: |\n      pnpm install \\\n        --frozen-lockfile\n");
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    writeWorkflow("steps:\n  - run: |\n      sudo pnpm install \\\n        --frozen-lockfile\n");
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    for (const command of [
      "pnpm install-test --frozen-lockfile",
      "pnpm recursive it --frozen-lockfile",
      "pnpm install --no-frozen-lockfile other-package --frozen-lockfile",
      "pnpm --no-frozen-lockfile install --frozen-lockfile",
      "pnpm --config.frozen-lockfile=false install --frozen-lockfile",
      "pnpm recursive --filter app run install",
      "pnpm exec install",
      "pnpm run install",
      "pnpm recursive --filter app install --frozen-lockfile",
      "pnpm --frozen-lockfile install",
      "pnpm --reporter install run build",
      "pnpm --filter-prod app --recursive install --frozen-lockfile",
      "/usr/bin/sudo -n ./bin/pnpm install --frozen-lockfile",
      "/usr/bin/sudo -l npm ci",
      "/usr/bin/echo npm ci",
      "/usr/bin/notnpm ci",
      "X=/tmp/env echo npm ci",
      "./if npm ci",
      "/tmp/pnpm/ install",
      "VAR=/usr/bin/npm echo ci",
      "pnpm install --no-frozen-lockfile --frozen-lockfile",
      "pnpm --dir=. install --frozen-lockfile",
      "pnpm --filter=test install --frozen-lockfile",
      "pnpm -C. install --frozen-lockfile",
      "env -i pnpm install --frozen-lockfile",
      "env -u NODE_ENV pnpm install --frozen-lockfile",
      "env -u npm ci",
      "env --unset=npm ci",
      "env -i echo npm ci",
      "sudo -Nnu root pnpm install --frozen-lockfile",
      "sudo -h host echo npm ci",
      "sudo -h",
      "sudo -ni pnpm install --frozen-lockfile",
      "sudo -nu root pnpm install --frozen-lockfile",
      "sudo -nuroot echo npm ci",
      "sudo -nl npm ci",
      "sudo --version npm ci",
      "sudo -A pnpm install --frozen-lockfile",
      "sudo -B pnpm install --frozen-lockfile",
      "command -p pnpm install --frozen-lockfile",
      "env --de pnpm install",
      "env --ig pnpm install",
      "env --help pnpm install",
      "command -v npm install",
      "command -pv npm install",
      'echo "env -i npm ci"',
      'echo "sudo -A npm ci"',
      'echo "command -p npm ci"',
      "sudo pnpm install --frozen-lockfile",
      "time -p pnpm install --frozen-lockfile",
      "sudo env CI=1 pnpm --filter=test install '--frozen-lockfile'",
      "sudo -u root pnpm install --frozen-lockfile",
      "sudo -u npm ci",
      "sudo -l npm install",
      "sudo echo npm install",
      'echo "sudo npm install"',
      'echo "time pnpm install"',
      "time echo pnpm install",
      'echo "hello && sudo pnpm install"',
      "command pnpm install --frozen-lockfile",
      "if pnpm install --frozen-lockfile; then true; fi",
      "CI=1 pnpm install --frozen-lockfile",
      "env CI=1 pnpm install '--frozen-lockfile'",
      'echo "hello && pnpm install"',
    ]) {
      writeWorkflow(`steps:\n  - run: |\n      ${command}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, 0, `${command}: ${run.stderr}`);
    }
    for (const [command, expected] of [
      ["pnpm\n      install", 1],
      ["pnpm\n      install --frozen-lockfile", 0],
    ]) {
      writeWorkflow(`steps:\n  - run: >\n      ${command}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, expected, String(command));
    }
    writeWorkflow("steps:\n  - run: >\n      echo done\n  - run: pnpm install\n");
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 1, "next step remains independently checked");
    for (const separator of ["\n\n      ", "\n        "]) {
      for (const [suffix, expected] of [
        ["", 1],
        [" --frozen-lockfile", 0],
      ]) {
        writeWorkflow(`steps:\n  - run: >\n      echo ready${separator}pnpm install${suffix}\n`);
        run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
        assert.equal(run.status, expected, `${separator} ${suffix}`);
      }
    }
    writeWorkflow("steps: [broken\n");
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /invalid YAML/u);
    writeWorkflow("steps: &loop\n  - run: pnpm install --frozen-lockfile\n  - *loop\n");
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    writeWorkflow("steps:\n  - run: pnpm install --frozen-lockfile\n");
    writeFileSync(action, actionOriginal);
    const dockerfile = path.join(fixture, "Dockerfile");
    writeFileSync(dockerfile, "FROM debian:stable\n");
    guardedGit(["add", "Dockerfile"]);
    const digest = `sha256:${"a".repeat(SHA256_HEX_LENGTH)}`;
    for (const image of [
      "registry-1.docker.io:443/library/node:24.23.0",
      "registry-1.docker.io:0443/library/node:24.23.0",
      "docker.io:443/node:latest",
      "index.docker.io:443/library/node:24.24",
      "node:24.24.0-slim-bookworm",
      "node:24.24.0-buster-slim",
      "node:24.24.0-alpine3.24.1",
      "docker.io/library/node:24.23.0-bookworm",
      "node",
      "node:latest",
      "node:24-alpine",
      "node:24.24.0-rc.1",
      "node:24.24.0-",
      "node:24.24.0-unknown",
      "node:24.24.0-alpine3.24-rc.1",
      "library/node:24.23.0",
      "docker.io/node:24.23.0",
      "index.docker.io/library/node:24.23.0",
      "registry-1.docker.io/library/node:24.23.0",
      "--platform=linux/arm64 docker.io/library/node:24.23.0 AS builder",
      "--platform=$BUILDPLATFORM \\\n  node:24.23.0",
      `node@${digest}`,
      "node:24.24.0@sha256:bad",
      `node:24.24.0@${digest}@${digest}`,
    ]) {
      writeFileSync(dockerfile, `FROM ${image}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, 1, image);
      assert.match(run.stderr, /rule 14/u);
    }
    for (const image of [
      "node:24.24.0",
      "node:24.24.0-alpine",
      "node:24.24.0-alpine3.24",
      "node:24.24.0-alpine3.25",
      "node:24.24.0-bookworm-slim",
      "node:24.24.0-trixie",
      "node:24.24.0-trixie-slim",
      "node:24.24.0-slim",
      "library/node:24.24.0",
      "docker.io/node:24.24.0",
      `docker.io/library/node:24.24.0-alpine3.24@${digest}`,
      `index.docker.io/library/node:24.24.0-bookworm@${digest}`,
      "registry-1.docker.io/library/node:24.24.0",
      `registry-1.docker.io:443/library/node:24.24.0-alpine3.24@${digest}`,
      "docker.io:443/node:24.24.0",
      "index.docker.io:443/library/node:24.24.0",
      "--platform=$BUILDPLATFORM docker.io/library/node:24.24.0",
      "--platform=linux/amd64 node:24.24.0 AS builder",
      "example.invalid/node:latest",
      "example.invalid:443/node:latest",
      "docker.io:5000/library/node:latest",
      "docker.io/example/node:latest",
      "node-builder:latest",
      "scratch",
    ]) {
      writeFileSync(dockerfile, `FROM ${image}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, 0, `${image}: ${run.stderr}`);
    }
    writeFileSync(dockerfile, "FROM node:24.24.0 AS node\nFROM node AS builder\n");
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    for (const command of [
      "RUN apt-get update && apt-get install -y nodejs",
      "RUN apt-get -y install nodejs",
      "RUN curl -fsSL https://nodejs.org/dist/v24.24.0/node-v24.24.0-linux-x64.tar.xz | tar -xJ",
      "RUN mise install node@24.24.0",
      "RUN volta install node@24.24.0",
      'RUN "/tmp/dir space/apt-get" install -y nodejs',
      "RUN /tmp/日本語//apt-get install -y nodejs",
      "RUN /usr/bin/sudo -n apt-get install -y nodejs",
      "RUN /usr/bin/env -i apt-get install -y nodejs",
      "RUN /usr/bin/time -p /usr/bin/apt-get install -y nodejs",
      "RUN ./bin/curl https://nodejs.org/dist/v24.24.0/node-v24.24.0-linux-x64.tar.xz",
      "RUN nvm install 24.24.0",
      "RUN env CI=1 apt-get install nodejs",
      "RUN command apt-get install nodejs",
      "RUN sudo CI=1 -n apt-get install -y nodejs",
      "RUN sudo CI=1 -- apt-get install -y nodejs",
      "RUN env --default-signal apt-get install -y nodejs",
      "RUN env --env0-from source apt-get install -y nodejs",
      "RUN env --ignore-env apt-get install -y nodejs",
      "RUN env -a synthetic apt-get install -y nodejs",
      "RUN command -pp apt-get install -y nodejs",
      "RUN time -- apt-get install -y nodejs",
      "RUN time -p -p apt-get install -y nodejs",
      "RUN env -i apt-get install -y nodejs",
      "RUN env --ignore-environment apt-get install -y nodejs",
      "RUN env -u NODE_ENV apt-get install -y nodejs",
      "RUN env --unset=NODE_ENV apt-get install -y nodejs",
      "RUN sudo -i apt-get install nodejs",
      "RUN sudo -nu root apt-get install nodejs",
      "RUN sudo --shell apt-get install nodejs",
      "RUN sudo -A apt-get install -y nodejs",
      "RUN sudo -B apt-get install -y nodejs",
      "RUN command -p apt-get install -y nodejs",
      "RUN sudo apt-get install -y nodejs",
      "RUN time -p apt-get install -y nodejs",
      `RUN apt-get install -y \\\n    nodejs`,
    ]) {
      writeFileSync(dockerfile, `FROM debian:stable\n${command}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, 1, command);
      assert.match(run.stderr, /installs Node.js/u);
    }
    for (const command of [
      "RUN /usr/bin/echo apt-get install nodejs",
      "RUN /usr/bin/sudo -l apt-get install nodejs",
      "RUN /usr/bin/notapt-get install nodejs",
      "RUN VAR=/usr/bin/apt-get echo install nodejs",
      "RUN echo apt-get install nodejs",
      "RUN sudo CI=1 -n echo apt-get install nodejs",
      "RUN env --help apt-get install nodejs",
      "RUN command -pp echo apt-get install nodejs",
      "RUN env -i echo apt-get install nodejs",
      "RUN command -v apt-get install nodejs",
      'RUN echo "sudo -A apt-get install nodejs"',
      "RUN sudo echo apt-get install nodejs",
      'RUN printf "apt-get install nodejs done"',
      'RUN echo "hello && apt-get install nodejs"',
      'RUN echo "curl https://nodejs.org/dist/v24.24.0/node-v24.24.0-linux-x64.tar.xz"',
      'RUN echo "mise install node@24.24.0"',
      'RUN echo "nvm install 24.24.0"',
      'RUN echo "volta install node@24.24.0"',
      "# RUN apt-get install nodejs",
      "RUN apt-get install -y curl",
      "RUN apt-get install -y nodejs-doc",
      "RUN curl https://nodejs.org/dist/v24.24.0/SHASUMS256.txt",
    ]) {
      writeFileSync(dockerfile, `FROM debian:stable\n${command}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, 0, `${command}: ${run.stderr}`);
    }
  } finally {
    rmSync(fixture, { force: true, recursive: true });
  }
});
