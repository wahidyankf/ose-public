import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import nodePath from "node:path";
import test from "node:test";
import { copyPinnedTailwind } from "./oxfmt-safe-toolchain.mjs";
import { isRecord } from "./oxfmt-safe-config.mjs";

test("copies only the verified pinned Tailwind package into the controlled root", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-trusted-tools-"));
  try {
    const copied = copyPinnedTailwind(process.cwd(), root);
    /** @type {unknown} */
    const metadata = JSON.parse(readFileSync(nodePath.join(copied, "package.json"), "utf8"));
    assert.ok(isRecord(metadata));
    assert.equal(metadata.version, "4.3.5");
    const require = createRequire(nodePath.join(root, "index.cjs"));
    /** @type {unknown} */
    const tailwind = require("tailwindcss");
    assert.ok((tailwind !== null && typeof tailwind === "object") || typeof tailwind === "function");
    assert.equal(typeof Reflect.get(tailwind, "__unstable__loadDesignSystem"), "function");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
