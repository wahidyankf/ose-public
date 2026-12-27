#!/usr/bin/env node
// Copyright (c) 2026 wahidyankf
// Check that the Node coverage report names every tracked production script under scripts/. Node counts only the
// files a test loads, so a script that no test loads is absent from the report and its coverage floor is never
// measured. The report is the lcov file that the test run writes; the tracked files come from git.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const PRODUCTION = /^scripts\/[^/]+\.mjs$/u;

/**
 * The source files that a coverage report names, one per SF record.
 * @param {string} lcovText
 * @returns {string[]}
 */
export function parseReportedFiles(lcovText) {
  return lcovText
    .split("\n")
    .filter((line) => line.startsWith("SF:"))
    .map((line) => line.slice("SF:".length).trim());
}

/**
 * The tracked production scripts: scripts/*.mjs that are not test files.
 * @param {string[]} trackedFiles
 * @returns {string[]}
 */
export function productionFiles(trackedFiles) {
  return trackedFiles.filter((file) => PRODUCTION.test(file) && !file.endsWith(".test.mjs"));
}

/**
 * Return the tracked production scripts that the report does not name. An empty tracked list fails, so the check
 * cannot pass on nothing.
 * @param {string[]} trackedFiles
 * @param {string} lcovText
 * @returns {string[]}
 */
export function missingFromReport(trackedFiles, lcovText) {
  const production = productionFiles(trackedFiles);
  if (production.length === 0) {
    return ["no tracked scripts/*.mjs production file was found"];
  }
  const reported = new Set(parseReportedFiles(lcovText));
  return production.filter((file) => !reported.has(file));
}

/** The index of the lcov report path in the arguments: node, the script, then the report. */
const REPORT_ARGUMENT = 2;

/** @param {string[]} argv */
function main(argv) {
  const reportPath = argv.at(REPORT_ARGUMENT);
  if (reportPath === undefined) {
    process.stderr.write("usage: check-script-coverage.mjs <lcov-report>\n");
    process.exitCode = 2;
    return;
  }
  const tracked = execFileSync("git", ["ls-files", "-z", "--", ":(glob)scripts/*.mjs"], {
    cwd: process.cwd(),
    encoding: "utf8",
  })
    .split("\0")
    .filter((file) => file !== "");
  const missing = missingFromReport(tracked, readFileSync(path.resolve(reportPath), "utf8"));
  if (missing.length > 0) {
    for (const file of missing) {
      process.stderr.write(`${file} is not in the coverage report; no test loads it\n`);
    }
    process.exitCode = 1;
    return;
  }
  process.stdout.write(`all ${productionFiles(tracked).length} production scripts appear in the coverage report\n`);
}

if (process.argv[1] !== undefined && import.meta.filename === path.resolve(process.argv[1])) {
  main(process.argv);
}
