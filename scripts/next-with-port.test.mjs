// Copyright (c) 2026 wahidyankf
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { env as inheritedEnvironment } from "node:process";

// The wrapper runs from the repository, with each fixture project as its working directory, so its lines count.
const EXECUTABLE_MODE = 0o755;
const EXIT_STATUS = 7;
const wrapper = fileURLToPath(new URL("next-with-port.mjs", import.meta.url));
const ECHO = String.raw`process.stdout.write(JSON.stringify({ argv: process.argv.slice(2), port: process.env.PORT }) + "\n");`;

/**
 * @param {string} prefix
 * @returns {string}
 */
function tempDir(prefix) {
  return mkdtempSync(path.join(os.tmpdir(), prefix));
}

/**
 * Run a test body in a fixture project whose node_modules/next/dist/bin/next runs the given source.
 * @param {(root: string) => void} body
 * @param {string} [source]
 */
function inProject(body, source = ECHO) {
  const root = tempDir("next-with-port-");
  try {
    mkdirSync(path.join(root, "node_modules/next/dist/bin"), { recursive: true });
    writeFileSync(path.join(root, "node_modules/next/dist/bin/next"), source);
    body(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/**
 * @param {string} cwd
 * @param {string[]} args
 * @param {Record<string, string>} [env]
 * @returns {import("node:child_process").SpawnSyncReturns<string>}
 */
function run(cwd, args, env = {}) {
  return spawnSync(process.execPath, [wrapper, ...args], {
    cwd,
    encoding: "utf8",
    env: { PATH: inheritedEnvironment.PATH ?? "", ...env },
  });
}

const BASE = ["--env", "OSE_WWW_PORT", "--default", "3100"];

test("dev gives the flag port to Next and forwards the other arguments", () => {
  inProject((root) => {
    const result = run(root, ["dev", ...BASE, "--port", "4000", "--turbopack"]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { argv: ["dev", "--port", "4000", "--turbopack"], port: "4000" });
  });
});

test("start takes the prefixed environment variable over the compiled-in default", () => {
  inProject((root) => {
    const result = run(root, ["start", ...BASE], { OSE_WWW_PORT: "5000" });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { argv: ["start", "--port", "5000"], port: "5000" });
  });
});

test("start falls back to the compiled-in default when no flag or variable is set", () => {
  inProject((root) => {
    const result = run(root, ["start", ...BASE]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { argv: ["start", "--port", "3100"], port: "3100" });
  });
});

test("joined name=value options are read and never forwarded", () => {
  inProject((root) => {
    const result = run(root, ["start", "--env=OSE_WWW_PORT", "--default=3200", "--port=4100", "-H=localhost"]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { argv: ["start", "--port", "4100", "-H=localhost"], port: "4100" });
  });
});

test("a trailing option with no value is read as absent", () => {
  inProject((root) => {
    const result = run(root, ["dev", ...BASE, "--port"]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { argv: ["dev", "--port", "3100"], port: "3100" });
  });
});

test("an invalid flag port fails and names the flag", () => {
  inProject((root) => {
    const result = run(root, ["dev", ...BASE, "--port", "abc"]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /next-with-port: env-loader: --port supplied an invalid port "abc"/u);
  });
});

test("an invalid environment port fails and names the variable", () => {
  inProject((root) => {
    const result = run(root, ["dev", ...BASE], { OSE_WWW_PORT: "70000" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /OSE_WWW_PORT supplied an invalid port "70000"/u);
  });
});

test("a missing --env or --default fails before anything starts", () => {
  inProject((root) => {
    const noEnv = run(root, ["dev", "--default", "3100"]);
    assert.equal(noEnv.status, 1);
    assert.match(noEnv.stderr, /missing required --env/u);
    const noDefault = run(root, ["dev", "--env", "OSE_WWW_PORT"]);
    assert.equal(noDefault.status, 1);
    assert.match(noDefault.stderr, /missing required --default/u);
    const none = run(root, []);
    assert.equal(none.status, 1);
    assert.match(none.stderr, /missing required --env/u);
  });
});

test("a run with no mode and no --server fails", () => {
  inProject((root) => {
    const result = run(root, [...BASE]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /missing mode/u);
  });
});

test("a startup failure that is not an Error is still reported", () => {
  // Nothing in the resolver throws a non-Error, so a preload makes reading the port variable do it.
  const preload = [
    "const real = process.env;",
    "process.env = new Proxy(real, { get(target, key) {",
    '  if (key === "OSE_WWW_PORT") { throw "the port variable is unreadable"; }',
    "  return Reflect.get(target, key);",
    "} });",
  ].join("\n");
  inProject((root) => {
    const url = `data:text/javascript,${encodeURIComponent(preload)}`;
    const result = spawnSync(process.execPath, ["--import", url, wrapper, "dev", ...BASE], {
      cwd: root,
      encoding: "utf8",
      env: { PATH: inheritedEnvironment.PATH ?? "" },
    });
    assert.equal(result.status, 1);
    assert.equal(result.stderr, "next-with-port: the port variable is unreadable\n");
  });
});

test("--server imports the standalone server with PORT set to the resolved port", () => {
  inProject((root) => {
    writeFileSync(path.join(root, "server.js"), 'process.stdout.write("served " + process.env.PORT + "\\n");\n');
    const result = run(root, [...BASE, "--server", "server.js", "--port", "4300"]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "served 4300\n");
  });
});

test("without an installed Next package the wrapper runs next from PATH", () => {
  const root = tempDir("next-with-port-path-");
  const bin = tempDir("next-with-port-bin-");
  try {
    const shim = path.join(bin, "next");
    writeFileSync(shim, `#!/usr/bin/env node\n${ECHO}\n`);
    chmodSync(shim, EXECUTABLE_MODE);
    const result = run(root, ["dev", ...BASE], { PATH: bin + path.delimiter + (inheritedEnvironment.PATH ?? "") });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { argv: ["dev", "--port", "3100"], port: "3100" });
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(bin, { recursive: true, force: true });
  }
});

test("a Next package that resolves outside the dependency roots is refused", () => {
  const outside = tempDir("next-with-port-outside-");
  const root = tempDir("next-with-port-link-");
  try {
    mkdirSync(path.join(outside, "dist/bin"), { recursive: true });
    writeFileSync(path.join(outside, "dist/bin/next"), ECHO);
    mkdirSync(path.join(root, "node_modules"));
    symlinkSync(outside, path.join(root, "node_modules/next"));
    const result = run(root, ["dev", ...BASE]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Next package outside the local or workspace dependency roots/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(outside, { recursive: true, force: true });
  }
});

test("a Next package without its CLI is refused", () => {
  const root = tempDir("next-with-port-nocli-");
  try {
    mkdirSync(path.join(root, "node_modules/next"), { recursive: true });
    const result = run(root, ["dev", ...BASE]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Next CLI is missing from its installed package/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a Next CLI that links outside its package is refused", () => {
  const outside = tempDir("next-with-port-cli-");
  const root = tempDir("next-with-port-cli-link-");
  try {
    writeFileSync(path.join(outside, "next"), ECHO);
    mkdirSync(path.join(root, "node_modules/next/dist/bin"), { recursive: true });
    symlinkSync(path.join(outside, "next"), path.join(root, "node_modules/next/dist/bin/next"));
    const result = run(root, ["dev", ...BASE]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Next CLI outside its installed package/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(outside, { recursive: true, force: true });
  }
});

test("a Next CLI that is not a file is refused", () => {
  const root = tempDir("next-with-port-dir-");
  try {
    mkdirSync(path.join(root, "node_modules/next/dist/bin/next"), { recursive: true });
    const result = run(root, ["dev", ...BASE]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Next CLI is not a file/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the child's exit status is the wrapper's exit status", () => {
  inProject((root) => {
    const result = run(root, ["dev", ...BASE]);
    assert.equal(result.status, 0);
  }, ECHO);
  inProject((root) => {
    const result = run(root, ["dev", ...BASE]);
    assert.equal(result.status, EXIT_STATUS);
  }, "process.exit(7);\n");
});

test("a child killed by a signal makes the wrapper die by the same signal", () => {
  inProject((root) => {
    const result = run(root, ["dev", ...BASE]);
    assert.equal(result.signal, "SIGTERM");
  }, 'process.kill(process.pid, "SIGTERM");\n');
});

test("SIGINT sent to the wrapper reaches the Next child and the wrapper re-raises it", async () => {
  const root = tempDir("next-with-port-sigint-");
  try {
    mkdirSync(path.join(root, "node_modules/next/dist/bin"), { recursive: true });
    writeFileSync(
      path.join(root, "node_modules/next/dist/bin/next"),
      'process.stdout.write("ready\\n");\nsetInterval(() => {}, 1000);\n',
    );
    /** @type {Promise<string | null>} */
    const pending = new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [wrapper, "dev", ...BASE], {
        cwd: root,
        env: { PATH: inheritedEnvironment.PATH ?? "" },
      });
      let output = "";
      let interrupted = false;
      child.stdout.on("data", (chunk) => {
        output += String(chunk);
        if (output.includes("ready") && !interrupted) {
          interrupted = true;
          child.kill("SIGINT");
        }
      });
      child.on("error", reject);
      child.on("exit", (_code, exitSignal) => resolve(exitSignal));
    });
    const signal = await pending;
    assert.equal(signal, "SIGINT");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
