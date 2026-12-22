// This repository endpoint owns secret classification. Global transports never import this module.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** @typedef {Record<string, unknown>} Dict */
/**
 * The repository's secret policy: the globs it protects and the files it exempts.
 * @typedef {object} Policy
 * @property {string[]} protected_paths
 * @property {string[]} allowed_paths
 */

/** A protected directory is written with this suffix, which covers every path beneath it. */
const DIRECTORY_SUFFIX = "/**";
/** A recursive glob segment matches any number of directories, including none. */
const RECURSIVE_SEGMENT = "**/";
/** The two-character recursive wildcard. */
const RECURSIVE_WILDCARD = "**";

/**
 * @param {unknown} value
 * @returns {value is Dict}
 */
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
/**
 * @param {unknown} value
 * @returns {value is unknown[]}
 */
function isList(value) {
  return Array.isArray(value);
}
/**
 * @param {unknown} value
 * @returns {value is Policy}
 */
function isPolicy(value) {
  return (
    isRecord(value) &&
    ["protected_paths", "allowed_paths"].every((key) => {
      const entries = value[key];
      return isList(entries) && entries.every((entry) => typeof entry === "string");
    })
  );
}
/**
 * @param {string} reason
 * @returns {Dict}
 */
function deny(reason) {
  return {
    hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason },
  };
}
const SURROGATE_FIRST = 55_296;
const SURROGATE_LAST = 57_343;
const SURROGATE_OFFSET = 65_536;
const ASCII_LIMIT = 128;

/**
 * Applies legacy RegExp ignore-case folding to UTF-16 code units and keeps surrogate units distinct,
 * preserving the policy's original one-code-unit wildcard and case-insensitive semantics.
 * @param {string} value
 * @returns {string}
 */
function canonicalize(value) {
  return value
    .split("")
    .map((unit) => {
      const code = unit.codePointAt(0) ?? 0;
      if (code >= SURROGATE_FIRST && code <= SURROGATE_LAST) {
        return String.fromCodePoint(SURROGATE_OFFSET + code);
      }
      const upper = unit.toUpperCase();
      if (upper.length !== 1 || (code >= ASCII_LIMIT && (upper.codePointAt(0) ?? 0) < ASCII_LIMIT)) {
        return unit;
      }
      return upper;
    })
    .join("");
}
/**
 * Compiles one protected or allowed glob into a case-insensitive pattern anchored at both ends.
 * @param {string} glob
 * @returns {RegExp}
 */
function pattern(glob) {
  const directory = glob.endsWith(DIRECTORY_SUFFIX);
  const body = directory ? glob.slice(0, -DIRECTORY_SUFFIX.length) : glob;
  let result = "^";
  for (let i = 0; i < body.length; i++) {
    if (body.slice(i, i + RECURSIVE_SEGMENT.length) === RECURSIVE_SEGMENT) {
      result += "(?:.*/)?";
      i += RECURSIVE_SEGMENT.length - 1;
    } else if (body.slice(i, i + RECURSIVE_WILDCARD.length) === RECURSIVE_WILDCARD) {
      result += ".*";
      i += RECURSIVE_WILDCARD.length - 1;
    } else if (body[i] === "*") {
      result += "[^/]*";
    } else if (body[i] === "?") {
      result += "[^/]";
    } else {
      result += canonicalize(body[i] ?? "").replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
    }
  }
  return new RegExp(`${result}${directory ? "(?:/.*)?" : ""}$`, "u");
}
/**
 * The path with every symbolic link of its existing ancestors resolved.
 * @param {string} target
 * @returns {string}
 */
function physical(target) {
  let parent = target;
  while (!existsSync(parent)) {
    const next = path.dirname(parent);
    if (next === parent) {
      return target;
    }
    parent = next;
  }
  return path.resolve(realpathSync(parent), path.relative(parent, target));
}
/**
 * Joins POSIX line continuations for the metadata check. Leave newlines inside single quotes, after an escaped
 * backslash, or in potential comments alone so they cannot hide a command separator.
 * @param {string} command
 * @returns {string}
 */
function metadataLine(command) {
  if (!command.includes("\\\n")) {
    return command;
  }
  /** @type {"'" | '"' | undefined} */
  let quote;
  let line = "";
  for (let index = 0; index < command.length; index++) {
    const char = command[index] ?? "";
    const next = command[index + 1];
    if (quote === undefined && char === "#") {
      return command;
    }
    if (char === "\\" && quote !== "'") {
      if (next === "\n") {
        index++;
        continue;
      }
      if (next !== undefined && (quote === undefined || ['"', "\\", "$", "`"].includes(next))) {
        line += char + next;
        index++;
        continue;
      }
    }
    if (char === quote) {
      quote = undefined;
    } else if (quote === undefined && (char === "'" || char === '"')) {
      quote = char;
    }
    line += char;
  }
  return quote === undefined ? line : command;
}
/**
 * Decides whether one invocation touches a protected path. The result is a refusal, or nothing when it may run.
 * @param {unknown} payload
 * @param {unknown} policy
 * @param {string} root
 * @param {string} [effectKind]
 * @returns {Dict | undefined}
 */
