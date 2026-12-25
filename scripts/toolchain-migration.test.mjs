import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";

const root = new URL("../", import.meta.url);
/**
 * @param {string} relativePath - File path relative to the workspace.
 * @returns {string}
 */
const read = (relativePath) => readFileSync(new URL(relativePath, root), "utf8");

/**
 * @param {unknown} value - JSON object candidate.
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value - Parsed JSON object to validate.
 * @returns {Record<string, unknown>}
 */
function requireObject(value) {
  if (!isObject(value)) {
    throw new TypeError("Expected a JSON object");
  }
  return value;
}

/**
 * @param {string} text - JSON diagnostics from oxlint.
 * @returns {{ code: string, filename: string }[]}
 */
function parseDiagnostics(text) {
  const output = requireObject(JSON.parse(text));
  const { diagnostics } = output;
  if (!Array.isArray(diagnostics)) {
    throw new TypeError("Expected a diagnostics array");
  }
  /** @type {unknown[]} */
  const entries = diagnostics;
  return entries.map((finding) => {
    const entry = requireObject(finding);
    if (typeof entry.code !== "string" || typeof entry.filename !== "string") {
      throw new TypeError("Expected diagnostic code and filename");
    }
    return { code: entry.code, filename: entry.filename };
  });
}

test("pins the package manager and runtime without Volta", () => {
  const manifest = requireObject(JSON.parse(read("package.json")));
  assert.equal(manifest.packageManager, "pnpm@12.29.0");
  assert.equal(manifest.volta, undefined);
  assert.match(read(".mise.toml"), /node\s*=\s*"24\.24\.0"/u);
  assert.match(read(".mise.toml"), /pnpm\s*=\s*"12\.29\.0"/u);
  assert.match(read("pnpm-workspace.yaml"), /minimumReleaseAge:\s*10080/u);
});

test("launches MCP servers through pinned pnpm dlx and finds Node through mise", () => {
  assert.match(
    read(".codex/config.toml"),
    /\[mcp_servers\.nx-mcp\]\ncommand = "pnpm"\nargs = \["dlx", "nx-mcp@0\.25\.4", "--minimal"\]/u,
  );
  const opencode = requireObject(JSON.parse(read(".opencode/opencode.json")));
  const playwright = requireObject(requireObject(opencode.mcp).playwright);
  assert.deepEqual(playwright.command, ["pnpm", "dlx", "@playwright/mcp@0.0.87"]);
  const router = read("scripts/agent-policy-router.sh");
  assert.doesNotMatch(router, /volta/iu);
  assert.match(router, /\$\{HOME\}\/\.local\/share\/mise\/shims\/node/u);
});

test("runs every lint category at error with type-aware checks", () => {
  const config = requireObject(JSON.parse(read(".oxlintrc.json").replaceAll(/^\s*\/\/.*$/gmu, "")));
  const categories = requireObject(config.categories);
  for (const category of ["correctness", "suspicious", "pedantic", "perf", "style", "restriction", "nursery"]) {
    assert.equal(categories[category], "error", category);
  }
  assert.equal(requireObject(config.options).typeAware, true);
});

