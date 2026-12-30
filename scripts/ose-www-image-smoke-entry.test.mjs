// The smoke suite run as its own command line. This file is a process of its own, and the module is its first and only
// import here, so the module's entry guard sees the arguments set below and runs the command line in this process.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("started as the command line, the module runs its checks and exits non-zero on an unreachable site", async () => {
  const savedArgv = process.argv;
  const savedExitCode = process.exitCode;
  const savedWrite = process.stderr.write.bind(process.stderr);
  /** @type {string[]} */
  const errors = [];
  process.argv = [
    process.execPath,
    fileURLToPath(new URL("ose-www-image-smoke.mjs", import.meta.url)),
    "http://127.0.0.1:1",
  ];
  /** @type {(chunk: string | Uint8Array) => boolean} */
  const capture = (chunk) => {
    errors.push(String(chunk));
    return true;
  };
  process.stderr.write = capture;
  try {
    await import("./ose-www-image-smoke.mjs");

    assert.equal(process.exitCode, 1);
    assert.match(errors.join("\n"), /cannot reach http:\/\/127\.0\.0\.1:1/u);
  } finally {
    process.argv = savedArgv;
    process.exitCode = savedExitCode;
    process.stderr.write = savedWrite;
  }
});
