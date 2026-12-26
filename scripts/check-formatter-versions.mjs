#!/usr/bin/env node
// Copyright (c) 2026 wahidyankf
// Check that the rustfmt and clang-format on PATH are the exact releases that repo-config.yml pins for them.
// Both decide formatting output, so a different release rewrites files nobody edited.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { load } from "js-yaml";

const PINNED_IDS = ["rustfmt", "clang-format"];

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
let failed = false;
for (const entry of pinnedEntries(config)) {
  const probe = spawnSync(entry.executable, entry.probe, { cwd: root, encoding: "utf8" });
  const output = `${probe.stdout ?? ""}${probe.stderr ?? ""}`;
  if (probe.error !== undefined || probe.status !== 0 || !reportsVersion(output, entry.version)) {
    failed = true;
    const found = probe.error === undefined ? output.trim() || "no output" : probe.error.message;
    process.stderr.write(`${entry.id}: expected version ${entry.version}, found ${found}\n`);
  }
}
if (failed) {
  process.exitCode = 1;
} else {
  process.stdout.write("formatter versions match the repo-config.yml pins\n");
}
