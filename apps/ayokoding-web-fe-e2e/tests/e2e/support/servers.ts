// Owned-server helpers for the Playwright E2E adapter. The suite never
// touches a developer's listeners: the Go binary under test is started by the
// Playwright webServer on 3191, and anything else the suite needs (the old
// origin stub on 3101, launcher binaries on free ports) is started here and
// closed by the lifecycle hook.

import { createServer } from "node:http";

import { spawn } from "node:child_process";
import { promises } from "node:fs";
import net from "node:net";
import path from "node:path";
import { expect } from "@playwright/test";
import { hostEnv } from "./env";

const STARTUP_TIMEOUT_EXIT_CODE = 124;
const COMMAND_TIMEOUT_MS = 15_000;
const SERVER_READY_TIMEOUT_MS = 15_000;
const SERVER_READY_POLL_MS = 200;
const DEFAULT_PORT_PROBE_TIMEOUT_MS = 5000;

type ChildProcess = ReturnType<typeof spawn>;

type Server = ReturnType<typeof createServer>;

const HTTP_STATUS_OK = 200;
const HTTP_STATUS_INTERNAL_SERVER_ERROR = 500;

// The `appBinaryPath` helper resolves the built Go server from either the project
// directory (the `test:e2e` working directory) or the workspace root.
async function binaryExists(candidate: string): Promise<boolean> {
  try {
    await promises.access(candidate);
    return true;
  } catch {
    return false;
  }
}

export async function appBinaryPath(): Promise<string> {
  const projectRelativeBinary = path.resolve(globalThis.process.cwd(), "..", "ayokoding-web", "dist", "ayokoding-web");
  if (await binaryExists(projectRelativeBinary)) {
    return projectRelativeBinary;
  }
  const workspaceBinary = path.resolve(globalThis.process.cwd(), "apps", "ayokoding-web", "dist", "ayokoding-web");
  return (await binaryExists(workspaceBinary)) ? workspaceBinary : projectRelativeBinary;
}

