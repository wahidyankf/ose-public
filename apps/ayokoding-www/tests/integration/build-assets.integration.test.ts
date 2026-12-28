/// <reference lib="es2023" />

import { spawn } from "node:child_process";
import { constants, promises } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

// Process-level contract test for scripts/build-assets.sh, the one release-build recipe for ayokoding-www. It spawns
// bash and reads the source tree, so it runs at the integration level, not in the unit run. Each run goes against a
// scratch tree with a stub esbuild that records its arguments and writes its --outfile, so no real bundle is
// built and the checkout is never written.
const appDir = path.resolve(import.meta.dirname, "..", "..");
const scriptPath = path.join(appDir, "scripts", "build-assets.sh");
const serverPath = path.join(appDir, "internal", "adapters", "in", "web", "server.go");
const embedPath = path.join(appDir, "internal", "adapters", "out", "shareddata", "embed.go");
const projectPath = path.join(appDir, "project.json");

const distPrefix = "assets/dist/";
const EXECUTABLE_MODE = 0o755;
const SH = "$";
const EXPECTED_FAILED_BUILD_INVOCATIONS = 2;

// The go:embed directive in server.go that names the bundled browser scripts.
async function embeddedDistFiles(): Promise<string[]> {
  const server = await promises.readFile(serverPath, "utf8");
  const directive = server.split("\n").find((line) => line.startsWith("//go:embed ") && line.includes(distPrefix));
  if (directive === undefined) {
    throw new Error("server.go has no go:embed directive for assets/dist");
  }
  return directive
    .split(/\s+/u)
    .filter((token) => token.startsWith(distPrefix))
    .map((token) => token.slice(distPrefix.length));
}

// CaptureOf returns the dataset name a match captured, or undefined when the capture group took no text.
function captureOf(match: readonly string[]): string | undefined {
  return match[1];
}

// The shared datasets embed.go reads by name.
async function embeddedDatasets(): Promise<string[]> {
  const embed = await promises.readFile(embedPath, "utf8");
  const names = [...embed.matchAll(/"data\/(?<dataset>[^"]+\.json)"/gu)].map((match: readonly string[]) => {
    const dataset = captureOf(match);
    if (dataset === undefined) {
      throw new TypeError("embedded dataset capture is missing");
    }
    return dataset;
  });
  return [...new Set(names)].toSorted();
}

interface ScriptResult {
  readonly status: number | null;
  readonly signal: NodeJS.Signals | null;
  readonly stdout?: string;
  readonly stderr?: string;
  readonly error?: Readonly<NodeJS.ErrnoException>;
}

async function pathExists(file: string): Promise<boolean> {
  try {
    await promises.access(file);
    return true;
  } catch {
    return false;
  }
}

const stubLines = [
  "#!/usr/bin/env bash",
  "# Stub esbuild: records its arguments, writes the --outfile, and fails on the entry named by STUB_FAIL_ON.",
  "set -eu",
  String.raw`printf '%s\n' "$*" >>"$STUB_LOG"`,
  "outfile=",
  'for arg in "$@"; do',
  `  case "$arg" in --outfile=*) outfile=${SH}{arg#--outfile=} ;; esac`,
  "done",
  'mkdir -p -- "$(dirname -- "$outfile")"',
  String.raw`printf '/* stub */\n' >"$outfile"`,
  `if [ -n "${SH}{STUB_FAIL_ON:-}" ] && [ "$1" = "$STUB_FAIL_ON" ]; then`,
  "  exit 7",
  "fi",
];

