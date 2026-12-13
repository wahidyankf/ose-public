import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// Offline contract test for scripts/build-assets.sh, the one release-build recipe for ayokoding-web. Each run goes
// against a scratch tree with a stub esbuild that records its arguments and writes its --outfile, so no real bundle is
// built and the checkout is never written.
const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const scriptPath = join(appDir, "scripts", "build-assets.sh");
const serverPath = join(appDir, "internal", "adapters", "in", "web", "server.go");
const embedPath = join(appDir, "internal", "adapters", "out", "shareddata", "embed.go");
const projectPath = join(appDir, "project.json");

const distPrefix = "assets/dist/";

// The go:embed directive in server.go that names the bundled browser scripts.
function embeddedDistFiles(): string[] {
  const directive = readFileSync(serverPath, "utf8")
    .split("\n")
    .find((line) => line.startsWith("//go:embed ") && line.includes(distPrefix));
  if (directive === undefined) {
    throw new Error("server.go has no go:embed directive for assets/dist");
  }
  return directive
    .split(/\s+/)
    .filter((token) => token.startsWith(distPrefix))
    .map((token) => token.slice(distPrefix.length));
}

// The shared datasets embed.go reads by name.
function embeddedDatasets(): string[] {
  const names = [...readFileSync(embedPath, "utf8").matchAll(/"data\/([^"]+\.json)"/g)].map((match) => match[1]);
  return [...new Set(names)].sort();
}

const stubLines = [
  "#!/usr/bin/env bash",
  "# Stub esbuild: records its arguments, writes the --outfile, and fails on the entry named by STUB_FAIL_ON.",
  "set -eu",
  'printf \'%s\\n\' "$*" >>"$STUB_LOG"',
  "outfile=",
  'for arg in "$@"; do',
  '  case "$arg" in --outfile=*) outfile=${arg#--outfile=} ;; esac',
  "done",
  'mkdir -p -- "$(dirname -- "$outfile")"',
  "printf '/* stub */\\n' >\"$outfile\"",
  'if [ -n "${STUB_FAIL_ON:-}" ] && [ "$1" = "$STUB_FAIL_ON" ]; then',
  "  exit 7",
  "fi",
];

describe("build-assets.sh release recipe", () => {
  let scratch: string;
  let appRoot: string;
  let stub: string;
  let log: string;

  beforeEach(() => {
    scratch = mkdtempSync(join(tmpdir(), "build-assets-"));
    appRoot = join(scratch, "apps", "ayokoding-web");
    mkdirSync(join(appRoot, "scripts"), { recursive: true });
    writeFileSync(join(appRoot, "scripts", "build-assets.sh"), readFileSync(scriptPath));
    chmodSync(join(appRoot, "scripts", "build-assets.sh"), 0o755);

    const dataDir = join(scratch, "libs", "ayokoding-data", "data");
    mkdirSync(dataDir, { recursive: true });
    for (const name of embeddedDatasets()) {
      writeFileSync(join(dataDir, name), `{"fixture":"${name}"}\n`);
    }

    stub = join(scratch, "stub-esbuild");
    writeFileSync(stub, stubLines.join("\n") + "\n");
    chmodSync(stub, 0o755);
    log = join(scratch, "esbuild.log");
  });

  afterEach(() => {
    rmSync(scratch, { recursive: true, force: true });
  });

  function runScript(env: Record<string, string> = {}, args: string[] = []) {
    return spawnSync("bash", [join(appRoot, "scripts", "build-assets.sh"), ...args], {
      // Started from the scratch root, not the app directory: the script must not depend on its caller's directory.
      cwd: scratch,
      env: { ...process.env, ESBUILD_BIN: stub, STUB_LOG: log, ...env },
      encoding: "utf8",
    });
  }

  function calls(): string[] {
    return existsSync(log) ? readFileSync(log, "utf8").trimEnd().split("\n") : [];
  }

  it("is committed as an executable script", () => {
    expect(statSync(scriptPath).mode & 0o111).not.toBe(0);
  });

  it("bundles each embedded browser script as an IIFE into the embedded dist directory", () => {
    const result = runScript();
    expect(result.status, result.stderr).toBe(0);

    const embedded = embeddedDistFiles();
    expect(embedded.length).toBeGreaterThan(0);

    const lines = calls();
    expect(lines).toHaveLength(embedded.length);
    for (const line of lines) {
      expect(line).toContain("--bundle");
      expect(line).toContain("--minify");
      expect(line).toContain("--format=iife");
      const entry = line.split(" ")[0];
      expect(existsSync(join(appDir, entry)), entry).toBe(true);
    }

    const outNames = lines.map((line) => {
      const match = line.match(/--outfile=internal\/adapters\/in\/web\/assets\/dist\/(\S+)/);
      return match ? match[1] : "";
    });
    expect([...outNames].sort()).toEqual([...embedded].sort());

    const distDir = join(appRoot, "internal", "adapters", "in", "web", "assets", "dist");
    for (const name of embedded) {
      expect(existsSync(join(distDir, name)), name).toBe(true);
    }
  });

  it("copies the shared datasets to the directory embed.go reads, and nothing else", () => {
    const result = runScript();
    expect(result.status, result.stderr).toBe(0);

    const dataDir = join(appRoot, "internal", "adapters", "out", "shareddata", "data");
    expect(readdirSync(dataDir).sort()).toEqual(embeddedDatasets());
    for (const name of embeddedDatasets()) {
      expect(readFileSync(join(dataDir, name), "utf8")).toBe(`{"fixture":"${name}"}\n`);
    }
  });

  it("prints one summary line on stderr", () => {
    const result = runScript();
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr.trim().split("\n")).toHaveLength(1);
  });

  it("stops at the first failing esbuild with a non-zero status", () => {
    const result = runScript({ STUB_FAIL_ON: "assets/js/copy.ts" });
    expect(result.status).not.toBe(0);

    const lines = calls();
    expect(lines).toHaveLength(2);
    expect(lines[1].split(" ")[0]).toBe("assets/js/copy.ts");
  });

  it("fails before any build when ESBUILD_BIN is not executable", () => {
    const result = runScript({ ESBUILD_BIN: join(scratch, "no-such-esbuild") });
    expect(result.status).not.toBe(0);
    expect(calls()).toHaveLength(0);
  });

  it("rejects arguments and builds nothing", () => {
    const result = runScript({}, ["extra"]);
    expect(result.status).not.toBe(0);
    expect(calls()).toHaveLength(0);
  });
});

describe("project.json build:assets target", () => {
  const target = JSON.parse(readFileSync(projectPath, "utf8")).targets["build:assets"];

  it("runs the shared script from the app directory", () => {
    expect(target.executor).toBe("nx:run-commands");
    expect(target.options.command).toBe("./scripts/build-assets.sh");
    expect(target.options.cwd).toBe("apps/ayokoding-web");
  });

  it("keeps its outputs and cache, and lists the script and the datasets it copies as inputs", () => {
    expect(target.cache).toBe(true);
    expect(target.outputs).toEqual(["{projectRoot}/internal/adapters/in/web/assets/dist"]);
    expect(target.inputs).toContain("{projectRoot}/scripts/**/*");
    expect(target.inputs).toContain("{workspaceRoot}/libs/ayokoding-data/data/**/*");
  });

  it("no longer carries the inline esbuild chain or the inline data copy", () => {
    expect(target.options.command).not.toMatch(/esbuild|--outfile|libs\/ayokoding-data/);
  });
});
