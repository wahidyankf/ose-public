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
/**
 * Compiles one protected or allowed glob into a case-insensitive pattern anchored at both ends. A protected glob
 * matches by code point and Unicode case folding, so it fails closed on spellings a filesystem may treat as one name.
 * An allowed glob matches as before, except that its directory prefix may cross a line terminator.
 * @param {string} glob
 * @param {"protected" | "allowed"} kind
 * @returns {RegExp}
 */
function pattern(glob, kind) {
  const directory = glob.endsWith(DIRECTORY_SUFFIX);
  const body = directory ? glob.slice(0, -DIRECTORY_SUFFIX.length) : glob;
  let result = "^";
  for (let i = 0; i < body.length; i++) {
    if (body.slice(i, i + RECURSIVE_SEGMENT.length) === RECURSIVE_SEGMENT) {
      result += kind === "protected" ? "(?:.*/)?" : String.raw`(?:[\s\S]*/)?`;
      i += RECURSIVE_SEGMENT.length - 1;
    } else if (body.slice(i, i + RECURSIVE_WILDCARD.length) === RECURSIVE_WILDCARD) {
      result += ".*";
      i += RECURSIVE_WILDCARD.length - 1;
    } else if (body[i] === "*") {
      result += "[^/]*";
    } else if (body[i] === "?") {
      result += "[^/]";
    } else {
      result += (body[i] ?? "").replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
    }
  }
  const flags = kind === "protected" ? "isu" : "i";
  return new RegExp(`${result}${directory ? "(?:/.*)?" : ""}$`, flags);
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
/** Options that make git read a file, or a stream of names, so no git metadata command may name one. */
const FILE_READING_OPTIONS = ["exclude-from", "exclude-per-directory", "pathspec-from-file", "stdin"];
/** Characters that end a shell command segment when they are neither quoted nor escaped. */
const SEGMENT_END = /[\n;&|<>()]/u;
/** Characters a shell expands when they are not quoted. */
const METADATA_EXPANSION_CHARACTERS = new Set(["$", "`", "*", "?", "[", "]", "{", "}", "!", "^"]);
/** Characters that end one shell word, so a tilde after them starts a home directory expansion. */
const SHELL_WORD_END = /[\s;&|()<>]/u;
/** A program word that runs git: the bare name, or a path that ends in /git. */
const GIT_PROGRAM_WORD = /^(?:.*\/)?git$/u;
/** The git subcommands that the metadata rules cover. */
const METADATA_SUBCOMMAND_WORD = /^(?:check-ignore|ls-files|status)$/u;
// Best-effort token scan: it recognises only the wrappers listed here. timeout, builtin, stdbuf, brace groups,
// and if/then are not covered (pre-existing).
/** Words that run the command after them, so a git program word behind one still runs in command position. */
const COMMAND_WRAPPERS = new Set([
  "command",
  "env",
  "eval",
  "exec",
  "nice",
  "nohup",
  "rtk",
  "sh",
  "bash",
  "zsh",
  "dash",
  "ksh",
  "sudo",
  "time",
  "xargs",
]);
/** A shell assignment word, such as NAME=value, before a command. */
const ASSIGNMENT_WORD = /^[A-Za-z_][A-Za-z0-9_]*=/u;
/** Git's global options that take a separate value, so that value is not the subcommand. */
const GIT_VALUE_OPTIONS = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace"]);
/** A git metadata command with no separator, redirection, substitution, or newline, and whitespace after the subcommand. */
const METADATA_COMMAND =
  /^[ \t]*(?:rtk[ \t]+)?(?:\/(?:usr\/(?:local\/)?)?bin\/|\/opt\/homebrew\/bin\/)?git[ \t]+(?:check-ignore|ls-files|status)(?:[ \t][^\n;&|<>`$()]*)?$/u;
/**
 * The spellings of one candidate that a normalising filesystem may treat as the same name.
 * @param {string} candidate
 * @returns {string[]}
 */
function spellings(candidate) {
  return [...new Set([candidate, candidate.normalize("NFC"), candidate.normalize("NFD")])];
}
/**
 * The root with its symbolic links resolved, or the root itself when it cannot be resolved.
 * @param {string} target
 * @returns {string}
 */
function realpathOrSelf(target) {
  try {
    return realpathSync(target);
  } catch {
    return target;
  }
}
/**
 * True when one word of a git metadata command names a file-reading option, under any spelling git accepts: a long
 * option or an unambiguous prefix of one, or a short option cluster with an uppercase X, which may carry its value
 * attached. The exact name exclude takes a pattern and reads no file. Quotes and escapes are removed first.
 * @param {string} token
 * @returns {boolean}
 */
function namesFileReadingOption(token) {
  const word = token.replaceAll(/["'\\]/gu, "");
  if (word === "--") {
    return false;
  }
  if (word.startsWith("--")) {
    const name = word.slice("--".length).split("=")[0] ?? "";
    return name !== "exclude" && FILE_READING_OPTIONS.some((option) => option.startsWith(name));
  }
  return word.startsWith("-") && word.slice(1).includes("X");
}
/**
 * True when a shell command has an expansion that is not single-quoted: a parameter, a substitution, a glob, a brace,
 * or a leading tilde. Single quotes are literal, and a double-quoted parameter or substitution still expands.
 * @param {string} command
 * @returns {boolean}
 */
function hasExpansion(command) {
  /** @type {"'" | '"' | undefined} */
  let quote;
  let previous = " ";
  for (let index = 0; index < command.length; index++) {
    const char = command[index] ?? "";
    if (quote === "'") {
      if (char === "'") {
        quote = undefined;
      }
    } else if (char === "\\") {
      index++;
    } else if (quote === '"') {
      if (char === '"') {
        quote = undefined;
      } else if (char === "$" || char === "`") {
        return true;
      }
    } else if (char === "'" || char === '"') {
      quote = char;
    } else if (METADATA_EXPANSION_CHARACTERS.has(char)) {
      return true;
    } else if (char === "~" && (SHELL_WORD_END.test(previous) || previous === "=" || previous === ":")) {
      return true;
    }
    previous = char;
  }
  return false;
}
/**
 * The words of one segment as the shell reads them: an ANSI-C or locale quote loses its dollar sign, a braced expansion
 * splits a word, and quotes and escapes are removed.
 * @param {string} segment
 * @returns {string[]}
 */
