// Copyright (c) 2026 wahidyankf
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { missingFromReport, parseReportedFiles } from "./check-script-coverage.mjs";

const EXIT_USAGE = 2;
const checker = fileURLToPath(new URL("check-script-coverage.mjs", import.meta.url));

/**
 * @param {string[]} files
 * @returns {string}
 */
function report(files) {
  return files.map((file) => `TN:\nSF:${file}\nDA:1,1\nLF:1\nLH:1\nend_of_record\n`).join("");
}

test("parseReportedFiles reads every source file named by an SF record", () => {
  assert.deepEqual(parseReportedFiles(report(["scripts/a.mjs", "scripts/b.mjs"])), ["scripts/a.mjs", "scripts/b.mjs"]);
  assert.deepEqual(parseReportedFiles(""), []);
});

test("missingFromReport passes when each tracked production script is reported", () => {
  const tracked = ["scripts/a.mjs", "scripts/b.mjs", "scripts/a.test.mjs"];
  assert.deepEqual(missingFromReport(tracked, report(["scripts/a.mjs", "scripts/b.mjs"])), []);
});

test("missingFromReport names a tracked production script the report does not load", () => {
  assert.deepEqual(missingFromReport(["scripts/a.mjs", "scripts/b.mjs"], report(["scripts/a.mjs"])), ["scripts/b.mjs"]);
});

test("missingFromReport ignores test files, other folders, and non-script files", () => {
  const tracked = ["scripts/a.mjs", "scripts/a.test.mjs", "scripts/sub/c.mjs", "scripts/README.md", "scripts/x.sh"];
  assert.deepEqual(missingFromReport(tracked, report(["scripts/a.mjs"])), []);
});

test("missingFromReport fails closed on an empty tracked list", () => {
  assert.deepEqual(missingFromReport([], report(["scripts/a.mjs"])), [
    "no tracked scripts/*.mjs production file was found",
  ]);
});

test("the command without a report path prints its usage and exits 2", () => {
  const run = spawnSync(process.execPath, [checker], { encoding: "utf8" });
  assert.equal(run.status, EXIT_USAGE);
  assert.match(run.stderr, /usage: check-script-coverage\.mjs/u);
});

test("the command exits 1 and names the missing script when the report lacks one", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "script-coverage-"));
  try {
    mkdirSync(path.join(root, "scripts"));
    writeFileSync(path.join(root, "scripts/a.mjs"), "export {};\n");
    writeFileSync(path.join(root, "scripts/b.mjs"), "export {};\n");
    spawnSync("git", ["init", "--quiet", root]);
    spawnSync("git", ["-C", root, "add", "scripts"]);
    const lcov = path.join(root, "report.lcov");
    writeFileSync(lcov, report(["scripts/a.mjs"]));
    const run = spawnSync(process.execPath, [checker, lcov], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /scripts\/b\.mjs/u);
    writeFileSync(lcov, report(["scripts/a.mjs", "scripts/b.mjs"]));
    const ok = spawnSync(process.execPath, [checker, lcov], { cwd: root, encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /2 production scripts/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
