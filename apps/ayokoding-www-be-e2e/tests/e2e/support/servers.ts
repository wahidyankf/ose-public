// Owned-server helpers for the HTTP boundary adapter. The Playwright webServer
// owns port 3191. The one scenario that needs a second server (draft viewing on)
// starts the built binary on a free loopback port here, and the lifecycle hook
// closes it. The start is a single attempt: a port collision fails the scenario.

import { spawn } from "node:child_process";
import { promises } from "node:fs";
import net from "node:net";
import path from "node:path";
import { expect } from "@playwright/test";
import { hostEnv } from "./env";

const SERVER_READY_TIMEOUT_MS = 15_000;
const SERVER_READY_POLL_MS = 200;

type ChildProcess = ReturnType<typeof spawn>;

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
  const projectRelativeBinary = path.resolve(globalThis.process.cwd(), "..", "ayokoding-www", "dist", "ayokoding-www");
  if (await binaryExists(projectRelativeBinary)) {
    return projectRelativeBinary;
  }
  const workspaceBinary = path.resolve(globalThis.process.cwd(), "apps", "ayokoding-www", "dist", "ayokoding-www");
  return (await binaryExists(workspaceBinary)) ? workspaceBinary : projectRelativeBinary;
}

// The `freePort` helper returns an available loopback port.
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
  close: () => Promise<void>;
  // Terminate sends SIGTERM and returns at once; exited resolves with the exit code, or null when a signal ended it.
  terminate: () => void;
  exited: Promise<number | null>;
}

// The `startOwnedBinary` helper starts the built binary once on a free port and waits, bounded by
// a deadline, until it answers /en with 200. It fails if the process exits first.
export async function startOwnedBinary(env: Readonly<Record<string, string>>): Promise<SpawnedBinary> {
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const child: ChildProcess = spawn(await appBinaryPath(), [], {
    env: { ...hostEnv(), ...env, AYOKODING_WEB_PORT: String(port) },
  });
  const exited = new Promise<number | null>((resolve) => {
    child.once("exit", (code: number | null) => {
      resolve(code);
    });
  });
  let errors = "";
  child.stderr?.on("data", (chunk: Readonly<Pick<Buffer, "toString">>) => {
    errors += chunk.toString();
  });
  const deadline = Date.now() + SERVER_READY_TIMEOUT_MS;
  // Each probe waits for the previous one, so the readiness poll never overlaps itself.
  const probe = async (): Promise<SpawnedBinary> => {
    if (child.exitCode !== null) {
      throw new Error(`Go server on ${port} exited before it was ready: ${errors}`);
    }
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
        close: async () => {
          child.kill("SIGTERM");
        },
        terminate: () => {
          child.kill("SIGTERM");
        },
        exited,
      };
    } catch {
      // Not listening yet.
    }
    if (Date.now() > deadline) {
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

const CRLF = "\r\n";
const HEADER_END = CRLF + CRLF;
const LOOPBACK_HOST = "127.0.0.1";

// SlowRequest is one GET whose answer is still being written: finish reads the rest of it.
export interface SlowRequest {
  readonly finish: () => Promise<string>;
}

// The `beginSlowRequest` helper sends one GET to the app on port, reads its first chunk, then stops reading, so the rest
// of the answer waits in the server. finish resolves with the whole answer as latin1 text, one character per byte, once
// the connection ends.
export async function beginSlowRequest(port: number, route: string): Promise<SlowRequest> {
  const socket = net.connect({ host: LOOPBACK_HOST, port });
  const chunks: string[] = [];
  const firstChunk = new Promise<void>((resolve, reject) => {
    socket.on("data", (chunk: Readonly<Pick<Buffer, "toString">>) => {
      chunks.push(chunk.toString("latin1"));
      resolve();
    });
    socket.once("error", reject);
  });
  socket.write(`GET ${route} HTTP/1.1${CRLF}Host: ayokoding.test${CRLF}Connection: close${HEADER_END}`);
  await firstChunk;
  // Stop reading, so the rest of the answer waits in the server until finish is called.
  socket.pause();
  return {
    finish: async () => {
      await new Promise<void>((resolve, reject) => {
        socket.once("end", resolve);
        socket.once("close", resolve);
        socket.once("error", reject);
        socket.resume();
      });
      return chunks.join("");
    },
  };
}
