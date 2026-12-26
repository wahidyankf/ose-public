#!/usr/bin/env node
// Copyright (c) 2026 wahidyankf
// Check that the rustfmt and clang-format on PATH are the exact releases that repo-config.yml pins for them, and that
// the Brewfile records the same pins on the brew lines that install them.
// Both decide formatting output, so a different release rewrites files nobody edited.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { load } from "js-yaml";

const PINNED_IDS = ["rustfmt", "clang-format"];
// A brew line that records its pin as `# formatter-pin: <id> <version>`; the version is one whole token.
const BREWFILE_PIN = /^\s*brew\s+"[^"]+"[^#]*#\s*formatter-pin:\s*(?<id>\S+)\s+(?<version>\S+)/u;

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
  return typeof value === "object" && value !== null;
}

/**
 * Return the pins for the formatters, or name the first one whose entry has no exact version.
 * @param {unknown} config
 * @returns {{ id: string, executable: string, probe: string[], version: string }[]}
 */
function pinnedEntries(config) {
  const toolchains = isRecord(config) ? config.toolchains : undefined;
  /** @type {unknown[]} */
  const entries = isRecord(toolchains) && Array.isArray(toolchains.entries) ? toolchains.entries : [];
  return PINNED_IDS.map((id) => {
    const entry = entries.find((candidate) => isRecord(candidate) && candidate.id === id);
    if (!isRecord(entry) || typeof entry.version !== "string" || entry.version === "") {
      throw new Error(`${id} has no exact version pin in repo-config.yml toolchains`);
    }
    const probe = Array.isArray(entry.probe) ? entry.probe.map(String) : [];
    return { id, executable: String(entry.executable), probe, version: entry.version };
  });
}

/**
 * Return the versions that the Brewfile records for each formatter id, from its brew lines with a formatter-pin tag.
 * @param {string} brewfileText
 * @returns {Map<string, string[]>}
 */
function brewfilePins(brewfileText) {
  /** @type {Map<string, string[]>} */
  const pins = new Map();
  for (const line of brewfileText.split("\n")) {
    const match = BREWFILE_PIN.exec(line);
    if (match !== null) {
      const { id, version } = match.groups ?? {};
      if (id !== undefined && version !== undefined) {
        pins.set(id, [...(pins.get(id) ?? []), version]);
      }
    }
  }
  return pins;
}

/**
 * Return why the Brewfile does not record the entry's pin, or null when every recorded version is the pinned one.
 * @param {{ id: string, version: string }} entry
 * @param {Map<string, string[]>} pins
 * @returns {string | null}
 */
function brewfileMismatch(entry, pins) {
  const recorded = pins.get(entry.id) ?? [];
  if (recorded.length === 0) {
    return `${entry.id}: Brewfile has no formatter-pin line for it, expected ${entry.version}`;
  }
  if (recorded.some((version) => version !== entry.version)) {
    return `${entry.id}: Brewfile records ${recorded.join(", ")}, expected ${entry.version}`;
  }
  return null;
}

/**
 * Return whether the probe output names the version as a whole token, so 21.1.8 does not match 21.1.80.
 * @param {string} output
 * @param {string} version
 * @returns {boolean}
 */
function reportsVersion(output, version) {
  const escaped = version.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
  return new RegExp(`(?<![0-9.])${escaped}(?![0-9.])`, "u").test(output);
}

const root = process.cwd();
const configText = readFileSync(path.join(root, "repo-config.yml"), "utf8");
/** @type {unknown} */
const config = load(configText);
const brewPins = brewfilePins(readFileSync(path.join(root, "Brewfile"), "utf8"));
let failed = false;
for (const entry of pinnedEntries(config)) {
  const probe = spawnSync(entry.executable, entry.probe, { cwd: root, encoding: "utf8" });
  const output = `${probe.stdout ?? ""}${probe.stderr ?? ""}`;
  if (probe.error !== undefined || probe.status !== 0 || !reportsVersion(output, entry.version)) {
    failed = true;
    const found = probe.error === undefined ? output.trim() || "no output" : probe.error.message;
    process.stderr.write(`${entry.id}: expected version ${entry.version}, found ${found}\n`);
  }
  const mismatch = brewfileMismatch(entry, brewPins);
  if (mismatch !== null) {
    failed = true;
    process.stderr.write(`${mismatch}\n`);
  }
}
if (failed) {
  process.exitCode = 1;
} else {
  process.stdout.write("formatter versions match the repo-config.yml pins\n");
}
