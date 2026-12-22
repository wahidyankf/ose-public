import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { env } from "node:process";
import { load as loadYaml } from "js-yaml";
import test from "node:test";

/** @param {string} file
 * @returns {string}
 */
const read = (file) => readFileSync(file, "utf8");
const setup = read(".github/actions/setup-node/action.yml");

/**
 * @param {unknown} value - JSON or YAML value candidate.
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value - JSON object candidate.
 * @returns {Record<string, unknown>}
 */
function requireObject(value) {
  if (!isObject(value)) {
    throw new TypeError("Expected a JSON object");
  }
  return value;
}

/** @param {string} directory
 * @returns {string[]}
 */
function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const name = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return files(name);
    }
    if (name.endsWith(".yml")) {
      return [name];
    }
    return [];
  });
}

test("CI installs pinned mise tools and uses the frozen pnpm lock", () => {
  assert.match(read(".mise.toml"), /node\s*=\s*"24\.24\.0"/u);
  assert.match(read(".mise.toml"), /pnpm\s*=\s*"12\.29\.0"/u);
  assert.match(setup, /jdx\/mise-action@138657d3802327733c2c415677eb495ff96a46ca/u);
  assert.match(setup, /version:\s*2026\.12\.6/u);
  assert.match(setup, /install_args:\s*node pnpm/u);
  assert.match(setup, /pnpm install --frozen-lockfile --ignore-scripts/u);
  assert.match(setup, /--store-dir "\$RUNNER_TEMP\/pnpm-store"/u);
  assert.match(setup, /path: \$\{\{ runner\.temp \}\}\/pnpm-store/u);
  assert.match(setup, /hashFiles\('pnpm-lock\.yaml'\)/u);
  assert.match(setup, /inputs\.install-dependencies == 'true'/u);
});

// Rule 4 requires the retirement step after provisioning Node.js, and its name and command name npm on purpose.
const retirementStep =
  /^\s*(?:- name: Retire bundled npm from managed Node|run: python3 -I -B scripts\/retire-ci-node-npm\.py "\$\(command -v mise\)")$/u;

test("active GitHub workflows and actions do not invoke retired JavaScript tools", () => {
  const findings = files(".github").flatMap((file) =>
    read(file)
      .split("\n")
      .map((line, index) => ({ path: file, line: index + 1, text: line }))
      .filter(({ text }) => !retirementStep.test(text))
      .filter(({ text }) => /\b(?:npm|npx|volta|prettier|eslint|biome)\b|package-lock\.json/iu.test(text)),
  );
  assert.deepEqual(findings, []);
});

test("the mise npm environment gives npm two different configuration files", (t) => {
  const miseEnvironment = read(".mise.toml");
  const userConfig = /^NPM_CONFIG_USERCONFIG\s*=\s*"(?<value>[^"]+)"/mu.exec(miseEnvironment)?.groups?.value;
  const globalConfig = /^NPM_CONFIG_GLOBALCONFIG\s*=\s*"(?<value>[^"]+)"/mu.exec(miseEnvironment)?.groups?.value;
  assert.ok(userConfig, "NPM_CONFIG_USERCONFIG must be set in .mise.toml");
  assert.ok(globalConfig, "NPM_CONFIG_GLOBALCONFIG must be set in .mise.toml");
  // The npm CLI refuses to load one file as both the user and the global configuration.
  assert.notEqual(globalConfig, userConfig);

  const npm = spawnSync("npm", ["config", "get", "registry"], {
    encoding: "utf8",
    env: { ...env, NPM_CONFIG_USERCONFIG: userConfig, NPM_CONFIG_GLOBALCONFIG: globalConfig },
  });
  if (npm.error && "code" in npm.error && npm.error.code === "ENOENT") {
    t.skip("npm is retired from the managed Node image, so the npm load check needs an npm on PATH");
    return;
  }
  assert.equal(npm.stderr.includes("double-loading config"), false, npm.stderr);
  assert.equal(npm.status, 0, npm.stderr);
  assert.match(npm.stdout, /registry\.npmjs\.org/u);
});

test("the pull-request gate runs the dependency audit that rule 5 requires", () => {
  const config = read("repo-config.yml");
  const entry = config.split("    - id: js-audit\n")[1]?.split("\n    - id: ")[0];
  assert.ok(entry, "repo-config.yml declares a js-audit check");
  assert.match(entry, /executable: pnpm/u);
  assert.match(entry, /\{ literal: audit \}/u);
  assert.match(entry, /\{ literal: --audit-level=low \}/u);
  assert.match(entry, /run-on:\n {8}pull-request:/u);
  assert.match(
    read("repo-governance/conventions/structure/javascript-toolchain/001-package-manager-and-node.md"),
    /\*\*5\.\*\* The pull-request gate runs `pnpm audit --audit-level=low`/u,
  );
});

test("each library that imports its own package name declares it as a workspace dev dependency", () => {
  /**
   * @param {string} directory
   * @returns {string[]} The TypeScript and JavaScript files under a library, outside installed and generated trees.
   */
  const sourceFiles = (directory) => {
    const found = [];
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const name = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!["node_modules", "coverage", "dist"].includes(entry.name)) {
          found.push(...sourceFiles(name));
        }
      } else if (/\.(?:ts|tsx|mjs|js)$/u.test(entry.name)) {
        found.push(name);
      }
    }
    return found;
  };
  for (const library of readdirSync("libs", { withFileTypes: true })) {
    const directory = path.join("libs", library.name);
    const manifestPath = path.join(directory, "package.json");
    if (!library.isDirectory() || !existsSync(manifestPath)) {
      continue;
    }
    const manifest = requireObject(JSON.parse(read(manifestPath)));
    const packageName = String(manifest.name);
    const devDependencies = requireObject(manifest.devDependencies ?? {});
    const importsItself = sourceFiles(directory).some((file) => {
      const text = read(file);
      return text.includes(`"${packageName}"`) || text.includes(`"${packageName}/`);
    });
    if (importsItself) {
      assert.equal(devDependencies[packageName], "workspace:*", `${directory} imports ${packageName} by name`);
    }
  }
});

