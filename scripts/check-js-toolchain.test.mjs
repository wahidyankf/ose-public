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
import { env as inheritedEnvironment } from "node:process";
import { test } from "node:test";

const root = path.resolve(import.meta.dirname, "..");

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
    for (const file of [
      "package.json",
      "pnpm-lock.yaml",
      "pnpm-workspace.yaml",
      ".mise.toml",
      ".oxlintrc.json",
      "tsconfig.scripts.json",
      "repo-config.yml",
    ]) {
      copyFileSync(path.join(root, file), path.join(fixture, file));
    }
    writeFileSync(
      path.join(fixture, ".oxlintrc.json"),
      JSON.stringify({
        categories: Object.fromEntries(
          ["correctness", "suspicious", "pedantic", "perf", "style", "restriction", "nursery"].map((name) => [
            name,
            "error",
          ]),
        ),
        options: { typeAware: true },
      }),
    );
    mkdirSync(path.join(fixture, "scripts"));
    mkdirSync(path.join(fixture, ".github/workflows"), { recursive: true });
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
    const registry = path.join(fixture, "repo-config.yml");
    const registryOriginal = readFileSync(registry, "utf8");
    /** @type {readonly (readonly [string, string])[]} */
    const invalidCommands = [
      ["{ literal: --type-aware }", "{ literal: --type-aware=false }"],
      ["{ literal: --type-aware }", "{ literal: --type-aware }, { literal: --no-type-aware }"],
      ["{ literal: --deny-warnings }", "{ literal: --deny-warnings=false }"],
      ["{ literal: --deny-warnings }", "{ literal: --deny-warnings }, { literal: --no-deny-warnings }"],
      ["{ literal: oxlint }", "{ literal: echo } # oxlint"],
      ["{ literal: tsc }", "{ literal: echo } # tsc"],
    ];
    for (const [original, replacement] of invalidCommands) {
      assert.ok(registryOriginal.includes(original));
      writeFileSync(registry, registryOriginal.replace(original, replacement));
      const result = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], {
        cwd: fixture,
        encoding: "utf8",
        env,
      });
      assert.equal(result.status, 1, `${replacement} must be rejected`);
    }
    for (const required of ["--type-aware", "--deny-warnings", "tsconfig.scripts.json"]) {
      writeFileSync(registry, registryOriginal.replace(required, "missing-required-setting"));
      const result = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], {
        cwd: fixture,
        encoding: "utf8",
        env,
      });
      assert.equal(result.status, 1, `${required} must be enforced`);
    }
    writeFileSync(registry, registryOriginal);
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
      "pnpm install --frozen-lockfile --no-frozen-lockfile",
      "pnpm i --no-frozen-lockfile",
      "pnpm --dir . install --no-frozen-lockfile",
      "pnpm -C . install --no-frozen-lockfile",
      "pnpm --filter test install --no-frozen-lockfile",
      "pnpm --dir=. install --no-frozen-lockfile",
      "pnpm --filter=test install --no-frozen-lockfile",
      "pnpm -C. install --no-frozen-lockfile",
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
    for (const command of [
      "pnpm install --no-frozen-lockfile --frozen-lockfile",
      "pnpm --dir=. install --frozen-lockfile",
      "pnpm --filter=test install --frozen-lockfile",
      "pnpm -C. install --frozen-lockfile",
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
    const teachingDocker = path.join(fixture, "apps/ayokoding-web/content/en/learn/courses/example/Dockerfile");
    mkdirSync(path.dirname(teachingDocker), { recursive: true });
    writeFileSync(teachingDocker, "FROM node:24-alpine\n");
    guardedGit(["add", "apps/ayokoding-web/content/en/learn/courses/example/Dockerfile"]);
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    const dockerfile = path.join(fixture, "Dockerfile");
    writeFileSync(dockerfile, "FROM debian:stable\n");
    guardedGit(["add", "Dockerfile"]);
    const digest = "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    /** @type {readonly (readonly [string, number])[]} */
    const images = [
      ["docker.io/library/node:24-alpine", 1],
      ["docker.io/library/node:24.24.0-alpine3.24", 1],
      ["docker.io/library/node:24.24.0-alpine3.24@sha256:bad", 1],
      [`docker.io/library/node:24.24.0-alpine3.24@${digest}`, 0],
      ["library/node:24.23.0", 1],
      [`node:24.24.0-bookworm-slim@${digest}`, 0],
      [`index.docker.io/library/node:24.24.0-slim@${digest}`, 0],
      [`--platform=$BUILDPLATFORM registry-1.docker.io:443/library/node:24.24.0-alpine3.24@${digest} AS core`, 0],
      ["registry-1.docker.io:443/library/node:24.24.0", 1],
      [`node:24.24.0-unpublished@${digest}`, 1],
      ["docker.io/example/node:latest", 0],
    ];
    for (const [image, expected] of images) {
      writeFileSync(dockerfile, `FROM ${image}\n`);
      const result = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], {
        cwd: fixture,
        encoding: "utf8",
        env,
      });
      assert.equal(result.status, expected, image);
    }
    writeFileSync(dockerfile, `FROM node:24.24.0@${digest} AS node\nFROM node AS builder\n`);
    run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr);
    for (const command of [
      "RUN apt-get update && apt-get install -y nodejs",
      "RUN apt-get -y install nodejs",
      "RUN curl -fsSL https://nodejs.org/dist/v24.24.0/node-v24.24.0-linux-x64.tar.xz | tar -xJ",
      "RUN mise install node@24.24.0",
      "RUN volta install node@24.24.0",
      "RUN nvm install 24.24.0",
      "RUN env CI=1 apt-get install nodejs",
      "RUN command apt-get install nodejs",
      `RUN apt-get install -y \\\n    nodejs`,
    ]) {
      writeFileSync(dockerfile, `FROM debian:stable\n${command}\n`);
      run = spawnSync(process.execPath, ["scripts/check-js-toolchain.mjs"], { cwd: fixture, encoding: "utf8", env });
      assert.equal(run.status, 1, command);
      assert.match(run.stderr, /installs Node.js/u);
    }
    for (const command of [
      "RUN echo apt-get install nodejs",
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
