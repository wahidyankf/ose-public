// Copyright (c) 2026 wahidyankf
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

const USAGE_STATUS = 2;

/**
 * Run a checker through a symlink to it, from a directory outside the checkout.
 * @param {string} script - a file name under scripts/
 * @param {string[]} args
 * @returns {{ status: number | null, stdout: string, stderr: string }}
 */
function runThroughSymlink(script, args) {
  const directory = mkdtempSync(path.join(os.tmpdir(), "entry-point-"));
  try {
    const link = path.join(directory, script);
    symlinkSync(path.join(import.meta.dirname, script), link);
    return spawnSync(process.execPath, [link, ...args], { cwd: directory, encoding: "utf8" });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test("check-js-toolchain.mjs started through a symlink still checks the checkout", () => {
  const result = runThroughSymlink("check-js-toolchain.mjs", []);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^js-toolchain: .* over \d+ tracked files$/mu);
});

test("check-exemption-proofs.mjs started through a symlink still fails a corpus with no exemption", () => {
  const result = runThroughSymlink("check-exemption-proofs.mjs", ["."]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^exemption proofs: \d+ failing of 0 exemptions$/mu);
});

test("check-script-coverage.mjs started through a symlink still asks for its report", () => {
  const result = runThroughSymlink("check-script-coverage.mjs", []);
  assert.equal(result.status, USAGE_STATUS);
  assert.match(result.stderr, /^usage: /u);
});

test("importing a checker runs no command line, whether or not the first argument names a file", () => {
  for (const script of ["check-js-toolchain.mjs", "check-exemption-proofs.mjs", "check-script-coverage.mjs"]) {
    const url = pathToFileURL(path.join(import.meta.dirname, script)).href;
    const evaluate = ["--input-type=module", "--eval", `await import(${JSON.stringify(url)});`];
    for (const args of [[], ["no-such-file"], [import.meta.filename]]) {
      const result = spawnSync(process.execPath, [...evaluate, ...args], { encoding: "utf8" });
      assert.deepEqual([result.status, result.stdout, result.stderr], [0, "", ""], `${script} ${args.join(" ")}`);
    }
  }
});
