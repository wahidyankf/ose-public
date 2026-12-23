#!/usr/bin/env node
/**
 * Single entrypoint that gives every Next.js app in this repo the same runtime port contract as
 * the F# backends: an explicit `--port` flag wins, then the app's own prefixed environment
 * variable, then its compiled-in default.
 *
 * Why a wrapper exists at all: Next's CLI resolves its port from `--port` or a bare `PORT`, and an
 * explicit `--port` on the command line always outranks `PORT`. Every app's `project.json` used to
 * pass `--port <literal>`, which meant no environment variable could move the listener. Next's
 * standalone `server.js` reads `process.env.PORT` and parses no flags. The wrapper resolves the
 * port for both server forms so local development and the image behave identically.
 *
 * Usage:
 *   node scripts/next-with-port.mjs dev   --env OSE_WWW_PORT --default 3100 [--port 4000]
 *   node scripts/next-with-port.mjs start --env OSE_WWW_PORT --default 3100 [--port 4000]
 *   node scripts/next-with-port.mjs --env OSE_WWW_PORT --default 3100 --server apps/<app>/server.js
 *
 * The `--server` form is the standalone-image path: it sets `process.env.PORT` and then imports the
 * generated server, which is the only knob that server exposes.
 *
 * PROCESS SHAPE: the `--server` form stays single-process — it imports the standalone server into
 * this very process. The `dev`/`start` form must spawn, because Next's CLI is a separate binary and
 * Node has no `execve`, so the wrapper stays resident as the child's parent for the process's whole
 * life. Signals are forwarded and re-raised so an orchestrator still sees the conventional
 * 128+N status rather than a synthesised exit code.
 *
 * CONTAINER REQUIREMENT: the resolver is imported by a path relative to THIS file, so any image
 * using this wrapper must COPY both `scripts/next-with-port.mjs` and
 * `libs/ts-env-loader/src/port-resolver.ts`, preserving their relative layout. `port-resolver.ts`
 * is deliberately dependency-free (no `dotenv`, no `node:fs`) so it needs no `node_modules` — see
 * its own header. Node strips the TypeScript types natively, so there is no build step.
 */
import { spawn } from "node:child_process";
import { existsSync, realpathSync, statSync } from "node:fs";
import path from "node:path";

import { resolvePort } from "../libs/ts-env-loader/src/port-resolver.ts";

const scriptDir = import.meta.dirname;

/**
 * Reads `--name value` out of argv. Deliberately minimal: this wrapper takes a fixed, known set of
 * options from project.json and Dockerfiles, not arbitrary user input, so a full parser would be
 * more machinery than the job needs.
 * @param {string[]} argv - Arguments passed to the wrapper.
 * @param {string} name - Option name without the leading dashes.
 * @returns {string | undefined}
 */
function option(argv, name) {
  const index = argv.indexOf(`--${name}`);
  if (index !== -1 && index + 1 < argv.length) {
    return argv[index + 1];
  }
  const joined = argv.find((arg) => arg.startsWith(`--${name}=`));
  return joined === undefined ? undefined : joined.slice(`--${name}=`.length);
}

/**
 * @param {string} message - Startup failure message.
 * @returns {never}
 */
function fail(message) {
  process.stderr.write(`next-with-port: ${message}\n`);
  process.exit(1);
}

/**
 * @param {string} root - A resolved directory path.
 * @param {string} candidate - A resolved path to a descendant.
 * @returns {boolean}
 */
