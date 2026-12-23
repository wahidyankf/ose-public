import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { isRecord } from "./oxfmt-safe-config.mjs";

/** @typedef {Record<string, {root: string, path: string}>} CssMappings */
/** @typedef {{name: string, params: string}} CssRule */

/**
 * The formatter snapshot has no package resolution of its own. Bind the required
 * methods from the installed tools and validate unknown results at their runtime boundary.
 * @param {unknown} target
 * @param {string} name
 * @returns {(...args: unknown[]) => unknown}
 */
function callableMethod(target, name) {
  if ((target === null || typeof target !== "object") && typeof target !== "function") {
    throw new TypeError(`Missing formatter method: ${name}`);
  }
  /** @type {unknown} */
  const method = Reflect.get(target, name);
  if (typeof method !== "function") {
    throw new TypeError(`Missing formatter method: ${name}`);
  }
  return (...args) => {
    /** @type {unknown} */
    const result = Reflect.apply(method, target, args);
    return result;
  };
}

/**
 * @param {string} toolRoot
 * @param {"postcss" | "tailwindcss"} packageName
 * @param {string} method
 * @returns {(...args: unknown[]) => unknown}
 */
function toolMethod(toolRoot, packageName, method) {
  const require = createRequire(path.resolve(toolRoot, "package.json"));
  /** @type {unknown} */
  const tool = packageName === "postcss" ? require("postcss") : require("tailwindcss");
  return callableMethod(tool, method);
}

/**
 * @param {unknown} value
 * @returns {value is CssRule}
 */
function isCssRule(value) {
  return isRecord(value) && typeof value.name === "string" && typeof value.params === "string";
}

/**
 * @param {unknown} ast
 * @param {(rule: CssRule) => void} visit
 */
function walkRules(ast, visit) {
  /** @param {unknown} rule */
  const checkedVisit = (rule) => {
    if (!isCssRule(rule)) {
      throw new Error("Unexpected CSS directive");
    }
    visit(rule);
  };
  callableMethod(ast, "walkAtRules")(checkedVisit);
}

/**
 * @param {string} root
 * @param {string} file
 * @returns {string}
 */
export function checkedFile(root, file) {
  const base = realpathSync(root);
  const filename = path.resolve(base, file);
  const rel = path.relative(base, filename);
  if (!rel || rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel) || !filename.endsWith(".css")) {
    throw new Error("CSS path is outside its approved root");
  }
  let current = base;
  for (const part of rel.split(path.sep)) {
    current = path.resolve(current, part);
    if (lstatSync(current).isSymbolicLink()) {
      throw new Error("CSS path contains a symlink");
    }
  }
  if (!lstatSync(filename).isFile() || realpathSync(filename) !== filename) {
    throw new Error("CSS target must be a regular file");
  }
  return filename;
}

/**
 * @param {string} root
 * @param {string} file
 * @returns {string}
 */
export function readCheckedFile(root, file) {
  const filename = checkedFile(root, file);
  const expected = lstatSync(filename);
  // Read-only is the zero-valued access mode. O_NOFOLLOW refuses symlinks at open time.
  const fd = openSync(filename, constants.O_NOFOLLOW);
  try {
    const opened = fstatSync(fd);
    if (
      !opened.isFile() ||
      opened.ino !== expected.ino ||
      opened.dev !== expected.dev ||
      checkedFile(root, file) !== filename
    ) {
      throw new Error("CSS identity changed before reading");
    }
    return readFileSync(fd, "utf8");
  } finally {
    closeSync(fd);
  }
}

/**
 * Validates a Tailwind source directive without accessing files outside its approved root.
 * @param {string} params
 * @param {string} approvedRoot
 * @param {string} filename
 */
