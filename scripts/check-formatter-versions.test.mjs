// Copyright (c) 2026 wahidyankf
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const EXECUTABLE_MODE = 0o755;
const checker = fileURLToPath(new URL("check-formatter-versions.mjs", import.meta.url));

/**
 * Build a repository root whose repo-config.yml pins the two formatters and whose Brewfile records the same pins,
 * and a PATH directory that holds stand-in executables reporting the given version text. A null text leaves that
 * executable absent from PATH.
 */
/**
 * @param {{ rustText?: string | null, clangText?: string | null, clangPin?: string, clangPinned?: boolean,
 *   brewRust?: string | null, brewClang?: string | null, brewText?: string, repoConfig?: string }} [options]
 * @returns {{ root: string, bin: string }}
 */
function fixture({
  rustText = "rustfmt 1.10.0-stable (58cf8f9c35 2026-10-13)",
  clangText = "Ubuntu clang-format version 21.1.8 (6ubuntu1)",
  clangPin = "21.1.8",
  clangPinned = true,
  brewRust = "1.10.0",
  brewClang = "21.1.8",
  brewText,
  repoConfig,
} = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), "formatter-versions-"));
  const bin = path.join(root, "bin");
  mkdirSync(bin);
  const clangVersion = clangPinned ? `, version: "${clangPin}"` : "";
  writeFileSync(
    path.join(root, "repo-config.yml"),
    [
      "toolchains:",
      "  entries:",
      '    - { id: rustfmt, executable: rustfmt, probe: [--version], required: true, version: "1.10.0" }',
      `    - { id: clang-format, executable: clang-format, probe: [--version], required: true${clangVersion} }`,
      "",
    ].join("\n"),
  );
  if (repoConfig !== undefined) {
    writeFileSync(path.join(root, "repo-config.yml"), repoConfig);
  }
  const brewLines = [
    brewRust === null ? null : `brew "rustup" # formatter-pin: rustfmt ${brewRust}`,
    brewClang === null ? null : `brew "clang-format" # formatter-pin: clang-format ${brewClang}`,
  ];
  writeFileSync(path.join(root, "Brewfile"), brewText ?? `${brewLines.filter((line) => line !== null).join("\n")}\n`);
  /** @type {[string, string | null][]} */
  const formatterTexts = [
    ["rustfmt", rustText],
    ["clang-format", clangText],
  ];
  for (const [name, text] of formatterTexts) {
    if (text === null) {
      continue;
    }
    const executable = path.join(bin, name);
    writeFileSync(executable, `#!/bin/sh\necho "${text}"\n`);
    chmodSync(executable, EXECUTABLE_MODE);
  }
  return { root, bin };
}

/**
 * @param {string} root
 * @param {string} bin
 * @returns {import("node:child_process").SpawnSyncReturns<string>}
 */
function run(root, bin) {
  return spawnSync(process.execPath, [checker], { cwd: root, env: { PATH: bin }, encoding: "utf8" });
}

/**
 * @param {Parameters<typeof fixture>[0]} options
 * @param {(result: import("node:child_process").SpawnSyncReturns<string>) => void} body
 */
function withFixture(options, body) {
  const { root, bin } = fixture(options);
  try {
    body(run(root, bin));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("the checker accepts the releases that repo-config.yml pins", () => {
  withFixture({}, (result) => {
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /match the repo-config.yml pins/u);
  });
});

test("the checker refuses a seeded wrong clang-format release", () => {
  withFixture({ clangText: "Ubuntu clang-format version 21.1.6 (6ubuntu1)" }, (result) => {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /clang-format: expected version 21.1.8, found Ubuntu clang-format version 21.1.6/u);
  });
});

test("the checker refuses a release that only shares the pinned prefix", () => {
  withFixture({ clangText: "clang-format version 21.1.80" }, (result) => {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /clang-format: expected version 21.1.8/u);
  });
});

test("the checker refuses a rustfmt that reports another release", () => {
  withFixture({ rustText: "rustfmt 1.9.0-stable (abc 2026-01-01)" }, (result) => {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /rustfmt: expected version 1.10.0/u);
  });
});

test("the checker refuses a formatter that is not on PATH", () => {
  withFixture({ clangText: null }, (result) => {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /clang-format: expected version 21.1.8/u);
  });
});

test("the checker refuses a pin that has no exact version", () => {
  withFixture({ clangPinned: false }, (result) => {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /clang-format has no exact version pin in repo-config.yml toolchains/u);
  });
});

test("the checker refuses a Brewfile that records a wrong clang-format release", () => {
  withFixture({ brewClang: "21.1.6" }, (result) => {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /clang-format: Brewfile records 21.1.6, expected 21.1.8/u);
  });
});

test("the checker refuses a Brewfile version that only shares the pinned prefix", () => {
  withFixture({ brewClang: "21.1.80" }, (result) => {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /clang-format: Brewfile records 21.1.80, expected 21.1.8/u);
  });
});

test("the checker refuses a Brewfile that has no pin line for rustfmt", () => {
  withFixture({ brewRust: null }, (result) => {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /rustfmt: Brewfile has no formatter-pin line/u);
  });
});

test("the checker refuses a pin written as a comment instead of a brew entry", () => {
  withFixture({ brewText: '# formatter-pin: clang-format 21.1.8\nbrew "jq"\n' }, (result) => {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /clang-format: Brewfile has no formatter-pin line/u);
  });
});

test("refuses a repo-config without a usable toolchain list, and accepts a probe written as one scalar", () => {
  for (const repoConfig of ["3\n", "name: x\n", "toolchains: 3\n", "toolchains:\n  entries: 3\n"]) {
    withFixture({ repoConfig }, (result) => {
      assert.notEqual(result.status, 0, repoConfig);
      assert.match(result.stderr, /has no exact version pin in repo-config\.yml/u, repoConfig);
    });
  }
  const scalarProbe = [
    "toolchains:",
    "  entries:",
    '    - { id: rustfmt, executable: rustfmt, probe: --version, required: true, version: "1.10.0" }',
    '    - { id: clang-format, executable: clang-format, probe: --version, required: true, version: "21.1.8" }',
    "",
  ].join("\n");
  withFixture({ repoConfig: scalarProbe }, (result) => {
    assert.equal(result.status, 0, result.stderr);
  });
});
