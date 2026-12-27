// Copyright (c) 2026 wahidyankf
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { env as inheritedEnvironment } from "node:process";

// The wrapper runs from the repository with a fixture as its working directory, so its lines count.
const wrapper = fileURLToPath(new URL("format-oxfmt.mjs", import.meta.url));
const NOT_EXECUTABLE_MODE = 0o644;
const repoBin = fileURLToPath(new URL("../node_modules/.bin", import.meta.url));

/**
 * @param {(root: string) => void} body
 */
function inFixture(body) {
  const root = mkdtempSync(path.join(os.tmpdir(), "format-oxfmt-"));
  try {
    writeFileSync(path.join(root, "a.md"), "#   Title\n");
    writeFileSync(path.join(root, "b.ts"), "const  x=1;\n");
    writeFileSync(path.join(root, ".oxfmtrc.json"), "{}\n");
    spawnSync("git", ["init", "--quiet", root]);
    spawnSync("git", ["-C", root, "add", "a.md", "b.ts", ".oxfmtrc.json"]);
    body(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/**
 * @param {string} cwd
 * @param {string[]} args
 * @param {string} PATH
 * @returns {import("node:child_process").SpawnSyncReturns<string>}
 */
function run(cwd, args, PATH = repoBin + path.delimiter + (inheritedEnvironment.PATH ?? "")) {
  return spawnSync(process.execPath, [wrapper, ...args], { cwd, encoding: "utf8", env: { PATH } });
}

test("refuses an invocation without a known mode, the -- separator, or explicit paths outside staged", () => {
  inFixture((root) => {
    for (const args of [[], ["bogus", "--"], ["write"], ["write", "--", "a.md"], ["markdown-check", "a.md"]]) {
      const result = run(root, args);
      assert.notEqual(result.status, 0, args.join(" "));
      assert.match(result.stderr, /Invalid formatter invocation/u, args.join(" "));
    }
  });
});

test("refuses to run when no pinned local Oxfmt is on PATH", () => {
  inFixture((root) => {
    mkdirSync(path.join(root, "empty/node_modules/.bin"), { recursive: true });
    const empty = run(root, ["markdown-check", "--"], path.join(root, "empty/node_modules/.bin"));
    assert.notEqual(empty.status, 0);
    assert.match(empty.stderr, /Pinned local Oxfmt is unavailable/u);

    const directory = path.join(root, "dir/node_modules/.bin");
    mkdirSync(path.join(directory, "oxfmt"), { recursive: true });
    const asDirectory = run(root, ["markdown-check", "--"], directory);
    assert.match(asDirectory.stderr, /Pinned local Oxfmt is unavailable/u);

    const elsewhere = run(root, ["markdown-check", "--"], path.join(root, "plain"));
    assert.match(elsewhere.stderr, /Pinned local Oxfmt is unavailable/u);
  });
});

test("refuses to run without a PATH at all", () => {
  inFixture((root) => {
    const result = spawnSync(process.execPath, [wrapper, "markdown-check", "--"], {
      cwd: root,
      encoding: "utf8",
      env: {},
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Pinned local Oxfmt is unavailable/u);
  });
});

test("refuses a present Oxfmt that is not executable, with the access error", () => {
  inFixture((root) => {
    const directory = path.join(root, "plain/node_modules/.bin");
    mkdirSync(directory, { recursive: true });
    const oxfmt = path.join(directory, "oxfmt");
    writeFileSync(oxfmt, "#!/bin/sh\n");
    chmodSync(oxfmt, NOT_EXECUTABLE_MODE);
    const result = run(root, ["markdown-check", "--"], directory);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /EACCES/u);
  });
});

test("markdown-write formats only the Markdown files of the checkout", () => {
  inFixture((root) => {
    const result = run(root, ["markdown-write", "--"]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(path.join(root, "a.md"), "utf8"), "# Title\n");
    assert.equal(readFileSync(path.join(root, "b.ts"), "utf8"), "const  x=1;\n");
  });
});

test("markdown-check fails on a Markdown file that is not formatted", () => {
  inFixture((root) => {
    const result = run(root, ["markdown-check", "--"]);
    assert.notEqual(result.status, 0);
    assert.equal(readFileSync(path.join(root, "a.md"), "utf8"), "#   Title\n");
  });
});

test("staged formats only the files it is given", () => {
  inFixture((root) => {
    const result = run(root, ["staged", "--", "b.ts"]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(path.join(root, "b.ts"), "utf8"), "const x = 1;\n");
    assert.equal(readFileSync(path.join(root, "a.md"), "utf8"), "#   Title\n");
  });
});