// The `freePort` helper returns an available loopback port for launcher scenarios.
export async function freePort(): Promise<number> {
  const probe = net.createServer();
  await new Promise<void>((resolve) => {
    probe.listen(0, "127.0.0.1", resolve);
  });
  const address = probe.address();
  const port = typeof address === "object" && address !== null ? address.port : 0;
  await new Promise<void>((resolve, reject) => {
    probe.close((error?: Readonly<Error>) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
  expect(port, "no free loopback port").toBeGreaterThan(0);
  return port;
}

export interface SpawnedBinary {
  port: number;
  url: string;
  env: Record<string, string>;
  args: string[];
  stderr: () => string;
  close: () => Promise<void>;
}

// The `spawnExpectExit` helper runs the built binary once and captures its exit, for the
// invalid-configuration scenarios that must fail before accepting requests.
export async function spawnExpectExit(
  args: readonly string[],
  env: Readonly<Record<string, string>>,
): Promise<{ code: number; stderr: string }> {
  const child: ChildProcess = spawn(await appBinaryPath(), args, {
    env: { ...hostEnv(), ...env },
  });
  let errors = "";
  child.stderr?.on("data", (chunk: Readonly<Pick<Buffer, "toString">>) => {
    errors += chunk.toString();
  });
  const code: number = await new Promise((resolve) => {
    const timer = globalThis.setTimeout(() => {
      child.kill("SIGKILL");
      resolve(STARTUP_TIMEOUT_EXIT_CODE);
    }, COMMAND_TIMEOUT_MS);
    child.on("exit", (exitCode) => {
      globalThis.clearTimeout(timer);
      resolve(exitCode ?? 0);
    });
  });
  return { code, stderr: errors };
}

// The `resolvePort` helper mirrors the server's listener precedence: an explicit --port
// flag wins, then AYOKODING_WEB_PORT, then 3102.
function resolvePort(env: Readonly<Record<string, string>>, args: readonly string[]): number {
  let port = 3102;
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--port" && index + 1 < args.length) {
      port = Number(args[index + 1]);
    } else if (args[index]?.startsWith("--port=") === true) {
      port = Number(args[index]?.slice("--port=".length));
    }
  }
  if (!args.some((argument) => argument.startsWith("--port")) && env.AYOKODING_WEB_PORT !== undefined) {
    port = Number(env.AYOKODING_WEB_PORT);
  }
  return port;
}

// The `spawnBinary` helper starts the built Go server once and waits until it answers. The
// server resolves its listener exactly like production: an explicit --port
// flag wins, then AYOKODING_WEB_PORT, then 3102. There is no retry: a port
// that another process took first (Go stderr `bind: address already in use`)
// fails the spawn with the server's stderr, and the scenario reports it. The
// returned handle owns cleanup through its close function.
export async function spawnBinary(
  env: Readonly<Record<string, string>>,
  args: readonly string[] = [],
): Promise<SpawnedBinary> {
  const port = resolvePort(env, args);
  const url = `http://127.0.0.1:${port}`;
  const child: ChildProcess = spawn(await appBinaryPath(), args, {
    env: { ...hostEnv(), ...env },
  });
  let errors = "";
  child.stderr?.on("data", (chunk: Readonly<Pick<Buffer, "toString">>) => {
    errors += chunk.toString();
  });
  const deadline = Date.now() + SERVER_READY_TIMEOUT_MS;
  const probe = async (): Promise<SpawnedBinary> => {
    try {
      const httpResponse = await globalThis.fetch(`${url}/en`);
      await httpResponse.text().catch(() => {
        // The listener has already answered HTTP; body disposal errors do not affect the probe.
      });
      // Ready means the listener answers HTTP. The status is each scenario's assertion: the unavailable-catalog
      // fixture answers 500 at /en by design (AYB-009), so a 200 requirement would never pass for it.
      return {
        port,
        url,
        env: { ...env },
        args: [...args],
        stderr: () => errors,
        close: async () => {
          child.kill("SIGTERM");
        },
      };
    } catch {
      // Not listening yet.
    }
    if (Date.now() > deadline || child.exitCode !== null) {
      child.kill("SIGKILL");
      throw new Error(`Go server on ${port} never became ready: ${errors}`);
    }
    await new Promise((resolve) => {
      globalThis.setTimeout(resolve, SERVER_READY_POLL_MS);
    });
    return probe();
  };
  return probe();
}

export interface StubServer {
  port: number;
  close: () => Promise<void>;
}

type ExternalStubResponse = Readonly<{
  writeHead: (statusCode: number, headers: Readonly<Record<string, string>>) => unknown;
  end: (body: string) => unknown;
}>;

// The `startExternalStub` helper binds the old-origin stub responder the godog
// integration driver also stubs: a static external page, owned by the
// scenario and closed by the lifecycle hook.
export async function startExternalStub(port: number): Promise<StubServer> {
  const server: Server = createServer((_request: unknown, response: ExternalStubResponse) => {
    response.writeHead(HTTP_STATUS_OK, { "Content-Type": "text/html; charset=utf-8" });
    response.end("<html><body>external</body></html>");
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  return {
    port,
    close: async () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
      }),
  };
}

// The `portAnswers` helper reports whether a loopback listener answers on the port. The probe is bounded: a listener that accepts
// the connection and never answers (a hung process) reads as not answering after the timeout, instead of holding the
// scenario until the test's own timeout.
export async function portAnswers(port: number, timeoutMs = DEFAULT_PORT_PROBE_TIMEOUT_MS): Promise<boolean> {
  try {
    const response = await globalThis.fetch(`http://127.0.0.1:${port}/en`, {
      signal: globalThis.AbortSignal.timeout(timeoutMs),
    });
    await response.text().catch(() => {
      // The listener has already answered HTTP; body disposal errors do not affect the probe.
    });
    return response.status < HTTP_STATUS_INTERNAL_SERVER_ERROR;
  } catch {
    return false;
  }
}
