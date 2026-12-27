import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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

const PINNED = { oxfmt: "0.82.0", tailwindcss: "4.3.5", postcss: "8.5.23" };

/**
 * A fake pnpm layout: each pinned package lives in node_modules/.pnpm and is linked from node_modules.
 * @param {{ versions?: Record<string, string>, extra?: (store: string) => void }} [options]
 * @returns {string}
 */
function fakeToolRoot({ versions = PINNED, extra } = {}) {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-toolchain-fixture-"));
  writeFileSync(nodePath.join(root, "package.json"), "{}\n");
  mkdirSync(nodePath.join(root, "node_modules"));
  for (const [name, version] of Object.entries(versions)) {
    const pkg = nodePath.join(root, "node_modules/.pnpm", `${name}@${version}`, "node_modules", name);
    mkdirSync(pkg, { recursive: true });
    writeFileSync(nodePath.join(pkg, "package.json"), JSON.stringify({ name, version }));
    writeFileSync(nodePath.join(pkg, "index.css"), "/* fixture */\n");
    symlinkSync(pkg, nodePath.join(root, "node_modules", name));
  }
  extra?.(nodePath.join(root, "node_modules/.pnpm/tailwindcss@4.3.5/node_modules/tailwindcss"));
  return root;
}

test("copies the pinned Tailwind package with its nested directories", () => {
  const root = fakeToolRoot({
    extra: (pkg) => {
      mkdirSync(nodePath.join(pkg, "dist"));
      writeFileSync(nodePath.join(pkg, "dist/nested.css"), "/* nested */\n");
    },
  });
  const mirror = mkdtempSync(nodePath.join(tmpdir(), "ose-toolchain-mirror-"));
  try {
    const destination = copyPinnedTailwind(root, mirror);
    assert.equal(readFileSync(nodePath.join(destination, "dist/nested.css"), "utf8"), "/* nested */\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(mirror, { recursive: true, force: true });
  }
});

test("refuses a pinned package whose version differs from the pin", () => {
  for (const manifest of ['{"version":"0.81.0"}']) {
    const root = fakeToolRoot({});
    const mirror = mkdtempSync(nodePath.join(tmpdir(), "ose-toolchain-mirror-"));
    try {
      writeFileSync(nodePath.join(root, "node_modules/.pnpm/oxfmt@0.82.0/node_modules/oxfmt/package.json"), manifest);
      assert.throws(() => copyPinnedTailwind(root, mirror), /Unexpected oxfmt version/u);
    } finally {
      rmSync(root, { recursive: true, force: true });
      rmSync(mirror, { recursive: true, force: true });
    }
  }
});

test("refuses a pinned package that resolves outside the approved store", () => {
  const root = fakeToolRoot({});
  const mirror = mkdtempSync(nodePath.join(tmpdir(), "ose-toolchain-mirror-"));
  try {
    // The link points at node_modules itself, so the manifest resolves to a file above the store.
    writeFileSync(nodePath.join(root, "node_modules/package.json"), JSON.stringify({ version: "0.82.0" }));
    rmSync(nodePath.join(root, "node_modules/oxfmt"));
    symlinkSync(nodePath.join(root, "node_modules"), nodePath.join(root, "node_modules/oxfmt"));
    assert.throws(() => copyPinnedTailwind(root, mirror), /outside approved store/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(mirror, { recursive: true, force: true });
  }
});

test("refuses a link or a special file inside the trusted Tailwind package", () => {
  const mirror = mkdtempSync(nodePath.join(tmpdir(), "ose-toolchain-mirror-"));
  try {
    const linked = fakeToolRoot({ extra: (pkg) => symlinkSync("index.css", nodePath.join(pkg, "link.css")) });
    assert.throws(() => copyPinnedTailwind(linked, mirror), /Unexpected link in trusted Tailwind package/u);
    rmSync(linked, { recursive: true, force: true });

    const special = fakeToolRoot({
      extra: (pkg) => {
        const made = spawnSync("mkfifo", [nodePath.join(pkg, "pipe")]);
        assert.equal(made.status, 0, made.stderr?.toString());
      },
    });
    assert.throws(() => copyPinnedTailwind(special, mirror), /Unexpected special file in trusted Tailwind package/u);
    rmSync(special, { recursive: true, force: true });
  } finally {
    rmSync(mirror, { recursive: true, force: true });
  }
});

test("refuses a manifest path that is empty, climbs out of the store, or is absolute", async () => {
  const toolchain = await import("./oxfmt-safe-toolchain.mjs");
  const outside = /Toolchain package outside approved store/u;
  assert.throws(() => toolchain.refuseOutsideStore(""), outside);
  assert.throws(() => toolchain.refuseOutsideStore(".."), outside);
  assert.throws(() => toolchain.refuseOutsideStore(`..${nodePath.sep}pkg${nodePath.sep}package.json`), outside);
  assert.throws(() => toolchain.refuseOutsideStore(nodePath.resolve("/pkg/package.json")), outside);
  assert.equal(toolchain.refuseOutsideStore(`pkg${nodePath.sep}package.json`), undefined);
});
