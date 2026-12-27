// Formats files with the pinned Oxfmt through the safe wrapper. A direct oxfmt call cannot provide these guards:
// it does not refuse executable config or CSS directives (@plugin, @config), does not verify that sources are
// unchanged before writing, and does not format a mirror with nested config disabled. The wrapper does all three:
// oxfmt-safe-config.mjs and oxfmt-safe-css.mjs refuse those inputs, oxfmt-safe-main.mjs formats a scratch mirror,
// and oxfmt-safe-apply.mjs with oxfmt_safe_exchange.py copies back only bytes whose sources still match.
// Its tests run in the scripts-coverage gate.
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { validateConfig } from "./oxfmt-safe-config.mjs";
import { materializeCssGraph, readCheckedFile } from "./oxfmt-safe-css.mjs";
import { mirrorFiles } from "./oxfmt-safe-mirror.mjs";
import { copyPinnedTailwind } from "./oxfmt-safe-toolchain.mjs";
import { applyFormatted } from "./oxfmt-safe-apply.mjs";

const extensions = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".cjs",
  ".json",
  ".jsonc",
  ".json5",
  ".md",
  ".mdx",
  ".yaml",
  ".yml",
  ".toml",
  ".css",
  ".scss",
  ".html",
  ".vue",
  ".svelte",
  ".astro",
  ".graphql",
  ".gql",
  ".mts",
  ".cts",
  ".less",
]);
// 64 MiB is enough for the path enumeration.
const GIT_LIST_MAX_BYTES = 67_108_864;
/**
 * @param {string} filename
 * @returns {boolean}
 */
const supported = (filename) => extensions.has(path.extname(filename)) || filename.endsWith(".json.example");

/**
 * @param {string} filename
 * @returns {boolean}
 */
function excludedPath(filename) {
  return (
    (filename.startsWith("apps/ayokoding-www/content/") && filename.includes("/code/")) ||
    (filename.startsWith("apps/ayokoding-www/content/") && !/\.mdx?$/u.test(filename)) ||
    filename
      .split("/")
      .some(
        (part) =>
          ["node_modules", ".git", ".ssh", "local-tmp", "worktrees"].includes(part) ||
          part === ".env" ||
          part.startsWith(".env.") ||
          /\.(?:pem|key|p12|pfx)$/iu.test(part),
      )
  );
}

/**
 * @param {string} root
 * @returns {string[]}
 */
export function listFormatPaths(root) {
  const source = realpathSync(root);
  const env = {
    PATH: "/usr/bin:/bin",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CEILING_DIRECTORIES: path.dirname(source),
  };
  // GIT_CEILING_DIRECTORIES keeps git from reading any repository above the root, but a repository-local
  // core.worktree can still point the top level and ls-files at another tree, so the top level is compared.
  const gitRoot = realpathSync(
    execFileSync("git", ["-C", source, "rev-parse", "--show-toplevel"], { env, encoding: "utf8" }).trim(),
  );
  if (gitRoot !== source) {
    throw new Error("Git root differs from the formatter root");
  }
  const output = execFileSync("git", ["-C", source, "ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
    env,
    encoding: "utf8",
    maxBuffer: GIT_LIST_MAX_BYTES,
  });
  return [
    ...new Set(output.split("\0").filter((filename) => filename && !excludedPath(filename) && supported(filename))),
  ];
}

/**
 * Materialize each stylesheet in the existing order. Each step waits for the preceding
 * stylesheet before starting another, preserving sequential access to source and tool roots.
 * @param {import("./oxfmt-safe-config.mjs").FormatterConfig} config
 * @param {string} source
 * @param {string} css
 * @param {import("./oxfmt-safe-css.mjs").CssMappings} mappings
 * @param {string} tools
 * @returns {Promise<Map<string, string>[]>}
 */
async function rewriteSorting(config, source, css, mappings, tools) {
  const requests = [config, ...(config.overrides ?? []).map((override) => override.options)].flatMap((options) =>
    options.sortTailwindcss ? [options.sortTailwindcss] : [],
  );
  /** @type {Map<string, string>[]} */
  const stylesheets = [];
  /**
   * @param {number} index
   * @returns {Promise<void>}
   */
  async function materializeNext(index) {
    const options = requests[index];
    if (!options) {
      return;
    }
    const output = path.join(css, String(index));
    mkdirSync(output, { mode: 0o700 });
    const materialized = await materializeCssGraph(source, options.stylesheet, mappings, output, tools);
    options.stylesheet = materialized.entry;
    stylesheets.push(materialized.graph);
    await materializeNext(index + 1);
  }
  await materializeNext(0);
  return stylesheets;
}

