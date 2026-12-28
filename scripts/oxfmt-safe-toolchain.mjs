import { copyFileSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { isRecord } from "./oxfmt-safe-config.mjs";

const PINNED_PACKAGES = new Map([
  ["oxfmt", "0.82.0"],
  ["tailwindcss", "4.3.5"],
  ["postcss", "8.5.23"],
]);

/**
 * @param {string} from
 * @param {string} to
 */
function copyDirectory(from, to) {
  mkdirSync(to, { recursive: true, mode: 0o700 });
  for (const name of readdirSync(from)) {
    const input = path.resolve(from, name);
    const output = path.resolve(to, name);
    const stat = lstatSync(input);
    if (stat.isSymbolicLink()) {
      throw new Error("Unexpected link in trusted Tailwind package");
    }
    if (stat.isDirectory()) {
      copyDirectory(input, output);
    } else if (stat.isFile()) {
      copyFileSync(input, output);
    } else {
      throw new Error("Unexpected special file in trusted Tailwind package");
    }
  }
}

/**
 * Refuse a manifest path, relative to the pnpm store, that is empty, climbs out of the store, or is absolute.
 * @param {string} rel
 */
export function refuseOutsideStore(rel) {
  if (!rel || rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    throw new Error("Toolchain package outside approved store");
  }
}

/**
 * @param {string} toolRoot
 * @param {string} mirrorRoot
 * @returns {string}
 */
export function copyPinnedTailwind(toolRoot, mirrorRoot) {
  const root = realpathSync(toolRoot);
  const require = createRequire(path.resolve(root, "package.json"));
  const store = realpathSync(path.resolve(root, "node_modules/.pnpm"));
  for (const [name, expected] of PINNED_PACKAGES) {
    const manifest = realpathSync(require.resolve(`${name}/package.json`));
    const rel = path.relative(store, manifest);
    refuseOutsideStore(rel);
    // Require.resolve only resolves the manifest path; the manifest is read and parsed here, as a JSON object.
    /** @type {unknown} */
    const metadata = JSON.parse(readFileSync(manifest, "utf8"));
    if (!isRecord(metadata) || metadata.version !== expected) {
      throw new Error(`Unexpected ${name} version`);
    }
  }
  const packageRoot = path.dirname(realpathSync(require.resolve("tailwindcss/package.json")));
  const destination = path.resolve(mirrorRoot, "node_modules/tailwindcss");
  copyDirectory(packageRoot, destination);
  return destination;
}