test("the gate inventory lists every check that runs on the pull-request surface", () => {
  /** @type {string[]} */
  const ids = [];
  /** @param {unknown} node */
  const visit = (node) => {
    if (Array.isArray(node)) {
      for (const child of node) {
        visit(child);
      }
    } else if (isObject(node)) {
      const runOn = node["run-on"];
      const pullRequest = isObject(runOn) && "pull-request" in runOn;
      if (node.type === "check" && typeof node.id === "string" && pullRequest) {
        ids.push(node.id);
      }
      for (const child of Object.values(node)) {
        visit(child);
      }
    }
  };
  visit(loadYaml(read("repo-config.yml")));
  const inventory = read("docs/reference/gate-inventory.md");
  assert.ok(ids.length > 0, "repo-config.yml declares pull-request checks");
  assert.deepEqual(
    ids.filter((id) => !inventory.includes(`\`${id}\``)),
    [],
  );
});

test("Playwright setup resolves its installed executable through pnpm", () => {
  const action = read(".github/actions/setup-playwright/action.yml");
  assert.match(action, /pnpm --filter ayokoding-web-fe-e2e exec playwright --version/u);
  assert.match(action, /pnpm --filter ayokoding-web-fe-e2e exec playwright install --with-deps/u);
  assert.match(action, /pnpm --filter ayokoding-web-fe-e2e exec playwright install-deps/u);
});

test("deployment commands use the locked pnpm workspace", () => {
  const app = read("apps/organiclever-www/vercel.json");
  const ui = read("libs/web-ui/vercel.json");
  assert.match(app, /"installCommand": "bash \.\.\/\.\.\/scripts\/vercel-toolchain.sh install"/u);
  assert.match(app, /"buildCommand": "bash \.\.\/\.\.\/scripts\/vercel-toolchain.sh organic"/u);
  assert.match(ui, /"installCommand": "bash \.\.\/\.\.\/scripts\/vercel-toolchain.sh install"/u);
  assert.match(ui, /"buildCommand": "bash \.\.\/\.\.\/scripts\/vercel-toolchain.sh storybook"/u);
  assert.match(read("apps/organiclever-www/package.json"), /"engines"\s*:\s*\{\s*"node"\s*:\s*"24\.x"/u);
  assert.match(read("libs/web-ui/package.json"), /"engines"\s*:\s*\{\s*"node"\s*:\s*"24\.x"/u);
  assert.match(read("apps/ose-web/scripts/release-gate.sh"), /pnpm exec nx run ose-web-be-e2e:test:e2e/u);
});

test("Vercel bootstrap refuses a downloaded binary with the wrong digest", () => {
  const fixture = mkdtempSync(path.join(tmpdir(), "vercel-toolchain-test-"));
  try {
    writeFileSync(path.join(fixture, "uname"), "#!/bin/sh\nprintf '%s\\n' x86_64\n", { mode: 0o755 });
    writeFileSync(
      path.join(fixture, "curl"),
      '#!/bin/sh\nwhile [ $# -gt 0 ]; do if [ "$1" = --output ]; then printf corrupt > "$2"; exit 0; fi; shift; done\nexit 1\n',
      { mode: 0o755 },
    );
    const run = spawnSync("bash", ["scripts/vercel-toolchain.sh", "install"], {
      env: { ...env, PATH: `${fixture}:${env.PATH ?? ""}` },
      encoding: "utf8",
    });
    assert.notEqual(run.status, 0);
  } finally {
    rmSync(fixture, { recursive: true });
  }
});

/** @param {string} name
 * @param {string} file
 * @returns {boolean}
 */
function usesRetiredTool(name, file) {
  const contents = read(name);
  if (file === "project.json" || file === "package.json") {
    /** @type {unknown} */
    const parsed = JSON.parse(contents);
    assert.ok(parsed !== null && typeof parsed === "object");
    if (file === "project.json" && "targets" in parsed) {
      return /\b(?:npm|npx|volta)\b|package-lock\.json/iu.test(JSON.stringify(parsed.targets));
    }
    return file === "package.json" && Object.hasOwn(parsed, "volta");
  }
  return /^playwright.*\.config\.ts$/u.test(file) && /\b(?:npm|npx|volta)\b/iu.test(contents);
}

test("workspace targets and Playwright configs use the pnpm toolchain", () => {
  const findings = [];
  for (const group of ["apps", "libs"]) {
    for (const entry of readdirSync(group, { withFileTypes: true })) {
      if (!entry.isDirectory()) {
        continue;
      }
      const directory = path.join(group, entry.name);
      for (const file of readdirSync(directory)) {
        if (file !== "project.json" && file !== "package.json" && !/^playwright.*\.config\.ts$/u.test(file)) {
          continue;
        }
        const name = path.join(directory, file);
        if (usesRetiredTool(name, file)) {
          findings.push(name);
        }
      }
    }
  }
  assert.deepEqual(findings, []);
});