export function decide(payload, policy, root, effectKind = "dereference") {
  if (!["namespace", "dereference"].includes(effectKind)) {
    return deny("Invalid repository effect kind; tool refused.");
  }
  if (!isRecord(payload) || typeof payload.tool_name !== "string" || !isRecord(payload.tool_input)) {
    return deny("Invalid repository policy invocation; tool refused.");
  }
  if (!isPolicy(policy)) {
    return deny("Repository secret policy is invalid; tool refused.");
  }
  const input = payload.tool_input;
  const protectedPatterns = policy.protected_paths.map((glob) => pattern(glob));
  const subtreePatterns = policy.protected_paths
    .filter((glob) => glob.endsWith(DIRECTORY_SUFFIX))
    .map((glob) => pattern(glob));
  const filePatterns = policy.protected_paths
    .filter((glob) => !glob.endsWith(DIRECTORY_SUFFIX))
    .map((glob) => pattern(glob));
  const allowedPatterns = policy.allowed_paths.map((glob) => pattern(glob));
  /**
   * @param {string} target
   * @returns {boolean}
   */
  const blocked = (target) => {
    const workdir = input.workdir ?? root;
    if (typeof workdir !== "string") {
      throw new TypeError("Invalid working directory");
    }
    const absolute = path.resolve(workdir, target);
    // Only the endpoint may supply validated internal namespace effects. Raw native/CLI calls dereference.
    const effect =
      effectKind === "namespace"
        ? path.resolve(physical(path.dirname(absolute)), path.basename(absolute))
        : physical(absolute);
    const candidates = [target, path.relative(root, absolute), path.relative(root, effect)];
    return candidates.some((rawCandidate) => {
      const candidate = canonicalize(rawCandidate);
      return (
        subtreePatterns.some((glob) => glob.test(candidate)) ||
        (filePatterns.some((glob) => glob.test(candidate)) && !allowedPatterns.some((glob) => glob.test(candidate)))
      );
    });
  };
  if (input.include_ignored_files === true && protectedPatterns.length > 0) {
    return deny("Repository secret policy refuses searches that include ignored files.");
  }
  for (const target of [
    payload.requested_path,
    payload.target_path,
    input.file_path,
    input.path,
    input.relative_path,
  ]) {
    if (typeof target === "string" && blocked(target)) {
      return deny("Repository secret policy refuses this protected path.");
    }
  }
  if (payload.tool_name === "Bash") {
    const { command } = input;
    if (typeof command !== "string") {
      return deny("Invalid shell invocation; tool refused.");
    }
    // Metadata reveals filenames only. Chaining, redirection or substitution ends this carve-out.
    if (
      /^[ \t]*(?:rtk[ \t]+)?(?:\/[-\w/.]+\/)?git[ \t]+(?:check-ignore|ls-files|status)\b[^\n;&|<>`$()]*$/u.test(
        metadataLine(command),
      )
    ) {
      return;
    }
    // Check literal references in quoted snippets and assignments, plus conservative shell-escape spellings.
    // Keep the literal view to protect names containing a real backslash; remove line continuations before splitting.
    const literal = command.replaceAll(/["']/gu, "");
    const unescaped = literal.replaceAll("\\\n", "").replaceAll("\\", "");
    const references = new Set([literal, unescaped]);
    if (
      [...references].some((text) =>
        text
          .split(/[\s;|&()=<>`,]+/u)
          .filter(Boolean)
          .some((token) => blocked(token)),
      )
    ) {
      return deny("Repository secret policy refuses shell references to protected paths.");
    }
  }
}
/**
 * Runs the guard as a command: reads one payload and the repository policy, and writes at most one refusal.
 * @returns {void}
 */
function main() {
  /** @type {Dict | undefined} */
  let result;
  try {
    // The root is taken from this file's resolved path, so a symlink to it elsewhere still finds its own checkout.
    const root = realpathSync(path.resolve(path.dirname(realpathSync(process.argv[1] ?? ".")), ".."));
    result = decide(
      JSON.parse(readFileSync(0, "utf8")),
      JSON.parse(readFileSync(path.resolve(root, ".agents/agent-policy.json"), "utf8")),
      root,
    );
  } catch {
    result = deny("Repository secret policy could not be loaded; tool refused.");
  }
  if (result) {
    process.stdout.write(`${JSON.stringify(result)}\n`);
  }
}
/**
 * True when Node was asked to run this file. Node reports the path it was given without resolving symlinks, while
 * import.meta.url is resolved, so the given path is resolved before the comparison.
 * @returns {boolean}
 */
function isEntryPoint() {
  if (!process.argv[1]) {
    return false;
  }
  try {
    return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
  } catch {
    return false;
  }
}
if (isEntryPoint()) {
  main();
}
