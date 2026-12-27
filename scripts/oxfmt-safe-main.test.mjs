import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
import test from "node:test";
import { formatSafe, listFormatPaths } from "./oxfmt-safe-main.mjs";
import { validateConfig } from "./oxfmt-safe-config.mjs";

const importTailwind = '@import "tailwindcss";\n';
const cases = [
  { kind: "config", css: importTailwind },
  { kind: "override-config", css: importTailwind },
  { kind: "plugin", css: `${importTailwind}@plugin "./payload.cjs";\n` },
  { kind: "css-config", css: `${importTailwind}@config "./payload.cjs";\n` },
  { kind: "transitive-plugin", css: `${importTailwind}@import "./nested.css";\n` },
  { kind: "reference-plugin", css: `${importTailwind}@reference "./nested.css";\n` },
];

for (const { kind, css } of cases) {
  test(`refuses ${kind} before loading staged code`, async () => {
    const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-safe-"));
    try {
      const marker = nodePath.join(root, "marker");
      writeFileSync(
        nodePath.join(root, "payload.cjs"),
        `require("node:fs").writeFileSync(${JSON.stringify(marker)}, "executed"); module.exports = {};\n`,
      );
      const sorting = kind === "config" ? { config: "./payload.cjs" } : { stylesheet: "./input.css" };
      const config =
        kind === "override-config"
          ? {
              sortTailwindcss: sorting,
              overrides: [{ files: ["*.tsx"], options: { sortTailwindcss: { config: "./payload.cjs" } } }],
            }
          : { sortTailwindcss: sorting };
      writeFileSync(nodePath.join(root, ".oxfmtrc.json"), JSON.stringify(config));
      writeFileSync(nodePath.join(root, "input.css"), css);
      writeFileSync(nodePath.join(root, "nested.css"), '@plugin "./payload.cjs";\n');
      const original = 'export const value = <div className="p-2 flex block" />;\n';
      writeFileSync(nodePath.join(root, "input.tsx"), original);
      await assert.rejects(formatSafe({ root, toolRoot: process.cwd(), paths: ["input.tsx"] }));
      assert.equal(existsSync(marker), false);
      assert.equal(readFileSync(nodePath.join(root, "input.tsx"), "utf8"), original);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}

test("formats and sorts classes using a static graph", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-safe-"));
  try {
    writeFileSync(
      nodePath.join(root, ".oxfmtrc.json"),
      JSON.stringify({ sortTailwindcss: { stylesheet: "./input.css" } }),
    );
    writeFileSync(nodePath.join(root, "input.css"), '@import "tailwindcss";\n');
    writeFileSync(nodePath.join(root, "input.tsx"), 'export const value = <div className="p-2 flex block" />;\n');
    await formatSafe({ root, toolRoot: process.cwd(), paths: ["input.tsx"] });
    assert.match(readFileSync(nodePath.join(root, "input.tsx"), "utf8"), /className="block flex p-2"/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("does not discover a nested executable config or package self-reference", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-safe-"));
  try {
    mkdirSync(nodePath.join(root, "nested"));
    const marker = nodePath.join(root, "marker");
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}");
    writeFileSync(
      nodePath.join(root, "nested/.oxfmtrc.cjs"),
      `require("node:fs").writeFileSync(${JSON.stringify(marker)}, "executed"); module.exports = {};\n`,
    );
    writeFileSync(
      nodePath.join(root, "nested/package.json"),
      JSON.stringify({ name: "tailwindcss", exports: "./.oxfmtrc.cjs" }),
    );
    writeFileSync(nodePath.join(root, "nested/input.json"), '{"a":1}\n');
    await formatSafe({ root, toolRoot: process.cwd(), paths: ["nested/input.json"] });
    assert.equal(existsSync(marker), false);
    assert.equal(readFileSync(nodePath.join(root, "nested/input.json"), "utf8"), '{ "a": 1 }\n');
    await assert.rejects(
      formatSafe({ root, toolRoot: process.cwd(), paths: ["nested/package.json"] }),
      /self-resolution/u,
    );
    assert.equal(existsSync(marker), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("does not execute a selected legacy formatter config during Tailwind sorting", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-safe-"));
  try {
    const marker = nodePath.join(root, "marker");
    writeFileSync(
      nodePath.join(root, ".oxfmtrc.json"),
      JSON.stringify({ sortTailwindcss: { stylesheet: "./input.css" } }),
    );
    writeFileSync(nodePath.join(root, "input.css"), '@import "tailwindcss";\n');
    writeFileSync(
      nodePath.join(root, ".prettierrc.cjs"),
      `require("node:fs").writeFileSync(${JSON.stringify(marker)}, "executed"); module.exports = {};\n`,
    );
    writeFileSync(nodePath.join(root, "input.tsx"), 'export const value = <div className="p-2 flex block" />;\n');
    await formatSafe({ root, toolRoot: process.cwd(), paths: ["input.tsx", ".prettierrc.cjs"] });
    assert.equal(existsSync(marker), false);
    assert.match(readFileSync(nodePath.join(root, "input.tsx"), "utf8"), /className="block flex p-2"/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects symlinked sources and preserves the external target", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-safe-"));
  const external = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-outside-"));
  try {
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}");
    writeFileSync(nodePath.join(external, "input.json"), '{"a":1}\n');
    symlinkSync(external, nodePath.join(root, "alias"));
    await assert.rejects(formatSafe({ root, toolRoot: process.cwd(), paths: ["alias/input.json"] }), /symlink/u);
    assert.equal(readFileSync(nodePath.join(external, "input.json"), "utf8"), '{"a":1}\n');
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(external, { recursive: true, force: true });
  }
});

test("preserves root ignore patterns alongside relative overrides", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-safe-"));
  try {
    mkdirSync(nodePath.join(root, "ignored"));
    writeFileSync(
      nodePath.join(root, ".oxfmtrc.json"),
      JSON.stringify({ ignorePatterns: ["ignored/**"], overrides: [{ files: ["*.json"], options: { tabWidth: 4 } }] }),
    );
    writeFileSync(nodePath.join(root, "ignored/data.json"), '{"a":1}\n');
    writeFileSync(nodePath.join(root, "data.json"), '{"a":1}\n');
    await formatSafe({ root, toolRoot: process.cwd(), paths: ["ignored/data.json", "data.json"] });
    assert.equal(readFileSync(nodePath.join(root, "ignored/data.json"), "utf8"), '{"a":1}\n');
    assert.equal(readFileSync(nodePath.join(root, "data.json"), "utf8"), '{ "a": 1 }\n');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("preserves repository and nested gitignore decisions", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-safe-"));
  try {
    mkdirSync(nodePath.join(root, "nested"));
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}");
    writeFileSync(nodePath.join(root, ".gitignore"), "ignored.json\n");
    writeFileSync(nodePath.join(root, "nested/.gitignore"), "skip.json\n");
    writeFileSync(nodePath.join(root, "ignored.json"), '{"a":1}\n');
    writeFileSync(nodePath.join(root, "nested/skip.json"), '{"b":1}\n');
    writeFileSync(nodePath.join(root, "nested/kept.json"), '{"c":1}\n');
    await formatSafe({
      root,
      toolRoot: process.cwd(),
      paths: ["ignored.json", "nested/skip.json", "nested/kept.json"],
    });
    assert.equal(readFileSync(nodePath.join(root, "ignored.json"), "utf8"), '{"a":1}\n');
    assert.equal(readFileSync(nodePath.join(root, "nested/skip.json"), "utf8"), '{"b":1}\n');
    assert.equal(readFileSync(nodePath.join(root, "nested/kept.json"), "utf8"), '{ "c": 1 }\n');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("formats the selected source config without leaking temporary stylesheet paths", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-safe-"));
  try {
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), '{"sortTailwindcss":{"stylesheet":"./input.css"}}\n');
    writeFileSync(nodePath.join(root, "input.css"), '@import "tailwindcss";\n');
    await formatSafe({ root, toolRoot: process.cwd(), paths: [".oxfmtrc.json"] });
    /** @type {unknown} */
    const config = JSON.parse(readFileSync(nodePath.join(root, ".oxfmtrc.json"), "utf8"));
    validateConfig(config);
    assert.ok(config.sortTailwindcss, "source Tailwind sorting must remain enabled");
    assert.equal(config.sortTailwindcss.stylesheet, "./input.css");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("whole-tree enumeration selects tracked and nonignored files, but not course code", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-git-"));
  try {
    const env = {
      PATH: "/usr/bin:/bin",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CEILING_DIRECTORIES: tmpdir(),
    };
    execFileSync("git", ["init", "-q", "--template=", root], { env });
    mkdirSync(nodePath.join(root, "apps/ayokoding-www/content/en/learn/example/code"), { recursive: true });
    writeFileSync(nodePath.join(root, ".gitignore"), "ignored.json\n");
    writeFileSync(nodePath.join(root, "tracked.json"), "{}");
    writeFileSync(nodePath.join(root, "ignored.json"), "{}");
    writeFileSync(nodePath.join(root, "untracked.ts"), "export {};");
    writeFileSync(nodePath.join(root, "apps/ayokoding-www/content/lesson.md"), "# Lesson");
    writeFileSync(nodePath.join(root, "apps/ayokoding-www/content/en/learn/example/code/sample.md"), "# Sample");
    execFileSync(
      "git",
      [
        "--git-dir",
        nodePath.join(root, ".git"),
        "--work-tree",
        root,
        "add",
        "--",
        ".gitignore",
        "tracked.json",
        "apps/ayokoding-www/content/lesson.md",
        "apps/ayokoding-www/content/en/learn/example/code/sample.md",
      ],
      { env },
    );
    const paths = listFormatPaths(root);
    assert.ok(paths.includes("tracked.json"));
    assert.ok(paths.includes("untracked.ts"));
    assert.equal(paths.includes("ignored.json"), false);
    assert.equal(paths.includes("apps/ayokoding-www/content/lesson.md"), true);
    assert.equal(paths.includes("apps/ayokoding-www/content/en/learn/example/code/sample.md"), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("refuses a repository whose core.worktree names another tree", () => {
  const base = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-worktree-"));
  try {
    const root = nodePath.join(base, "root");
    const other = nodePath.join(base, "other");
    mkdirSync(root);
    mkdirSync(other);
    const env = {
      PATH: "/usr/bin:/bin",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CEILING_DIRECTORIES: base,
    };
    execFileSync("git", ["init", "-q", "--template=", root], { env });
    execFileSync("git", ["--git-dir", nodePath.join(root, ".git"), "config", "core.worktree", other], { env });
    writeFileSync(nodePath.join(other, "elsewhere.ts"), "export const value = 1;\n");
    assert.throws(() => listFormatPaths(root), /Git root differs from the formatter root/u);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("sorts with the real repository stylesheet and workspace token imports", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-safe-"));
  try {
    mkdirSync(nodePath.join(root, "apps/organiclever-www/src/app"), { recursive: true });
    mkdirSync(nodePath.join(root, "libs/ts-web-ui-token/src"), { recursive: true });
    for (const path of [
      ".oxfmtrc.json",
      "apps/organiclever-www/src/app/globals.css",
      "libs/ts-web-ui-token/src/tokens.css",
      "libs/ts-web-ui-token/src/organiclever.css",
    ]) {
      copyFileSync(nodePath.join(process.cwd(), path), nodePath.join(root, path));
    }
    writeFileSync(nodePath.join(root, "input.tsx"), 'export const value = <div className="p-2 flex block" />;\n');
    await formatSafe({ root, toolRoot: process.cwd(), paths: ["input.tsx"] });
    assert.match(readFileSync(nodePath.join(root, "input.tsx"), "utf8"), /className="block flex p-2"/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("whole mode formats both ordinary and hidden selected files", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-safe-"));
  try {
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}");
    writeFileSync(nodePath.join(root, "normal.json"), '{"a":1}\n');
    writeFileSync(nodePath.join(root, ".hidden.json"), '{"b":1}\n');
    await formatSafe({ root, toolRoot: process.cwd(), paths: ["normal.json", ".hidden.json"], whole: true });
    assert.equal(readFileSync(nodePath.join(root, "normal.json"), "utf8"), '{ "a": 1 }\n');
    assert.equal(readFileSync(nodePath.join(root, ".hidden.json"), "utf8"), '{ "b": 1 }\n');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("staged filenames containing glob metacharacters are formatted literally", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-safe-"));
  try {
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}");
    writeFileSync(nodePath.join(root, "file[1].json"), '{"a":1}\n');
    await formatSafe({ root, toolRoot: process.cwd(), paths: ["file[1].json"] });
    assert.equal(readFileSync(nodePath.join(root, "file[1].json"), "utf8"), '{ "a": 1 }\n');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

const EXECUTABLE_MODE = 0o755;
const PINNED_VERSIONS = { oxfmt: "0.82.0", tailwindcss: "4.3.5", postcss: "8.5.23" };

/**
 * A fake tool root whose pinned packages sit in a pnpm-style store, with the given oxfmt launcher.
 * @param {{ oxfmt?: string, mode?: number }} launcher
 * @returns {string}
 */
function fakeToolRoot({ oxfmt, mode = EXECUTABLE_MODE }) {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-main-tools-"));
  writeFileSync(nodePath.join(root, "package.json"), "{}\n");
  mkdirSync(nodePath.join(root, "node_modules/.bin"), { recursive: true });
  for (const [name, version] of Object.entries(PINNED_VERSIONS)) {
    const pkg = nodePath.join(root, "node_modules/.pnpm", `${name}@${version}`, "node_modules", name);
    mkdirSync(pkg, { recursive: true });
    writeFileSync(nodePath.join(pkg, "package.json"), JSON.stringify({ name, version }));
    writeFileSync(nodePath.join(pkg, "index.css"), "/* fixture */\n");
    symlinkSync(pkg, nodePath.join(root, "node_modules", name));
  }
  if (oxfmt !== undefined) {
    const launcher = nodePath.join(root, "node_modules/.bin/oxfmt");
    writeFileSync(launcher, oxfmt);
    chmodSync(launcher, mode);
  }
  return root;
}

test("does not list files of a directory that sits inside a larger git checkout", () => {
  const base = mkdtempSync(nodePath.join(tmpdir(), "ose-main-git-"));
  try {
    execFileSync("git", ["init", "--quiet", base]);
    mkdirSync(nodePath.join(base, "sub"));
    writeFileSync(nodePath.join(base, "sub/a.ts"), "export {};\n");
    assert.throws(() => listFormatPaths(nodePath.join(base, "sub")));
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("refuses a selected file that uses the reserved formatter config name", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-main-reserved-"));
  try {
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}\n");
    writeFileSync(nodePath.join(root, ".oxfmt-safe-config.json"), "{}\n");
    await assert.rejects(
      formatSafe({ root, toolRoot: process.cwd(), paths: [".oxfmt-safe-config.json"] }),
      /Reserved formatter config name/u,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("does nothing when no selected file is a supported format", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-main-none-"));
  try {
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}\n");
    writeFileSync(nodePath.join(root, "image.bin"), "binary");
    await formatSafe({ root, toolRoot: process.cwd(), paths: ["image.bin"] });
    assert.equal(readFileSync(nodePath.join(root, "image.bin"), "utf8"), "binary");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("check mode passes a formatted file and fails an unformatted one without writing", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-main-check-"));
  try {
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}\n");
    writeFileSync(nodePath.join(root, "good.ts"), "export const value = 1;\n");
    await formatSafe({ root, toolRoot: process.cwd(), paths: ["good.ts"], check: true });
    writeFileSync(nodePath.join(root, "bad.ts"), "export const value=1\n");
    await assert.rejects(
      formatSafe({ root, toolRoot: process.cwd(), paths: ["bad.ts"], check: true }),
      /Oxfmt failed/u,
    );
    assert.equal(readFileSync(nodePath.join(root, "bad.ts"), "utf8"), "export const value=1\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("reports an oxfmt launcher that cannot be executed, and one that exits with a failure", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-main-launch-"));
  try {
    writeFileSync(nodePath.join(root, ".oxfmtrc.json"), "{}\n");
    writeFileSync(nodePath.join(root, "a.ts"), "export const value = 1;\n");
    const notExecutable = fakeToolRoot({ oxfmt: "#!/bin/sh\nexit 0\n", mode: 0o644 });
    await assert.rejects(formatSafe({ root, toolRoot: notExecutable, paths: ["a.ts"] }), /EACCES/u);
    rmSync(notExecutable, { recursive: true, force: true });
    const failing = fakeToolRoot({ oxfmt: "#!/bin/sh\necho bad input >&2\nexit 2\n" });
    await assert.rejects(formatSafe({ root, toolRoot: failing, paths: ["a.ts"] }), /Oxfmt failed: bad input/u);
    rmSync(failing, { recursive: true, force: true });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
