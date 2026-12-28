// Contract for scripts/container-image-secret-scan.sh, the step that scans both built images for secrets before any image
// is saved or pushed. Each test puts a fake podman and a fake Trivy first on PATH, so the decisions under test are the
// script's own. No image is scanned here: the real scan runs in the e2e job.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const SCRIPT = path.resolve(import.meta.dirname, "container-image-secret-scan.sh");
const EXECUTABLE_MODE = 0o755;
const USAGE_STATUS = 2;
const SCANNER_FAILURE_STATUS = 3;
// The jq binary is found where this machine keeps it, so the fixed PATH below works on a laptop and on the runner alike.
const JQ_DIR = path.dirname(spawnSync("bash", ["-c", "command -v jq"], { encoding: "utf8" }).stdout.trim());
const SECRET_MATCH = "SYNTHETIC-MATCH-VALUE-7f3a91";
const IMAGES = ["ghcr.io/wahidyankf/ose-www:test", "ghcr.io/wahidyankf/ayokoding-www:test"];

/**
 * @param {string} directory - Where the executable is written.
 * @param {string} name - The executable's file name.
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
 * @param {{ findings: boolean, trivyExit: number }} options - What the fake Trivy reports and how it exits.
 * @returns {{ root: string, runnerTemp: string, trivyLog: string, trivy: string, bin: string }} A sandbox for one run.
 */
function sandbox({ findings, trivyExit }) {
  const root = mkdtempSync(path.join(tmpdir(), "image-secret-scan-test-"));
  const bin = path.join(root, "bin");
  const runnerTemp = path.join(root, "runner");
  const trivyLog = path.join(root, "trivy-args.log");
  mkdirSync(bin);
  mkdirSync(runnerTemp);
  executable(
    bin,
    "podman",
    `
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
  const report = findings
    ? `{"Results":[{"Target":"usr/local/bin/app","Secrets":[{"RuleID":"synthetic-rule","Severity":"HIGH","StartLine":3,"Match":"${SECRET_MATCH}"}]}]}`
    : '{"Results":[]}';
  const trivy = executable(
    bin,
    "trivy",
    `
printf '%s\\n' "$*" >> "${trivyLog}"
out=""
while [ $# -gt 0 ]; do
  if [ "$1" = "--output" ]; then out="$2"; fi
  shift
done
printf '%s' '${report}' > "$out"
exit ${trivyExit}`,
  );
  return { root, runnerTemp, trivyLog, trivy, bin };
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
 * @param {ReturnType<typeof sandbox>} box - The sandbox a test used.
 * @returns {string[]} The arguments each scanner call received.
 */
function scannerCalls(box) {
  try {
    return readFileSync(box.trivyLog, "utf8").trim().split("\n");
  } catch {
    return [];
  }
}

test("the scan refuses to run without a scanner and at least one image", () => {
  const box = sandbox({ findings: false, trivyExit: 0 });
  try {
    assert.equal(runScript(box, []).status, USAGE_STATUS);
    assert.equal(runScript(box, [box.trivy]).status, USAGE_STATUS);
  } finally {
    rmSync(box.root, { recursive: true, force: true });
  }
});

test("clean images pass, are scanned for secrets only, and each history is printed", () => {
  const box = sandbox({ findings: false, trivyExit: 0 });
  try {
    const run = runScript(box, [box.trivy, ...IMAGES]);
    assert.equal(run.status, 0, run.output);
    for (const image of IMAGES) {
      assert.ok(run.output.includes(`HISTORY ${image}`), `the history of ${image} must be printed`);
    }
    const calls = scannerCalls(box);
    assert.equal(calls.length, IMAGES.length, "every image is scanned");
    for (const call of calls) {
      assert.ok(call.includes("--scanners secret"), "the scanner runs the secret scanner");
      assert.equal(call.includes("vuln"), false, "the scanner runs no vulnerability scan here");
    }
    assert.deepEqual(readdirSync(box.runnerTemp), [], "the scan leaves no archive or report behind");
  } finally {
    rmSync(box.root, { recursive: true, force: true });
  }
});

test("a finding fails the scan, names its rule and file, and never prints the matched value", () => {
  const box = sandbox({ findings: true, trivyExit: 0 });
  try {
    const run = runScript(box, [box.trivy, ...IMAGES]);
    assert.equal(run.status, 1, run.output);
    assert.ok(run.output.includes("synthetic-rule"), "the rule must be named");
    assert.ok(run.output.includes("usr/local/bin/app"), "the file must be named");
    assert.equal(run.output.includes(SECRET_MATCH), false, "the matched value must never be printed");
    assert.equal(scannerCalls(box).length, IMAGES.length, "a finding in one image does not skip the other");
    assert.deepEqual(readdirSync(box.runnerTemp), [], "the scan leaves no report behind");
  } finally {
    rmSync(box.root, { recursive: true, force: true });
  }
});

test("a scanner failure stops the scan with its own status, which is not a pass", () => {
  const box = sandbox({ findings: false, trivyExit: 3 });
  try {
    const run = runScript(box, [box.trivy, ...IMAGES]);
    assert.equal(run.status, SCANNER_FAILURE_STATUS, run.output);
  } finally {
    rmSync(box.root, { recursive: true, force: true });
  }
});
