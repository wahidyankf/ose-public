import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
import { env as inheritedEnvironment } from "node:process";
import test from "node:test";

const repository = nodePath.resolve(import.meta.dirname, "..");
const staged = nodePath.join(repository, "scripts/format-staged");
const env = {
  ...inheritedEnvironment,
  PATH: `${nodePath.join(repository, "node_modules/.bin")}${nodePath.delimiter}${inheritedEnvironment.PATH}`,
};

const importTailwind = '@import "tailwindcss";\n';
const cases = [
  { kind: "config", css: importTailwind },
  { kind: "plugin", css: `${importTailwind}@plugin "./payload.cjs";\n` },
  { kind: "css-config", css: `${importTailwind}@config "./payload.cjs";\n` },
  { kind: "transitive-plugin", css: `${importTailwind}@import "./nested.css";\n` },
];

for (const { kind, css } of cases) {
  test(`refuses ${kind} before loading any staged executable`, () => {
    const root = mkdtempSync(nodePath.join(tmpdir(), "ose-formatter-security-"));
    try {
      mkdirSync(nodePath.join(root, "scripts"));
      for (const file of [
        "format-oxfmt.mjs",
        "oxfmt-safe-main.mjs",
        "oxfmt-safe-config.mjs",
        "oxfmt-safe-css.mjs",
        "oxfmt-safe-mirror.mjs",
        "oxfmt-safe-toolchain.mjs",
        "oxfmt-safe-apply.mjs",
      ]) {
        copyFileSync(nodePath.join(repository, "scripts", file), nodePath.join(root, "scripts", file));
      }
      mkdirSync(nodePath.join(root, "node_modules"));
      symlinkSync(
        realpathSync(nodePath.join(repository, "node_modules/tailwindcss")),
        nodePath.join(root, "node_modules/tailwindcss"),
      );
      const marker = nodePath.join(root, "marker");
      writeFileSync(
        nodePath.join(root, "payload.cjs"),
        `require("node:fs").writeFileSync(${JSON.stringify(marker)}, "executed"); module.exports = {};\n`,
      );
      const sorting = kind === "config" ? { config: "./payload.cjs" } : { stylesheet: "./input.css" };
      writeFileSync(nodePath.join(root, ".oxfmtrc.json"), JSON.stringify({ sortTailwindcss: sorting }));
      writeFileSync(nodePath.join(root, "input.css"), css);
      writeFileSync(nodePath.join(root, "nested.css"), '@plugin "./payload.cjs";\n');
      const original = 'export const value = <div className="p-2 flex block" />;\n';
      writeFileSync(nodePath.join(root, "input.tsx"), original);
      const result = spawnSync(staged, ["input.tsx"], { cwd: root, env, encoding: "utf8" });
      assert.equal(existsSync(marker), false, "staged executable ran");
      assert.notEqual(result.status, 0, result.stderr);
      assert.match(
        result.stderr,
        kind === "config" ? /Unsupported Tailwind sorting option: config/u : /Executable CSS directive/u,
      );
      assert.equal(readFileSync(nodePath.join(root, "input.tsx"), "utf8"), original);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
