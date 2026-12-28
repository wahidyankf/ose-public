// Contract for scripts/container-image-secret-scan.sh, the step that scans both built images for secrets before any image
// is saved or pushed. Each test puts a fake podman and a fake Trivy first on PATH. They record every call, so the test
// checks the arguments the script sends, the image each archive came from, and how the script judges Trivy's report.
// No image is scanned here: the real scan runs in the e2e job.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const SCRIPT = path.resolve(import.meta.dirname, "container-image-secret-scan.sh");
const SECRET_MATCH = "SYNTHETIC-MATCH-VALUE-7f3a91";
const IMAGES = ["ghcr.io/wahidyankf/ose-www:test", "ghcr.io/wahidyankf/ayokoding-www:test"];
const EXECUTABLE_MODE = 0o755;
const USAGE_STATUS = 2;
const SCANNER_FAILURE_STATUS = 3;
const UNUSABLE_REPORT_STATUS = 4;
// Per image the script makes two podman calls, the history and the save, in that order.
const CALLS_PER_IMAGE = 2;
// The jq binary is found where this machine keeps it, so the fixed PATH below works on a laptop and on the runner alike.
const JQ_DIR = path.dirname(spawnSync("bash", ["-c", "command -v jq"], { encoding: "utf8" }).stdout.trim());

// The report Trivy 0.77.0 writes for a clean image in secret-only mode. The scan service sets SchemaVersion, CreatedAt and
// ArtifactType on every report, and Results is omitted when nothing was found (pkg/types/report.go: Results omitempty).
const CLEAN_REPORT = { SchemaVersion: 2, CreatedAt: "2026-12-28T00:00:00Z", ArtifactType: "container_image" };
const FINDING_REPORT = {
  ...CLEAN_REPORT,
  Results: [
    {
      Target: "usr/local/bin/app",
      Class: "secret",
      Secrets: [{ RuleID: "synthetic-rule", Severity: "HIGH", StartLine: 3, Match: SECRET_MATCH }],
    },
  ],
};

/**
 * @param {string} directory - Where the executable is written.
 * @param {string} name - Its file name.
 * @param {string} body - The shell lines after the shebang.
 * @returns {string} The executable's path.
 */
function executable(directory, name, body) {
  const file = path.join(directory, name);
  writeFileSync(file, `#!/bin/bash\n${body}\n`);
  chmodSync(file, EXECUTABLE_MODE);
  return file;
}

/**
 * @param {string} report - The exact bytes the fake Trivy writes to its --output file.
 * @param {number} trivyExit - The status the fake Trivy exits with.
 * @returns {{ root: string, bin: string, runnerTemp: string, podmanLog: string, trivyLog: string, trivy: string }} A sandbox.
 */
function sandbox(report, trivyExit) {
  const root = mkdtempSync(path.join(tmpdir(), "image-secret-scan-test-"));
  const bin = path.join(root, "bin");
  const runnerTemp = path.join(root, "runner");
  const podmanLog = path.join(root, "podman.log");
  const trivyLog = path.join(root, "trivy.log");
  const reportBody = path.join(root, "report-body.json");
  mkdirSync(bin);
  mkdirSync(runnerTemp);
  writeFileSync(reportBody, report);
  executable(
    bin,
    "podman",
    `printf '%s\\n' "$*" >> "${podmanLog}"
case "$1" in
  history) printf 'HISTORY %s\\n' "$3" ;;
  save)
    out=""
    while [ $# -gt 0 ]; do
      if [ "$1" = "--output" ]; then out="$2"; fi
      shift
    done
    printf 'archive' > "$out" ;;
  *) exit 9 ;;
esac`,
  );
  const trivy = executable(
    bin,
    "trivy",
    `printf '%s\\n' "$*" >> "${trivyLog}"
out=""
input=""
while [ $# -gt 0 ]; do
  case "$1" in
    --output) out="$2" ;;
    --input) input="$2" ;;
  esac
  shift
done
if [ ! -f "$input" ]; then exit 7; fi
cp "${reportBody}" "$out"
exit ${trivyExit}`,
  );
  return { root, bin, runnerTemp, podmanLog, trivyLog, trivy };
}

/**
 * @param {ReturnType<typeof sandbox>} box - The sandbox to run in.
 * @param {string[]} args - The script's arguments.
 * @returns {{ status: number | null, output: string }} The exit status and the combined output.
 */
