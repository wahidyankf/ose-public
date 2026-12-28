// Copyright (c) 2026 wahidyankf
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { belowFloor, missingFromReport, parseReportedFiles } from "./check-script-coverage.mjs";

const EXIT_USAGE = 2;
const checker = fileURLToPath(new URL("check-script-coverage.mjs", import.meta.url));

/**
 * The two lcov lines of one measure, from "hit/found".
 * @param {string} hitKey
 * @param {string} foundKey
 * @param {string} counts
 * @returns {string[]}
 */
function measureLines(hitKey, foundKey, counts) {
  const [hit, found] = counts.split("/");
  return [`${foundKey}:${found}`, `${hitKey}:${hit}`];
}

/**
 * One lcov record, with each measure as "hit/found".
 * @param {string} file
 * @param {{ lines?: string, branches?: string, functions?: string }} [counts]
 * @returns {string}
 */
function record(file, { lines = "1/1", branches = "1/1", functions = "1/1" } = {}) {
  return [
    "TN:",
    `SF:${file}`,
    ...measureLines("FNH", "FNF", functions),
    ...measureLines("BRH", "BRF", branches),
    ...measureLines("LH", "LF", lines),
    "end_of_record",
    "",
  ].join("\n");
}

/**
 * @param {string[]} files
 * @returns {string}
 */
function report(files) {
  return files.map((file) => record(file)).join("");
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

test("belowFloor passes a script at exactly 99 percent, and a script with nothing to count", () => {
  const lcov = record("scripts/a.mjs", { lines: "99/100", branches: "198/200", functions: "0/0" });
  assert.deepEqual(belowFloor(["scripts/a.mjs"], lcov), []);
});

test("belowFloor names each script and measure under 99 percent, whatever the other scripts reach", () => {
  const lcov = [
    record("scripts/big.mjs", { lines: "10000/10000", branches: "1000/1000", functions: "500/500" }),
    record("scripts/lines.mjs", { lines: "98/100" }),
    record("scripts/branches.mjs", { branches: "29/30" }),
    record("scripts/functions.mjs", { functions: "10/11" }),
  ].join("");
  const tracked = ["scripts/big.mjs", "scripts/lines.mjs", "scripts/branches.mjs", "scripts/functions.mjs"];
  assert.deepEqual(belowFloor(tracked, lcov), [
    "scripts/lines.mjs: lines 98 of 100 are covered, under 99 percent",
    "scripts/branches.mjs: branches 29 of 30 are covered, under 99 percent",
    "scripts/functions.mjs: functions 10 of 11 are covered, under 99 percent",
  ]);
});

test("belowFloor fails closed on a record that lacks a count", () => {
  assert.deepEqual(belowFloor(["scripts/a.mjs"], "SF:scripts/a.mjs\nLF:1\nLH:1\nBRF:1\nBRH:1\nend_of_record\n"), [
    "scripts/a.mjs: the report gives no functions count",
  ]);
});

test("the command exits 1 and names a script that is under the floor", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "script-coverage-"));
  try {
    mkdirSync(path.join(root, "scripts"));
    writeFileSync(path.join(root, "scripts/a.mjs"), "export {};\n");
    spawnSync("git", ["init", "--quiet", root]);
    spawnSync("git", ["-C", root, "add", "scripts"]);
    const lcov = path.join(root, "report.lcov");
    writeFileSync(lcov, record("scripts/a.mjs", { branches: "29/30" }));
    const run = spawnSync(process.execPath, [checker, lcov], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /^scripts\/a\.mjs: branches 29 of 30 /u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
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