describe("build-assets.sh release recipe", () => {
  let scratch: string;
  let appRoot: string;
  let stub: string;
  let log: string;

  beforeEach(async () => {
    scratch = await promises.mkdtemp(path.join(tmpdir(), "build-assets-"));
    appRoot = path.join(scratch, "apps", "ayokoding-www");
    await promises.mkdir(path.join(appRoot, "scripts"), { recursive: true });
    const script = path.join(appRoot, "scripts", "build-assets.sh");
    await promises.copyFile(scriptPath, script);
    await promises.chmod(script, EXECUTABLE_MODE);

    const dataDir = path.join(scratch, "libs", "ayokoding-data", "data");
    await promises.mkdir(dataDir, { recursive: true });
    const datasets = await embeddedDatasets();
    const writes = datasets.map(async (name) =>
      promises.writeFile(path.join(dataDir, name), `{"fixture":"${name}"}\n`),
    );
    try {
      await Promise.all(writes);
    } finally {
      // All writes must stop before the test can clean up the owned fixture directory.
      await Promise.allSettled(writes);
    }

    stub = path.join(scratch, "stub-esbuild");
    await promises.writeFile(stub, `${stubLines.join("\n")}\n`);
    await promises.chmod(stub, EXECUTABLE_MODE);
    log = path.join(scratch, "esbuild.log");
  });

  afterEach(async () => {
    await promises.rm(scratch, { recursive: true, force: true });
  });

  async function runScript(
    env: Readonly<Record<string, string>> = {},
    args: readonly string[] = [],
  ): Promise<ScriptResult> {
    return new Promise((resolve) => {
      // The env command adds the test variables to the inherited environment, so this file never reads process.env.
      const overrides = { ESBUILD_BIN: stub, STUB_LOG: log, ...env };
      const child = spawn(
        "env",
        [
          ...Object.entries(overrides).map(([key, value]: readonly [string, string]) => `${key}=${value}`),
          "bash",
          path.join(appRoot, "scripts", "build-assets.sh"),
          ...args,
        ],
        {
          // Started from the scratch root, not the app directory: the script must not depend on its caller's directory.
          cwd: scratch,
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      let stdout = "";
      let stderr = "";
      let failure: Readonly<NodeJS.ErrnoException> | undefined;
      child.stdout.setEncoding("utf8");
      child.stderr.setEncoding("utf8");
      child.stdout.on("data", (chunk: string) => {
        stdout += chunk;
      });
      child.stderr.on("data", (chunk: string) => {
        stderr += chunk;
      });
      child.once("error", (error: Readonly<Error>) => {
        failure = error;
      });
      child.once("close", (status, signal) => {
        resolve(
          failure === undefined ? { status, signal, stdout, stderr } : { status: null, signal: null, error: failure },
        );
      });
    });
  }

  async function calls(): Promise<string[]> {
    if (!(await pathExists(log))) {
      return [];
    }
    const contents = await promises.readFile(log, "utf8");
    return contents.trimEnd().split("\n");
  }

  it("is committed as an executable script", async () => {
    await expect(promises.access(scriptPath, constants.X_OK)).resolves.toBeUndefined();
  });

  it("bundles each embedded browser script as an IIFE into the embedded dist directory", async () => {
    const result = await runScript();
    expect(result.status, result.stderr).toBe(0);

    const embedded = await embeddedDistFiles();
    expect(embedded.length).toBeGreaterThan(0);

    const lines = await calls();
    expect(lines).toHaveLength(embedded.length);
    const entries = await Promise.all(
      lines.map(async (line) => {
        const [entry = ""] = line.split(" ");
        return { line, entry, present: await pathExists(path.join(appDir, entry)) };
      }),
    );
    for (const { line, entry, present } of entries) {
      expect(line).toContain("--bundle");
      expect(line).toContain("--minify");
      expect(line).toContain("--format=iife");
      expect(present, entry).toBe(true);
    }

    const outNames = lines.map((line) => {
      const match = /--outfile=internal\/adapters\/in\/web\/assets\/dist\/(?<output>\S+)/u.exec(line);
      return match?.[1] ?? "";
    });
    expect(outNames.toSorted()).toEqual(embedded.toSorted());

    const distDir = path.join(appRoot, "internal", "adapters", "in", "web", "assets", "dist");
    const outputs = await Promise.all(
      embedded.map(async (name) => ({
        name,
        present: await pathExists(path.join(distDir, name)),
      })),
    );
    for (const { name, present } of outputs) {
      expect(present, name).toBe(true);
    }
  });
  it("copies the shared datasets to the directory embed.go reads, and nothing else", async () => {
    const result = await runScript();
    expect(result.status, result.stderr).toBe(0);
    const dataDir = path.join(appRoot, "internal", "adapters", "out", "shareddata", "data");
    const datasets = await embeddedDatasets();
    const copiedNames = await promises.readdir(dataDir);
    expect(copiedNames.toSorted()).toEqual(datasets);
    const copies = await Promise.all(
      datasets.map(async (name) => ({
        name,
        contents: await promises.readFile(path.join(dataDir, name), "utf8"),
      })),
    );
    for (const { name, contents } of copies) {
      expect(contents).toBe(`{"fixture":"${name}"}\n`);
    }
  });

  it("prints one summary line on stderr", async () => {
    const result = await runScript();
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr?.trim().split("\n")).toHaveLength(1);
  });

  it("stops at the first failing esbuild with a non-zero status", async () => {
    const result = await runScript({ STUB_FAIL_ON: "assets/js/copy.ts" });
    expect(result.status).not.toBe(0);

    const lines = await calls();
    expect(lines).toHaveLength(EXPECTED_FAILED_BUILD_INVOCATIONS);
    expect(lines[1]?.split(" ")[0]).toBe("assets/js/copy.ts");
  });

  it("fails before any build when ESBUILD_BIN is not executable", async () => {
    const result = await runScript({ ESBUILD_BIN: path.join(scratch, "no-such-esbuild") });
    expect(result.status).not.toBe(0);
    expect(await calls()).toHaveLength(0);
  });

  it("rejects arguments and builds nothing", async () => {
    const result = await runScript({}, ["extra"]);
    expect(result.status).not.toBe(0);
    expect(await calls()).toHaveLength(0);
  });
});

interface BuildAssetsTarget {
  readonly executor: string;
  readonly options: { readonly command: string; readonly cwd: string };
  readonly cache: boolean;
  readonly outputs: readonly string[];
  readonly inputs: readonly string[];
}

function jsonField(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null || !(key in value)) {
    throw new TypeError(`missing project field: ${key}`);
  }
  const field: unknown = Reflect.get(value, key);
  return field;
}

