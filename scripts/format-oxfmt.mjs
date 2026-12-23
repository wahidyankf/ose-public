// Formats files with the pinned Oxfmt through the safe wrapper. A direct oxfmt call cannot provide these guards:
// it does not refuse executable config or CSS directives (@plugin, @config), does not verify that sources are
// unchanged before writing, and does not format a mirror with nested config disabled. The wrapper does all three:
// oxfmt-safe-config.mjs and oxfmt-safe-css.mjs refuse those inputs, oxfmt-safe-main.mjs formats a scratch mirror,
// and oxfmt-safe-apply.mjs with oxfmt-safe-exchange.py copies back only bytes whose sources still match.
// Its tests run in the oxfmt-safe-tests gate.
import { accessSync, constants, lstatSync } from "node:fs";
import path from "node:path";
import { env as inheritedEnvironment } from "node:process";
import { formatSafe, listFormatPaths } from "./oxfmt-safe-main.mjs";

const SCRIPT_ARGUMENT_START = 2;
const [mode, separator, ...explicit] = process.argv.slice(SCRIPT_ARGUMENT_START);
if (
  mode === undefined ||
  !["staged", "write", "check", "markdown-write", "markdown-check"].includes(mode) ||
  separator !== "--" ||
  (mode !== "staged" && explicit.length > 0)
) {
  throw new Error("Invalid formatter invocation");
}
let toolRoot;
for (const directory of (inheritedEnvironment.PATH ?? "").split(path.delimiter)) {
  if (!directory.endsWith("/node_modules/.bin")) {
    continue;
  }
  const executable = path.join(directory, "oxfmt");
  try {
    if (!lstatSync(executable).isFile()) {
      continue;
    }
    accessSync(executable, constants.X_OK);
    toolRoot = path.resolve(directory, "../..");
    break;
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
      throw error;
    }
  }
}
if (!toolRoot) {
  throw new Error("Pinned local Oxfmt is unavailable");
}
const root = process.cwd();
let paths = mode === "staged" ? explicit : listFormatPaths(root);
if (mode.startsWith("markdown-")) {
  paths = paths.filter((filename) => filename.endsWith(".md"));
}
await formatSafe({ root, toolRoot, paths, check: mode.endsWith("check"), whole: mode !== "staged" });