function runScript(box, args) {
  const result = spawnSync("bash", [SCRIPT, ...args], {
    encoding: "utf8",
    env: { HOME: box.root, PATH: `${box.bin}:${JQ_DIR}:/usr/bin:/bin`, RUNNER_TEMP: box.runnerTemp },
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

/**
 * @param {string} file - A call log written by a fake.
 * @returns {string[]} One entry per recorded call.
 */
function calls(file) {
  try {
    return readFileSync(file, "utf8").trim().split("\n");
  } catch {
    return [];
  }
}

test("the script refuses to run without a scanner and at least one image", () => {
  const box = sandbox(JSON.stringify(CLEAN_REPORT), 0);
  try {
    assert.equal(runScript(box, []).status, USAGE_STATUS);
    assert.equal(runScript(box, [box.trivy]).status, USAGE_STATUS);
  } finally {
    rmSync(box.root, { recursive: true, force: true });
  }
});

test("each image is read, saved under its own reference, and scanned as JSON from that archive", () => {
  const box = sandbox(JSON.stringify(CLEAN_REPORT), 0);
  try {
    const run = runScript(box, [box.trivy, ...IMAGES]);
    assert.equal(run.status, 0, run.output);
    const podman = calls(box.podmanLog);
    const trivy = calls(box.trivyLog);
    assert.equal(trivy.length, IMAGES.length, "every image is scanned once");
    for (let index = 0; index < IMAGES.length; index += 1) {
      const image = IMAGES[index];
      assert.equal(
        podman[index * CALLS_PER_IMAGE] ?? "",
        `history --no-trunc ${image}`,
        "the history of each image is read first",
      );
      const save = /^save --format docker-archive --output (?<archive>\S+) (?<image>\S+)$/u.exec(
        podman[index * CALLS_PER_IMAGE + 1] ?? "",
      );
      assert.equal(save?.groups?.image, image, "each archive is saved from that image's own reference");
      const scan = /^image --input (?<input>\S+) --scanners secret --format json --output (?<report>\S+)$/u.exec(
        trivy[index] ?? "",
      );
      assert.ok(scan, `the scanner call must be the secret scan as JSON, got: ${trivy[index]}`);
      assert.equal(scan.groups?.input, save?.groups?.archive, "the scanner reads the archive that was just saved");
    }
    assert.deepEqual(readdirSync(box.runnerTemp), [], "the scan leaves no archive or report behind");
  } finally {
    rmSync(box.root, { recursive: true, force: true });
  }
});

const USABLE_REPORTS = [
  ["a clean image's report without a Results key, as Trivy writes it", JSON.stringify(CLEAN_REPORT)],
  ["a clean image's report with an empty Results list", JSON.stringify({ ...CLEAN_REPORT, Results: [] })],
];
for (const [label, report = ""] of USABLE_REPORTS) {
  test(`${label} passes the scan`, () => {
    const box = sandbox(report, 0);
    try {
      const run = runScript(box, [box.trivy, ...IMAGES]);
      assert.equal(run.status, 0, run.output);
      assert.ok(run.output.includes("no finding in any image"), "a clean scan says so");
    } finally {
      rmSync(box.root, { recursive: true, force: true });
    }
  });
}

const UNUSABLE_REPORTS = [
  ["an empty file", ""],
  ["an empty object", "{}"],
  ["a Results list with no scan header", JSON.stringify({ Results: [] })],
  ["a report for another artifact type", JSON.stringify({ ...CLEAN_REPORT, ArtifactType: "filesystem" })],
  ["a report that is not JSON", "not json"],
];
for (const [label, report = ""] of UNUSABLE_REPORTS) {
  test(`${label} fails the scan instead of passing it`, () => {
    const box = sandbox(report, 0);
    try {
      const run = runScript(box, [box.trivy, ...IMAGES]);
      assert.equal(run.status, UNUSABLE_REPORT_STATUS, run.output);
      assert.ok(run.output.includes("no usable Trivy report"), "the failure names the unusable report");
      assert.equal(run.output.includes("no finding in any image"), false, "an unusable report is never a clean scan");
    } finally {
      rmSync(box.root, { recursive: true, force: true });
    }
  });
}

test("a finding fails the scan, names its rule and file, and never prints the matched value", () => {
  const box = sandbox(JSON.stringify(FINDING_REPORT), 0);
  try {
    const run = runScript(box, [box.trivy, ...IMAGES]);
    assert.equal(run.status, 1, run.output);
    assert.ok(run.output.includes("synthetic-rule"), "the rule must be named");
    assert.ok(run.output.includes("usr/local/bin/app"), "the file must be named");
    assert.equal(run.output.includes(SECRET_MATCH), false, "the matched value must never be printed");
    assert.equal(calls(box.trivyLog).length, IMAGES.length, "a finding in one image does not skip the other");
    assert.deepEqual(readdirSync(box.runnerTemp), [], "the scan leaves no report behind");
  } finally {
    rmSync(box.root, { recursive: true, force: true });
  }
});

test("a scanner failure stops the scan with its own status, which is not a pass", () => {
  const box = sandbox(JSON.stringify(CLEAN_REPORT), SCANNER_FAILURE_STATUS);
  try {
    assert.equal(runScript(box, [box.trivy, ...IMAGES]).status, SCANNER_FAILURE_STATUS);
  } finally {
    rmSync(box.root, { recursive: true, force: true });
  }
});