function stringField(value: unknown, key: string): string {
  const field = jsonField(value, key);
  if (typeof field !== "string") {
    throw new TypeError(`project field is not a string: ${key}`);
  }
  return field;
}

function isStringList(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === "string");
}

function listField(value: unknown, key: string): readonly string[] {
  const field = jsonField(value, key);
  if (!isStringList(field)) {
    throw new TypeError(`project field is not a string list: ${key}`);
  }
  return field;
}

async function readBuildAssetsTarget(): Promise<BuildAssetsTarget> {
  const project: unknown = JSON.parse(await promises.readFile(projectPath, "utf8"));
  const target = jsonField(jsonField(project, "targets"), "build:assets");
  const options = jsonField(target, "options");
  const cache = jsonField(target, "cache");
  if (typeof cache !== "boolean") {
    throw new TypeError("project target cache is not a boolean");
  }
  return {
    executor: stringField(target, "executor"),
    options: { command: stringField(options, "command"), cwd: stringField(options, "cwd") },
    cache,
    outputs: listField(target, "outputs"),
    inputs: listField(target, "inputs"),
  };
}

describe("project.json build:assets target", () => {
  let target: BuildAssetsTarget;
  beforeAll(async () => {
    target = await readBuildAssetsTarget();
  });

  it("runs the shared script from the app directory", () => {
    expect(target.executor).toBe("nx:run-commands");
    expect(target.options.command).toBe("./scripts/build-assets.sh");
    expect(target.options.cwd).toBe("apps/ayokoding-www");
  });

  it("keeps its outputs and cache, and lists the script and the datasets it copies as inputs", () => {
    expect(target.cache).toBe(true);
    expect(target.outputs).toEqual([
      "{projectRoot}/internal/adapters/in/web/assets/dist",
      "{projectRoot}/internal/adapters/out/shareddata/data",
    ]);
    expect(target.inputs).toContain("{projectRoot}/scripts/**/*");
    expect(target.inputs).toContain("{workspaceRoot}/libs/ayokoding-data/data/**/*");
  });

  it("no longer carries the inline esbuild chain or the inline data copy", () => {
    expect(target.options.command).not.toMatch(/esbuild|--outfile|libs\/ayokoding-data/u);
  });
});