/**
 * @param {readonly Map<string, string>[]} stylesheets
 * @param {string} source
 * @param {string} tailwind
 */
function verifyStylesheets(stylesheets, source, tailwind) {
  for (const graph of stylesheets) {
    for (const [filename, content] of graph) {
      const approved = filename.startsWith(`${source}${path.sep}`) ? source : tailwind;
      if (readCheckedFile(approved, path.relative(approved, filename)) !== content) {
        throw new Error("Stylesheet changed during formatting");
      }
    }
  }
}

/**
 * @param {{root: string, toolRoot: string, paths: readonly string[], check?: boolean, whole?: boolean}} options
 * @returns {Promise<void>}
 */
export async function formatSafe({ root, toolRoot, paths, check = false, whole = false }) {
  const source = realpathSync(root);
  const tools = realpathSync(toolRoot);
  const scratch = mkdtempSync(path.join(tmpdir(), "ose-oxfmt-safe-"));
  const input = path.join(scratch, "inputs");
  const css = path.join(scratch, "css");
  try {
    mkdirSync(input, { mode: 0o700 });
    mkdirSync(css, { mode: 0o700 });
    const configRecords = mirrorFiles(source, input, [".oxfmtrc.json"]);
    /** @type {unknown} */
    const config = JSON.parse(readFileSync(path.join(input, ".oxfmtrc.json"), "utf8"));
    validateConfig(config);
    const tailwind = realpathSync(copyPinnedTailwind(tools, input));
    const mappings = {
      tailwindcss: { root: tailwind, path: "index.css" },
      "@open-sharia-enterprise/ts-web-ui-token/src/tokens.css": {
        root: source,
        path: "libs/ts-web-ui-token/src/tokens.css",
      },
      "@open-sharia-enterprise/ts-web-ui-token/src/organiclever.css": {
        root: source,
        path: "libs/ts-web-ui-token/src/organiclever.css",
      },
    };
    const stylesheets = await rewriteSorting(config, source, css, mappings, tools);
    const selected = [...new Set(paths.filter((filename) => !excludedPath(filename) && supported(filename)))];
    if (selected.includes(".oxfmt-safe-config.json")) {
      throw new Error("Reserved formatter config name");
    }
    const records = mirrorFiles(
      source,
      input,
      selected.filter((filename) => filename !== ".oxfmtrc.json"),
    );
    if (selected.includes(".oxfmtrc.json")) {
      records.push(...configRecords);
    }
    if (records.length === 0) {
      return;
    }
    const ignoreFiles = new Set([".gitignore"]);
    for (const record of records) {
      let directory = path.dirname(path.relative(source, record.source));
      while (directory !== ".") {
        ignoreFiles.add(path.join(directory, ".gitignore"));
        directory = path.dirname(directory);
      }
    }
    const metadata = mirrorFiles(source, input, [...ignoreFiles]);
    config.ignorePatterns = [...(config.ignorePatterns ?? []), ".oxfmt-safe-config.json"];
    if (!selected.includes(".oxfmtrc.json")) {
      config.ignorePatterns.push(".oxfmtrc.json");
    }
    writeFileSync(path.join(input, ".oxfmt-safe-config.json"), JSON.stringify(config), { flag: "wx", mode: 0o600 });
    const executable = path.join(tools, "node_modules/.bin/oxfmt");
    const env = {
      PATH: [path.dirname(process.execPath), path.join(tools, "node_modules/.bin"), "/usr/bin", "/bin"].join(
        path.delimiter,
      ),
      HOME: scratch,
      TMPDIR: scratch,
    };
    const ignoreArgs = metadata.flatMap((record) => ["--ignore-path", path.relative(input, record.target)]);
    const targets = whole ? ["."] : selected;
    const result = spawnSync(
      executable,
      [
        "--config",
        ".oxfmt-safe-config.json",
        "--disable-nested-config",
        ...ignoreArgs,
        check ? "--check" : "--write",
        "--no-error-on-unmatched-pattern",
        "--",
        ...targets,
      ],
      { cwd: input, env, encoding: "utf8" },
    );
    if (result.error) {
      throw result.error;
    }
    if (result.status !== 0) {
      throw new Error(`Oxfmt failed: ${result.stderr || result.stdout}`);
    }
    if (!check) {
      verifyStylesheets(stylesheets, source, tailwind);
      applyFormatted([...records, ...metadata, ...(selected.includes(".oxfmtrc.json") ? [] : configRecords)]);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
