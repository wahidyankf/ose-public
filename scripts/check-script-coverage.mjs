#!/usr/bin/env node
// Copyright (c) 2026 wahidyankf
// Check that the Node coverage report names every tracked production script under scripts/, and that each reaches 99
// percent of its lines, branches, and functions. Node counts only the files a test loads, so a script that no test
// loads is absent from the report, and Node's own floor judges the total, which a large script can carry for a small
// one. The report is the lcov file that the test run writes; the tracked files come from git.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { isEntryPoint } from "./entry-point.mjs";

const PRODUCTION = /^scripts\/[^/]+\.mjs$/u;
const FLOOR_PERCENT = 99;
const WHOLE_PERCENT = 100;
// The lcov keys of each measure: the count found, then the count hit.
const MEASURES = [
  { measure: "lines", found: "LF", hit: "LH" },
  { measure: "branches", found: "BRF", hit: "BRH" },
  { measure: "functions", found: "FNF", hit: "FNH" },
];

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

/**
 * The counts of each source file in a coverage report, keyed by the lcov key.
 * @param {string} lcovText
 * @returns {Map<string, Map<string, number>>}
 */
function reportedCounts(lcovText) {
  /** @type {Map<string, Map<string, number>>} */
  const files = new Map();
  /** @type {Map<string, number>} */
  let counts = new Map();
  for (const line of lcovText.split("\n")) {
    const [key = "", ...rest] = line.trim().split(":");
    const value = rest.join(":");
    if (key === "SF") {
      counts = new Map();
      files.set(value, counts);
    } else if (/^\d+$/u.test(value)) {
      counts.set(key, Number(value));
    }
  }
  return files;
}

/**
 * Return one failure for each measure of a tracked production script that is under the floor. A count the report does
 * not give fails, so the floor cannot pass on nothing. A script the report does not name is left to missingFromReport.
 * @param {string[]} trackedFiles
 * @param {string} lcovText
 * @returns {string[]}
 */
export function belowFloor(trackedFiles, lcovText) {
  const reported = reportedCounts(lcovText);
  /** @type {string[]} */
  const failures = [];
  for (const file of productionFiles(trackedFiles)) {
    const counts = reported.get(file);
    if (counts !== undefined) {
      for (const { measure, found, hit } of MEASURES) {
        const total = counts.get(found);
        const covered = counts.get(hit);
        if (total === undefined || covered === undefined) {
          failures.push(`${file}: the report gives no ${measure} count`);
        } else if (covered * WHOLE_PERCENT < total * FLOOR_PERCENT) {
          failures.push(`${file}: ${measure} ${covered} of ${total} are covered, under ${FLOOR_PERCENT} percent`);
        }
      }
    }
  }
  return failures;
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
  const lcovText = readFileSync(path.resolve(reportPath), "utf8");
  const failures = [
    ...missingFromReport(tracked, lcovText).map((file) => `${file} is not in the coverage report; no test loads it`),
    ...belowFloor(tracked, lcovText),
  ];
  if (failures.length > 0) {
    for (const failure of failures) {
      process.stderr.write(`${failure}\n`);
    }
    process.exitCode = 1;
    return;
  }
  process.stdout.write(
    `all ${productionFiles(tracked).length} production scripts appear in the coverage report, each at ${FLOOR_PERCENT} percent or more\n`,
  );
}

if (isEntryPoint(import.meta.filename)) {
  main(process.argv);
}