function segmentWords(segment) {
  return segment
    .replaceAll(/\$(?=['"])/gu, "")
    .replaceAll(/\$\{[^}]*\}/gu, " ")
    .split(/[ \t]+/u)
    .filter((token) => token !== "")
    .map((token) => token.replaceAll(/["'\\]/gu, ""));
}
/**
 * The words after the git program of a segment that runs git in command position, after any wrapper and assignment
 * words, or undefined when the segment runs something else.
 * @param {string[]} words
 * @returns {string[] | undefined}
 */
function gitArgumentsOf(words) {
  let wrapped = false;
  for (let index = 0; index < words.length; index++) {
    const word = words[index] ?? "";
    if (GIT_PROGRAM_WORD.test(word)) {
      return words.slice(index + 1);
    }
    if (ASSIGNMENT_WORD.test(word) || (wrapped && word.startsWith("-"))) {
      continue;
    }
    if (!COMMAND_WRAPPERS.has(word)) {
      return;
    }
    wrapped = true;
  }
}
/**
 * The git subcommand among git's arguments: the first word that is not a global option, skipping the value of an option
 * that takes one.
 * @param {string[]} args
 * @returns {string | undefined}
 */
function gitSubcommandOf(args) {
  for (let index = 0; index < args.length; index++) {
    const word = args[index] ?? "";
    if (GIT_VALUE_OPTIONS.has(word)) {
      index++;
    } else if (!word.startsWith("-")) {
      return word;
    }
  }
}
/**
 * A command substitution that is open: its closing text, its nesting depth, and the quote state it returns to.
 * @typedef {{ close: string, depth: number, outer: "'" | '"' | undefined }} Substitution
 */
/** The length of the $( that opens a command substitution. */
const SUBSTITUTION_OPENER_LENGTH = "$(".length;
/**
 * Opens a backtick substitution, or closes the innermost one when a backtick closes it, and returns the quote state after.
 * @param {Substitution[]} substitutions
 * @param {"'" | '"' | undefined} quote
 * @returns {"'" | '"' | undefined}
 */
function backtickState(substitutions, quote) {
  const top = substitutions.at(-1);
  if (top?.close === "`") {
    substitutions.pop();
    return top.outer;
  }
  substitutions.push({ close: "`", depth: 1, outer: quote });
}
/**
 * Closes the innermost $( substitution when a parenthesis brings its depth to zero, and returns it.
 * @param {Substitution[]} substitutions
 * @param {string} char
 * @returns {Substitution | undefined}
 */
function closeSubstitution(substitutions, char) {
  const top = substitutions.at(-1);
  if (top?.close !== ")") {
    return;
  }
  if (char === "(") {
    top.depth += 1;
  } else if (char === ")") {
    top.depth -= 1;
  }
  if (top.depth > 0) {
    return;
  }
  substitutions.pop();
  return top;
}
/**
 * The segments of a shell line. A separator that is neither quoted nor escaped ends one. A command substitution, inside
 * double quotes or not, runs its contents as commands of their own, so its opener and its close end the segments around
 * it, and its contents are read unquoted until the matching parenthesis or backtick. A # that starts a word is a comment,
 * which runs to the end of its line.
 * @param {string} line
 * @returns {string[]}
 */
function segmentsOf(line) {
  /** @type {string[]} */
  const segments = [];
  /** @type {"'" | '"' | undefined} */
  let quote;
  /** @type {Substitution[]} */
  const substitutions = [];
  let start = 0;
  for (let index = 0; index < line.length; index++) {
    const char = line[index] ?? "";
    if (quote === "'") {
      if (char === "'") {
        quote = undefined;
      }
    } else if (char === "\\") {
      index++;
    } else if (char === "`") {
      segments.push(line.slice(start, index + 1));
      start = index + 1;
      quote = backtickState(substitutions, quote);
    } else if (char === "$" && line[index + 1] === "(") {
      segments.push(line.slice(start, index + SUBSTITUTION_OPENER_LENGTH));
      index += SUBSTITUTION_OPENER_LENGTH - 1;
      start = index + 1;
      substitutions.push({ close: ")", depth: 1, outer: quote });
      quote = undefined;
    } else if (quote === '"') {
      if (char === '"') {
        quote = undefined;
      }
    } else if (char === "'" || char === '"') {
      quote = char;
    } else if (char === "#" && (index === 0 || SHELL_WORD_END.test(line[index - 1] ?? ""))) {
      segments.push(line.slice(start, index));
      const newline = line.indexOf("\n", index);
      if (newline === -1) {
        return segments;
      }
      start = newline;
      index = newline - 1;
    } else if (SEGMENT_END.test(char)) {
      segments.push(line.slice(start, index));
      start = index + 1;
      const closed = closeSubstitution(substitutions, char);
      if (closed !== undefined) {
        quote = closed.outer;
      }
    }
  }
  segments.push(line.slice(start));
  return segments;
}
/**
 * The refusal of one segment that runs a git metadata subcommand in command position: an expansion anywhere in it, or a
 * file-reading option among its words before --. The subcommand may be an expansion, which could be a metadata subcommand.
 * @param {string} segment
 * @returns {"file" | "expansion" | undefined}
 */
function gitSegmentRefusal(segment) {
  const args = gitArgumentsOf(segmentWords(segment));
  if (args === undefined) {
    return;
  }
  const end = args.indexOf("--");
  const options = end === -1 ? args : args.slice(0, end);
  const subcommand = gitSubcommandOf(options);
  if (
    subcommand === undefined ||
    !(METADATA_SUBCOMMAND_WORD.test(subcommand) || subcommand.includes("$") || subcommand.includes("`"))
  ) {
    return;
  }
  if (hasExpansion(segment)) {
    return "expansion";
  }
  return options.some((word) => namesFileReadingOption(word)) ? "file" : undefined;
}
/**
 * The first refusal among the segments of a shell line, or undefined when every segment is allowed.
 * @param {string} line
 * @returns {"file" | "expansion" | undefined}
 */
function metadataRefusalOf(line) {
  return segmentsOf(line)
    .map((segment) => gitSegmentRefusal(segment))
    .find((refusal) => refusal !== undefined);
}
/**
 * True when a list of compiled globs matches any spelling of one candidate path.
 * @param {RegExp[]} patterns
 * @param {string} text
 * @returns {boolean}
 */
function matchesAny(patterns, text) {
  return spellings(text).some((spelled) => patterns.some((glob) => glob.test(spelled)));
}
/**
 * Reads the git metadata rules of one shell command. A refusal in any segment is final. A whole plain metadata command
 * gets the carve-out, which reveals filenames only. Anything else goes to the reference scan.
 * @param {string} command
 * @returns {Dict | "allow" | undefined}
 */
function metadataDecision(command) {
  const line = metadataLine(command);
  const refusal = metadataRefusalOf(line);
  if (refusal === "file") {
    return deny("Repository secret policy refuses a file-reading option in a git metadata command; tool refused.");
  }
  if (refusal === "expansion") {
    return deny("Repository secret policy refuses expansions in a git metadata command; tool refused.");
  }
  return METADATA_COMMAND.test(line) ? "allow" : undefined;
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
  const protectedPatterns = policy.protected_paths.map((glob) => pattern(glob, "protected"));
  const subtreePatterns = policy.protected_paths
    .filter((glob) => glob.endsWith(DIRECTORY_SUFFIX))
    .map((glob) => pattern(glob, "protected"));
  const filePatterns = policy.protected_paths
    .filter((glob) => !glob.endsWith(DIRECTORY_SUFFIX))
    .map((glob) => pattern(glob, "protected"));
  const allowedPatterns = policy.allowed_paths.map((glob) => pattern(glob, "allowed"));
  const realRoot = realpathOrSelf(root);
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
    const candidates = [
      target,
      path.relative(root, absolute),
      path.relative(root, effect),
      path.relative(realRoot, effect),
    ];
    return candidates.some(
      (candidate) =>
        matchesAny(subtreePatterns, candidate) ||
        (matchesAny(filePatterns, candidate) && !allowedPatterns.some((glob) => glob.test(candidate))),
    );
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
    // A git metadata command's own segment is read first: see metadataDecision.
    const metadata = metadataDecision(command);
    if (metadata !== undefined) {
      return metadata === "allow" ? undefined : metadata;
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