function isWithin(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative !== "" && relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

/**
 * Resolve Next's JavaScript bin from the installed package, without searching ancestor installations.
 * @returns {string}
 */
function resolveNextBin() {
  const moduleRoots = [path.join(process.cwd(), "node_modules"), path.join(scriptDir, "..", "node_modules")]
    .filter((directory) => existsSync(directory))
    .map((directory) => realpathSync(directory));

  for (const directory of moduleRoots) {
    const packagePath = path.join(directory, "next");
    if (!existsSync(packagePath)) {
      continue;
    }
    // The pnpm layout links the application's package into the workspace's virtual store.
    const packageRoot = realpathSync(packagePath);
    if (!moduleRoots.some((root) => isWithin(root, packageRoot))) {
      fail("Next package outside the local or workspace dependency roots");
    }
    // Next's package manifest declares dist/bin/next as its CLI entry.
    const binPath = path.join(packageRoot, "dist", "bin", "next");
    if (!existsSync(binPath)) {
      fail("Next CLI is missing from its installed package");
    }
    const binary = realpathSync(binPath);
    if (!isWithin(packageRoot, binary)) {
      fail("Next CLI outside its installed package");
    }
    if (!statSync(binary).isFile()) {
      fail("Next CLI is not a file");
    }
    return binary;
  }

  return "next";
}

const nodeArgumentPrefix = 2;
const argv = process.argv.slice(nodeArgumentPrefix);
const mode = argv[0] !== undefined && !argv[0].startsWith("--") ? argv[0] : undefined;
const envVar = option(argv, "env");
const fallbackRaw = option(argv, "default");
const serverPath = option(argv, "server");
const flag = option(argv, "port");

if (envVar === undefined) {
  fail("missing required --env <PREFIXED_PORT_VARIABLE>");
}
if (fallbackRaw === undefined) {
  fail("missing required --default <port>");
}

let port;
try {
  port = resolvePort({ flag, envVar, fallback: Number(fallbackRaw) });
} catch (error) {
  // The resolver's message already names the offending knob and the legal range.
  fail(error instanceof Error ? error.message : String(error));
}

// Next's standalone server and `next start` both read PORT; setting it here means the resolved
// value reaches either shape without the caller caring which one it got.
process.env.PORT = String(port);

if (serverPath === undefined) {
  if (mode === undefined) {
    fail("missing mode: expected `dev` or `start` (or --server <path> for a standalone image)");
  }

  const nextBin = resolveNextBin();

  // Everything after the recognised options is forwarded to Next untouched, so app-specific flags
  // (--turbopack, --experimental-https, -H) keep working.
  const recognised = new Set(["--env", "--default", "--server", "--port"]);
  /** @type {string[]} */
  const passthrough = [];
  for (let index = mode === undefined ? 0 : 1; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined) {
      break;
    }
    if (recognised.has(arg)) {
      index += 1;
      continue;
    }
    if ([...recognised].some((name) => arg.startsWith(`${name}=`))) {
      continue;
    }
    passthrough.push(arg);
  }

  // The pnpm .bin/next entry is a shell script. Invoke the installed JavaScript CLI with this process's
  // Node binary so the child PID belongs to Next itself and signal forwarding reaches the server.
  // The bare executable fallback uses PATH when neither dependency root contains Next.
  const child =
    nextBin === "next"
      ? spawn(nextBin, [mode, "--port", String(port), ...passthrough], {
          stdio: "inherit",
          env: process.env,
        })
      : spawn(process.execPath, [nextBin, mode, "--port", String(port), ...passthrough], {
          stdio: "inherit",
          env: process.env,
        });

  // Forward the signals a developer (Ctrl-C) or a container runtime (container stop) actually sends,
  // so the Next server shuts down instead of being orphaned when this wrapper exits.
  /** @type {NodeJS.Signals[]} */
  const forwardedSignals = ["SIGINT", "SIGTERM"];
  for (const signal of forwardedSignals) {
    process.on(signal, () => child.kill(signal));
  }

  child.on("exit", (code, signal) => {
    if (signal !== null) {
      // Re-raise the same signal against this process rather than exiting 1, so the wrapper reports
      // the conventional 128+N status. Collapsing every signal to 1 would make a normal `container
      // stop` (SIGTERM) look like a crash to any orchestrator reading the container's exit code.
      process.removeAllListeners(signal);
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });
} else {
  // Standalone image path: no child process, no Next CLI — just boot the generated server with the
  // environment it expects.
  await import(path.resolve(process.cwd(), serverPath));
}
