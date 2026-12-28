#!/usr/bin/env node
// Copyright (c) 2026 wahidyankf
// Check that every exemption in the behaviour corpus names an alternative proof that exists. The exemption line is
// "# Exemption(<level>): <reason>; alternative-proof: <project>:test:<level> / <reference>". The reference is a test
// title or a scenario bound at that level, or a test file under tests/<level>/ (or test/<level>/ for Mix projects),
// optionally followed by a title. The check also keeps the e2e reasons in specs/e2e-exemption-reasons.tsv in step
// with the features, and the @e2e-exempt tags in step with the e2e exemption lines. It never runs the tests; it
// reads their titles.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { isEntryPoint } from "./entry-point.mjs";
import { scanSource } from "./source-scan.mjs";

const LEVELS = new Set(["unit", "integration", "e2e"]);
const REASONS_FILE = "specs/e2e-exemption-reasons.tsv";
const TEST_EXTENSIONS = /\.(?:ts|tsx|js|mjs|cjs|exs|go|dart)$/u;
const EXEMPTION_PREFIX = /^\s*# Exemption\(/u;
const EXEMPTION_LINE = /^\s*# Exemption\((?<level>[a-z0-9]+)\): (?<reason>.+?); alternative-proof: (?<proof>.+?)\s*$/u;
const E2E_TAG = /^ *@.*e2e-exempt(?<end> |$)/u;
const PROOF = /^(?<project>[a-z0-9-]+):test:(?<level>unit|integration|e2e) \/ (?<reference>\S.*)$/u;
const FILE_REFERENCE = /^(?<file>\S+\/\S+\.(?:ts|tsx|js|mjs|cjs|exs|go|dart))(?:\s+(?<title>.+))?$/u;
const VERDICT = /^valid: \S/u;
const TSV_COLUMNS = 2;
// The call that declares a test, up to the delimiter of its title. It is matched against the source without string
// insides, so only a call that is code matches.
const TITLE_CALLS = [
  /(?<![\w$.])(?:it|test|Scenario|scenario)(?:\.only)?\s*\(\s*(?=["'`])/gu,
  /^\s*test (?=")/gmu,
  /\bt\.Run\(\s*(?=")/gu,
];
// The title literal that follows such a call, read where the call match ends.
const TITLE_LITERAL = /(?<quote>["'`])(?<title>(?:(?!\k<quote>)[^\n])*)\k<quote>/uy;
const GO_TEST = /^func (?<title>Test\w*)\(/gmu;
// A scenario binding names its scenario in a line comment with one comment marker.
const SCENARIO_BINDING = /^(?:\/\/|#)[ \t]*@scenario[ \t]+\S+?:(?<title>.*)$/u;
/** @type {[string, import("./source-scan.mjs").Language][]} */
const LANGUAGES = [
  [".exs", "elixir"],
  [".go", "go"],
  [".dart", "dart"],
];

/**
 * Find the exemption lines of one feature file. A line that opens "# Exemption(" but does not match the full form is
 * reported as malformed, so no exemption can slip past the check by a typo.
 * @param {string} text
 * @returns {{ exemptions: { line: number, level: string, reason: string, proof: string }[], malformed: number[] }}
 */
export function findExemptionLines(text) {
  /** @type {{ line: number, level: string, reason: string, proof: string }[]} */
  const exemptions = [];
  /** @type {number[]} */
  const malformed = [];
  for (const [index, line] of text.split("\n").entries()) {
    if (EXEMPTION_PREFIX.test(line)) {
      const match = EXEMPTION_LINE.exec(line);
      if (match === null) {
        malformed.push(index + 1);
      } else {
        const { level = "", reason = "", proof = "" } = { ...match.groups };
        exemptions.push({ line: index + 1, level, reason: reason.trim(), proof: proof.trim() });
      }
    }
  }
  return { exemptions, malformed };
}

/**
 * Split an alternative-proof into its project, level, and reference, or return null when it names no test target.
 * @param {string} proof
 * @returns {{ project: string, level: string, reference: string } | null}
 */
export function parseProofReference(proof) {
  const match = PROOF.exec(proof);
  if (match === null) {
    return null;
  }
  const { project = "", level = "", reference = "" } = { ...match.groups };
  return { project, level, reference: reference.trim() };
}

/**
 * Add a title, trimmed and with inner whitespace collapsed, unless it names nothing.
 * @param {string[]} titles - the list to add to
 * @param {string} title
 */
function addTitle(titles, title) {
  const clean = title.replaceAll(/\s+/gu, " ").trim();
  if (clean !== "" && clean !== "*") {
    titles.push(clean);
  }
}

/**
 * Collect the test titles a test file declares: it/test/Scenario string titles (a skipped or todo test is not one),
 * scenario bindings in "@scenario <feature>: <name>" line comments, ExUnit "test" names, and Go test functions and
 * t.Run names. A call inside a comment, a string, or a regex literal declares nothing.
 * @param {string} text
 * @param {string} [name] - the file name, whose extension picks the language: Elixir, Go, Dart, or else JavaScript
 * @returns {string[]}
 */
export function extractTitles(text, name = "") {
  const [, language = "js"] = LANGUAGES.find(([extension]) => name.endsWith(extension)) ?? [];
  const { code, bare, lineComments } = scanSource(text, language);
  /** @type {string[]} */
  const titles = [];
  for (const call of TITLE_CALLS) {
    for (const match of bare.matchAll(call)) {
      TITLE_LITERAL.lastIndex = match.index + match[0].length;
      addTitle(titles, TITLE_LITERAL.exec(code)?.groups?.title ?? "");
    }
  }
  for (const match of bare.matchAll(GO_TEST)) {
    addTitle(titles, match.groups?.title ?? "");
  }
  for (const comment of lineComments) {
    addTitle(titles, SCENARIO_BINDING.exec(comment)?.groups?.title ?? "");
  }
  return titles;
}

/**
 * Every file below a directory, as root-relative paths with forward slashes, in a stable order.
 * @param {string} root
 * @param {string} relative
 * @param {(name: string) => boolean} keep
 * @returns {string[]}
 */
function filesUnder(root, relative, keep) {
  const absolute = path.join(root, relative);
  if (!existsSync(absolute)) {
    return [];
  }
  /** @type {string[]} */
  const found = [];
  const entries = readdirSync(absolute, { withFileTypes: true }).toSorted((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const next = path.posix.join(relative, entry.name);
    if (entry.isDirectory()) {
      found.push(...filesUnder(root, next, keep));
    } else if (entry.isFile() && keep(entry.name)) {
      found.push(next);
    }
  }
  return found;
}

/**
 * @param {string} text
 * @returns {unknown}
 */
function parseJson(text) {
  return JSON.parse(text);
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
  return typeof value === "object" && value !== null;
}

/**
 * Every nx project declared by a project.json under apps/ or libs/, keyed by its name.
 * @param {string} root
 * @returns {Map<string, { dir: string, targets: string[] }>}
 */
function loadProjects(root) {
  /** @type {Map<string, { dir: string, targets: string[] }>} */
  const projects = new Map();
  for (const group of ["apps", "libs"]) {
    if (existsSync(path.join(root, group))) {
      const entries = readdirSync(path.join(root, group), { withFileTypes: true }).filter((item) => item.isDirectory());
      for (const entry of entries) {
        const dir = path.posix.join(group, entry.name);
        const manifest = path.join(root, dir, "project.json");
        if (existsSync(manifest)) {
          const json = parseJson(readFileSync(manifest, "utf8"));
          /** @type {Record<string, unknown>} */
          const record = isRecord(json) ? json : {};
          const name = typeof record.name === "string" ? record.name : entry.name;
          const targets = isRecord(record.targets) ? Object.keys(record.targets) : [];
          projects.set(name, { dir, targets });
        }
      }
    }
  }
  return projects;
}

/**
 * Split a reference into a test file (relative to its project) and an optional title, or into a bare title.
 * @param {string} reference
 * @returns {{ file: string | null, title: string | null }}
 */
function splitReference(reference) {
  const match = FILE_REFERENCE.exec(reference);
  if (match === null) {
    return { file: null, title: reference };
  }
  const { file = "", title } = { ...match.groups };
  return { file, title: title === undefined ? null : title.trim() };
}

/**
 * Return why an alternative-proof does not resolve to a test at its level, or null when it does. A level's tests live
 * in tests/<level>/ (Vitest and Playwright projects) or test/<level>/ (Mix projects).
 * @param {string} root
 * @param {Map<string, { dir: string, targets: string[] }>} projects
 * @param {{ project: string, level: string, reference: string }} proof
 * @param {string} exemptionLevel
 * @returns {string | null}
 */
function unresolvedProof(root, projects, proof, exemptionLevel) {
  if (proof.level === exemptionLevel) {
    return `the alternative-proof must be at a level other than ${exemptionLevel}`;
  }
  const project = projects.get(proof.project);
  if (project === undefined) {
    return `the alternative-proof names no known project "${proof.project}"`;
  }
  if (!project.targets.includes(`test:${proof.level}`)) {
    return `project ${proof.project} declares no test:${proof.level} target`;
  }
  const testsDirs = [
    path.posix.join(project.dir, "tests", proof.level),
    path.posix.join(project.dir, "test", proof.level),
  ];
  const { file, title } = splitReference(proof.reference);
  if (file !== null) {
    const resolved = path.posix.normalize(path.posix.join(project.dir, file));
    if (!testsDirs.some((dir) => resolved.startsWith(`${dir}/`))) {
      return `file ${file} is not under ${testsDirs.join(" or ")}/`;
    }
    if (!existsSync(path.join(root, resolved))) {
      return `file ${file} does not exist`;
    }
    const titles = extractTitles(readFileSync(path.join(root, resolved), "utf8"), resolved);
    if (title === null) {
      return titles.length === 0 ? `file ${file} declares no test` : null;
    }
    return titles.includes(title) ? null : `no test titled "${title}" in ${file}`;
  }
  const titles = testsDirs
    .flatMap((dir) => filesUnder(root, dir, (name) => TEST_EXTENSIONS.test(name)))
    .flatMap((relative) => extractTitles(readFileSync(path.join(root, relative), "utf8"), relative));
  return titles.includes(proof.reference)
    ? null
    : `no test titled "${proof.reference}" at ${proof.project}:test:${proof.level}`;
}

/**
 * Keep specs/e2e-exemption-reasons.tsv in step with the reasons of the e2e exemption lines.
 * @param {string} root
 * @param {Set<string>} usedReasons
 * @param {string[]} failures
 */
function checkReasonsTable(root, usedReasons, failures) {
  const file = path.join(root, REASONS_FILE);
  if (!existsSync(file)) {
    failures.push(`${REASONS_FILE} is missing`);
    return;
  }
  /** @type {Set<string>} */
  const listed = new Set();
  const rows = readFileSync(file, "utf8")
    .split("\n")
    .filter((row) => row !== "");
  for (const [index, row] of rows.entries()) {
    const where = `${REASONS_FILE}:${index + 1}`;
    const cells = row.split("\t");
    if (cells.length === TSV_COLUMNS) {
      const [reason = "", verdict = ""] = cells;
      if (!VERDICT.test(verdict)) {
        failures.push(`${where}: the verdict must start with "valid: " and name the missing boundary`);
      }
      if (listed.has(reason)) {
        failures.push(`${where}: the reason is listed twice`);
      }
      listed.add(reason);
    } else {
      failures.push(`${where}: each row is a reason, a TAB, and a verdict`);
    }
  }
  for (const reason of usedReasons) {
    if (!listed.has(reason)) {
      failures.push(`e2e reason not in ${REASONS_FILE}: "${reason}"`);
    }
  }
  for (const reason of listed) {
    if (!usedReasons.has(reason)) {
      failures.push(`${REASONS_FILE} lists a reason no feature uses: "${reason}"`);
    }
  }
}

/**
 * The failures of one exemption line. An exemption whose level is unknown has no other check.
 * @param {string} root
 * @param {Map<string, { dir: string, targets: string[] }>} projects
 * @param {string} relative
 * @param {{ line: number, level: string, reason: string, proof: string }} exemption
 * @returns {string[]}
 */
function exemptionFailures(root, projects, relative, exemption) {
  const where = `${relative}:${exemption.line}`;
  if (!LEVELS.has(exemption.level)) {
    return [`${where}: unknown exemption level ${exemption.level}`];
  }
  /** @type {string[]} */
  const failures = [];
  if (exemption.reason === "") {
    failures.push(`${where}: the exemption gives no reason`);
  }
  const proof = parseProofReference(exemption.proof);
  if (proof === null) {
    failures.push(`${where}: the alternative-proof names no test: "${exemption.proof}"`);
  } else {
    const problem = unresolvedProof(root, projects, proof, exemption.level);
    if (problem !== null) {
      failures.push(`${where}: ${problem}`);
    }
  }
  return failures;
}

/**
 * Check every exemption under specs/ against its alternative-proof, and the e2e reasons table and tags against the
 * features. An empty corpus fails, so the check cannot pass on nothing.
 * @param {string} root
 * @returns {{ exemptions: number, failures: string[] }}
 */
export function checkExemptionProofs(root) {
  /** @type {string[]} */
  const failures = [];
  const features = filesUnder(root, "specs", (name) => name.endsWith(".feature"));
  const projects = loadProjects(root);
  /** @type {Set<string>} */
  const usedReasons = new Set();
  let exemptions = 0;
  let e2eLines = 0;
  let e2eTags = 0;
  for (const relative of features) {
    const text = readFileSync(path.join(root, relative), "utf8");
    e2eTags += text.split("\n").filter((line) => E2E_TAG.test(line)).length;
    const found = findExemptionLines(text);
    for (const line of found.malformed) {
      failures.push(
        `${relative}:${line}: malformed exemption; write "# Exemption(<level>): <reason>; alternative-proof: <proof>"`,
      );
    }
    for (const exemption of found.exemptions) {
      exemptions += 1;
      failures.push(...exemptionFailures(root, projects, relative, exemption));
      if (exemption.level === "e2e") {
        e2eLines += 1;
        usedReasons.add(exemption.reason);
      }
    }
  }
  if (exemptions === 0) {
    failures.push("no exemption found under specs/; the check cannot pass on an empty corpus");
  }
  checkReasonsTable(root, usedReasons, failures);
  if (e2eTags !== e2eLines) {
    failures.push(`${e2eTags} @e2e-exempt tags but ${e2eLines} e2e exemption lines; they must match`);
  }
  return { exemptions, failures };
}

/** @param {string[]} argv */
function main(argv) {
  const root = path.resolve(argv[2] ?? process.cwd());
  const { exemptions, failures } = checkExemptionProofs(root);
  if (failures.length > 0) {
    for (const failure of failures) {
      process.stderr.write(`${failure}\n`);
    }
    process.stderr.write(`exemption proofs: ${failures.length} failing of ${exemptions} exemptions\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(`exemption proofs: ${exemptions} exemptions, each with a resolvable alternative proof\n`);
  }
}

if (isEntryPoint(import.meta.filename)) {
  main(process.argv);
}