function validateSource(params, approvedRoot, filename) {
  if (/^\s*inline\((?:"[^"\\]*"|'[^'\\]*')\)\s*$/u.test(params)) {
    return;
  }
  const specifier = /^\s*(?<quote>["'])(?<specifier>[^"'\\]+)\k<quote>\s*$/u.exec(params)?.groups?.specifier;
  if (!specifier || path.isAbsolute(specifier) || specifier.includes(":")) {
    throw new Error("Unsupported CSS source directive");
  }
  const target = path.resolve(path.dirname(filename), specifier.split(/[*?{[]/u, 1).join(""));
  const rel = path.relative(realpathSync(approvedRoot), target);
  if (rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    throw new Error("CSS source is outside its approved root");
  }
  let current = realpathSync(approvedRoot);
  for (const part of rel.split(path.sep).filter(Boolean)) {
    current = path.resolve(current, part);
    try {
      if (lstatSync(current).isSymbolicLink()) {
        throw new Error("CSS source contains a symlink");
      }
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
        throw error;
      }
      break;
    }
  }
}

/**
 * @param {string} root
 * @param {string} entry
 * @param {CssMappings} [mappings]
 * @param {string} [toolRoot]
 * @returns {Map<string, string>}
 */
export function inspectCssGraph(root, entry, mappings = {}, toolRoot = process.cwd()) {
  const parse = toolMethod(toolRoot, "postcss", "parse");
  /** @type {Set<string>} */
  const active = new Set();
  /** @type {Map<string, string>} */
  const visited = new Map();
  /**
   * @param {string} approvedRoot
   * @param {string} input
   */
  function visit(approvedRoot, input) {
    const filename = checkedFile(approvedRoot, input);
    if (active.has(filename)) {
      throw new Error("CSS import cycle");
    }
    if (visited.has(filename)) {
      return;
    }
    active.add(filename);
    const content = readCheckedFile(approvedRoot, input);
    const ast = parse(content, { from: filename });
    walkRules(ast, (rule) => {
      const name = rule.name.toLowerCase();
      if (name.includes("\\")) {
        throw new Error("Escaped CSS directive names are forbidden");
      }
      if (name === "plugin" || name === "config") {
        throw new Error(`Executable CSS directive: @${name}`);
      }
      if (name === "source") {
        validateSource(rule.params, approvedRoot, filename);
        return;
      }
      if (name !== "import" && name !== "reference") {
        return;
      }
      const specifier = /^\s*(?<quote>["'])(?<specifier>[^"'\\]+)\k<quote>(?:\s|$)/u.exec(`${rule.params} `)?.groups
        ?.specifier;
      if (specifier === undefined) {
        throw new Error("CSS import must use an unescaped quoted path");
      }
      if (specifier.includes(":") || path.isAbsolute(specifier)) {
        throw new Error("Unsupported CSS import");
      }
      const mapping = mappings[specifier];
      if (mapping) {
        visit(mapping.root, mapping.path);
      } else if (specifier.startsWith("./") || specifier.startsWith("../")) {
        visit(approvedRoot, path.relative(realpathSync(approvedRoot), path.resolve(path.dirname(filename), specifier)));
      } else {
        throw new Error(`Unapproved CSS import: ${specifier}`);
      }
    });
    active.delete(filename);
    visited.set(filename, content);
  }
  visit(root, entry);
  return visited;
}

/**
 * @param {string} root
 * @param {string} entry
 * @param {CssMappings} mappings
 * @param {string} output
 * @param {string} [toolRoot]
 * @returns {Promise<{entry: string, graph: Map<string, string>}>}
 */
export async function materializeCssGraph(root, entry, mappings, output, toolRoot = process.cwd()) {
  const parse = toolMethod(toolRoot, "postcss", "parse");
  const graph = inspectCssGraph(root, entry, mappings, toolRoot);
  const targets = new Map([...graph.keys()].map((filename, index) => [filename, path.resolve(output, `${index}.css`)]));
  /** @type {Map<string, string>} */
  const rendered = new Map();
  for (const [filename, content] of graph) {
    const ast = parse(content, { from: filename });
    walkRules(ast, (rule) => {
      if (!["import", "reference"].includes(rule.name.toLowerCase())) {
        return;
      }
      const groups = /^\s*(?<quote>["'])(?<specifier>[^"'\\]+)\k<quote>(?<suffix>.*)$/u.exec(rule.params)?.groups;
      const specifier = groups?.specifier;
      const suffix = groups?.suffix;
      if (specifier === undefined || suffix === undefined) {
        throw new Error("Invalid approved CSS import");
      }
      const mapping = mappings[specifier];
      const target = mapping
        ? checkedFile(mapping.root, mapping.path)
        : path.resolve(path.dirname(filename), specifier);
      const generated = targets.get(target);
      if (!generated) {
        throw new Error("CSS import is absent from the approved graph");
      }
      rule.params = `"${generated}"${suffix}`;
    });
    const generated = targets.get(filename);
    const text = callableMethod(ast, "toString")();
    if (!generated || typeof text !== "string") {
      throw new Error("Unable to materialize approved CSS");
    }
    rendered.set(generated, text);
    writeFileSync(generated, text, { flag: "wx", mode: 0o600 });
  }
  const entryPath = checkedFile(root, entry);
  const generatedEntry = targets.get(entryPath);
  const content = generatedEntry === undefined ? undefined : rendered.get(generatedEntry);
  if (generatedEntry === undefined || content === undefined) {
    throw new Error("CSS entry is absent from the approved graph");
  }
  const loadDesignSystem = toolMethod(toolRoot, "tailwindcss", "__unstable__loadDesignSystem");
  await Promise.resolve(
    loadDesignSystem(content, {
      base: output,
      loadModule() {
        throw new Error("Executable Tailwind modules are forbidden");
      },
      /**
       * @param {unknown} id
       * @returns {{content: string, base: string}}
       */
      loadStylesheet(id) {
        const stylesheet = typeof id === "string" ? rendered.get(id) : undefined;
        if (typeof id !== "string" || stylesheet === undefined) {
          throw new Error("Unexpected Tailwind stylesheet");
        }
        return { content: stylesheet, base: path.dirname(id) };
      },
    }),
  );
  return { entry: generatedEntry, graph };
}
