import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const filter = path.resolve(import.meta.dirname, "organiclever-image-scan.jq");
const alpine = {
  Target: "alpine",
  Class: "os-pkgs",
  Type: "alpine",
  Packages: [{ Name: "zlib" }],
  Vulnerabilities: [],
};
const nodePackages = {
  Target: "app",
  Class: "lang-pkgs",
  Type: "node-pkg",
  Packages: [{ Name: "next" }],
  Vulnerabilities: [],
};
const waiver = {
  Type: "vulnerability",
  Status: "ignored",
  Statement: "waived by scripts/organiclever-image.trivyignore.yaml",
};

/**
 * @param {unknown} report - A Trivy JSON report.
 * @returns {number | null} The exit status of the scan filter: 0 passes, 1 fails.
 */
function verdict(report) {
  const directory = mkdtempSync(path.join(tmpdir(), "organiclever-scan-"));
  try {
    const file = path.join(directory, "trivy.json");
    writeFileSync(file, JSON.stringify(report));
    return spawnSync("jq", ["-e", "-f", filter, file], { encoding: "utf8" }).status;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test("a scan of both package classes with no finding passes", () => {
  assert.equal(verdict({ Results: [alpine, nodePackages] }), 0);
});

test("a finding that the waiver register marks ignored passes", () => {
  const waived = { ...alpine, ExperimentalModifiedFindings: [waiver] };
  assert.equal(verdict({ Results: [waived, nodePackages] }), 0);
});

test("an unwaived vulnerability still fails the scan", () => {
  const vulnerable = { ...nodePackages, Vulnerabilities: [{ VulnerabilityID: "CVE-0000-0000" }] };
  assert.equal(verdict({ Results: [alpine, vulnerable] }), 1);
});

test("a modified finding whose status is not ignored fails the scan", () => {
  const modified = { ...alpine, ExperimentalModifiedFindings: [{ ...waiver, Status: "under_investigation" }] };
  assert.equal(verdict({ Results: [modified, nodePackages] }), 1);
});

test("a scan without the Node package class fails", () => {
  assert.equal(verdict({ Results: [alpine] }), 1);
});