test("the shared policy retains hermetic unit-test imports", () => {
  for (const project of [
    "libs/ayokoding-data",
    "libs/ts-env-loader",
    "libs/web-ui-token",
    "libs/web-ui",
    "apps/organiclever-www",
  ]) {
    const directory = mkdtempSync(new URL(`../${project}/tests/unit/config-probe-`, import.meta.url).pathname);
    try {
      const file = path.join(directory, "probe.ts");
      writeFileSync(file, 'import fs from "node:fs";\nconsole.log(fs);\n');
      const result = spawnSync(
        new URL("../node_modules/.bin/oxlint", import.meta.url).pathname,
        ["-c", new URL("../.oxlintrc.json", import.meta.url).pathname, "--format", "json", file],
        { encoding: "utf8" },
      );
      assert.ok(parseDiagnostics(result.stdout).some((finding) => finding.code.includes("no-restricted-imports")));
      const fromProject = spawnSync(
        new URL("../node_modules/.bin/oxlint", import.meta.url).pathname,
        ["-c", "../../.oxlintrc.json", "--format", "json", file],
        { cwd: new URL(`../${project}`, import.meta.url), encoding: "utf8" },
      );
      assert.ok(parseDiagnostics(fromProject.stdout).some((finding) => finding.code.includes("no-restricted-imports")));
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});

test("project lint routes use the shared typed policy", () => {
  for (const project of [
    "apps/ayokoding-web-be-e2e",
    "apps/ayokoding-web-fe-e2e",
    "apps/ayokoding-web",
    "apps/organiclever-www-fe-e2e",
    "apps/organiclever-www",
    "apps/ose-web-be-e2e",
    "apps/ose-web-fe-e2e",
    "apps/ose-web",
    "libs/ayokoding-data",
    "libs/ts-env-loader",
    "libs/web-ui-token",
    "libs/web-ui",
  ]) {
    const targets = requireObject(requireObject(JSON.parse(read(`${project}/project.json`))).targets);
    const { command } = requireObject(requireObject(targets.lint).options);
    assert.ok(typeof command === "string");
    assert.match(command, /pnpm exec oxlint -c \.\.\/\.\.\/\.oxlintrc\.json --deny-warnings --type-aware/u);
    assert.doesNotMatch(command, /npx oxlint/u);
    const typecheck = requireObject(requireObject(targets.typecheck).options).command;
    if (!project.endsWith("/ayokoding-web") && !project.endsWith("/ose-web")) {
      assert.equal(typecheck, "pnpm exec tsc --noEmit");
    }
  }
});

test("the pull-request surface declares whole-source lint and both typecheck gates", () => {
  const config = read("repo-config.yml");
  for (const id of ["js-lint", "js-typecheck", "js-project-typecheck"]) {
    assert.ok(config.includes(`- id: ${id}\n`), id);
  }
  const workflow = read(".github/workflows/pr-quality-gate.yml");
  assert.match(workflow, /rhino gate run --surface pull-request/u);
});

test("course examples are ignored while adjacent operational JavaScript is linted", () => {
  const directory = mkdtempSync(path.join(tmpdir(), "ose-course-lint-"));
  try {
    const course = path.join(directory, "apps/ayokoding-web/content/en/learn/courses/example");
    const adjacent = path.join(directory, "apps/ayokoding-web/content/en/learn/reference");
    mkdirSync(course, { recursive: true });
    mkdirSync(adjacent, { recursive: true });
    writeFileSync(path.join(course, "sample.js"), "missingCourseName();\n");
    writeFileSync(path.join(adjacent, "sample.js"), "missingAdjacentName();\n");
    copyFileSync(new URL("../.oxlintrc.json", import.meta.url), path.join(directory, ".oxlintrc.json"));
    symlinkSync(new URL("../node_modules", import.meta.url).pathname, path.join(directory, "node_modules"), "dir");
    const result = spawnSync(
      new URL("../node_modules/.bin/oxlint", import.meta.url).pathname,
      ["-c", ".oxlintrc.json", "--format", "json", "apps/ayokoding-web/content"],
      { cwd: directory, encoding: "utf8" },
    );
    const findings = parseDiagnostics(result.stdout);
    assert.ok(findings.some((finding) => finding.filename.includes("/learn/reference/")));
    assert.ok(findings.every((finding) => !finding.filename.includes("/learn/courses/")));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

/** @typedef {{ directory: string, workspace: string, app: string, wrapper: string, fallbackBin: string }} NextFixture */

/** @param {(fixture: NextFixture) => void} run - Test operation inside the isolated workspace. */
function withNextFixture(run) {
  const directory = mkdtempSync(path.join(tmpdir(), "ose-next-bin-"));
  const workspace = path.join(directory, "workspace");
  const app = path.join(workspace, "apps", "sample");
  const wrapper = path.join(workspace, "scripts", "next-with-port.mjs");
  const fallbackBin = path.join(directory, "bin");
  try {
    mkdirSync(path.join(workspace, "scripts"), { recursive: true });
    mkdirSync(path.join(workspace, "libs", "ts-env-loader", "src"), { recursive: true });
    mkdirSync(path.join(app, "node_modules", ".bin"), { recursive: true });
    mkdirSync(fallbackBin);
    copyFileSync(new URL("../scripts/next-with-port.mjs", import.meta.url), wrapper);
    copyFileSync(
      new URL("../libs/ts-env-loader/src/port-resolver.ts", import.meta.url),
      path.join(workspace, "libs", "ts-env-loader", "src", "port-resolver.ts"),
    );
    run({ directory, workspace, app, wrapper, fallbackBin });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/**
 * @param {string} packageRoot - Fixture's Next package directory.
 * @param {string} source - Test-authored JavaScript CLI.
 */
function writeNextCli(packageRoot, source) {
  mkdirSync(path.join(packageRoot, "dist", "bin"), { recursive: true });
  writeFileSync(path.join(packageRoot, "package.json"), '{"name":"next","bin":{"next":"dist/bin/next"}}\n');
  writeFileSync(path.join(packageRoot, "dist", "bin", "next"), source);
}

/**
 * @param {NextFixture} fixture - Isolated workspace and wrapper.
 * @param {string[]} extraArgs - Arguments to forward to the fake CLI.
 * @returns {import("node:child_process").SpawnSyncReturns<string>}
 */
function runNextFixture(fixture, extraArgs = []) {
  return spawnSync(
    process.execPath,
    [fixture.wrapper, "start", "--env", "FIXTURE_PORT", "--default", "3200", ...extraArgs],
    {
      cwd: fixture.app,
      encoding: "utf8",
      env: { HOME: fixture.directory, PATH: `${fixture.fallbackBin}:/usr/bin:/bin`, FIXTURE_PORT: "4200" },
      timeout: 10_000,
    },
  );
}

test("Next wrapper runs the app package CLI directly instead of the pnpm shell shim", () => {
  withNextFixture((fixture) => {
    const localPackage = path.join(fixture.workspace, "node_modules", ".pnpm", "next@fixture", "node_modules", "next");
    writeNextCli(
      localPackage,
      "process.stdout.write(JSON.stringify({ args: process.argv.slice(2), port: process.env.PORT })); process.exit(7);",
    );
    writeNextCli(path.join(fixture.workspace, "node_modules", "next"), 'process.stdout.write("wrong workspace CLI");');
    symlinkSync(localPackage, path.join(fixture.app, "node_modules", "next"), "dir");
    writeFileSync(path.join(fixture.app, "node_modules", ".bin", "next"), "#!/bin/sh\nexit 93\n", { mode: 0o700 });

    const result = runNextFixture(fixture, ["--port", "4300", "-H", "127.0.0.1"]);
    const childExitStatus = 7;
    assert.equal(result.status, childExitStatus, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { args: ["start", "--port", "4300", "-H", "127.0.0.1"], port: "4300" });
  });
});

test("Next wrapper uses the workspace package CLI and preserves a child signal", () => {
  withNextFixture((fixture) => {
    writeNextCli(
      path.join(fixture.workspace, "node_modules", "next"),
      String.raw`process.stdout.write(process.env.PORT + "\n"); process.kill(process.pid, "SIGTERM");`,
    );
    const result = runNextFixture(fixture);
    assert.equal(result.signal, "SIGTERM", result.stderr);
    assert.equal(result.stdout, "4200\n");
  });
});

test("Next wrapper refuses a local package symlink outside both dependency roots", () => {
  withNextFixture((fixture) => {
    const foreignPackage = path.join(fixture.directory, "foreign-next");
    writeNextCli(foreignPackage, 'process.stdout.write("foreign CLI ran");');
    symlinkSync(foreignPackage, path.join(fixture.app, "node_modules", "next"), "dir");
    const result = runNextFixture(fixture);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Next package outside the local or workspace dependency roots/u);
    assert.equal(result.stdout, "");
  });
});

test("Next wrapper refuses a CLI symlink outside the installed Next package", () => {
  withNextFixture((fixture) => {
    const packageRoot = path.join(fixture.app, "node_modules", "next");
    writeNextCli(packageRoot, 'process.stdout.write("rejected CLI");');
    const binary = path.join(packageRoot, "dist", "bin", "next");
    const foreignBinary = path.join(fixture.workspace, "node_modules", "foreign-next.js");
    mkdirSync(path.join(fixture.workspace, "node_modules"), { recursive: true });
    writeFileSync(foreignBinary, 'process.stdout.write("foreign CLI ran");');
    rmSync(binary);
    symlinkSync(foreignBinary, binary);
    const result = runNextFixture(fixture);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Next CLI outside its installed package/u);
    assert.equal(result.stdout, "");
  });
});

test("Next wrapper keeps PATH fallback without resolving an unrelated ancestor package", () => {
  withNextFixture((fixture) => {
    writeNextCli(path.join(fixture.directory, "node_modules", "next"), 'process.stdout.write("ancestor CLI ran");');
    writeFileSync(path.join(fixture.fallbackBin, "next"), '#!/bin/sh\nprintf "%s\\n" "$@"\n', { mode: 0o700 });
    const result = runNextFixture(fixture);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "start\n--port\n4200\n");
  });
});

test("Next wrapper imports a standalone server without a dependency graph", () => {
  withNextFixture((fixture) => {
    rmSync(path.join(fixture.app, "node_modules"), { recursive: true });
    const server = path.join(fixture.app, "server.js");
    writeFileSync(server, 'process.stdout.write("PORT=" + process.env.PORT);');
    const result = spawnSync(
      process.execPath,
      [fixture.wrapper, "--env", "FIXTURE_PORT", "--default", "3200", "--server", server],
      {
        cwd: fixture.app,
        encoding: "utf8",
        env: { HOME: fixture.directory, PATH: "/usr/bin:/bin", FIXTURE_PORT: "4200" },
        timeout: 10_000,
      },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "PORT=4200");
  });
});
