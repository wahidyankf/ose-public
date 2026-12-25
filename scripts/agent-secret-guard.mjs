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
export function decideMain(payload, policy, root, effectKind = "dereference") {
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
      // oxlint-disable-next-line unicorn/prefer-type-error -- a plain Error, as the guard always throws
      throw new Error("Invalid working directory");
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
/** Options that make git read a file, or a stream of names, so no git metadata command may name one. */
const NEXT_FILE_READING_OPTIONS = ["exclude-from", "exclude-per-directory", "pathspec-from-file", "stdin"];
/** Characters that end a shell command segment when they are neither quoted nor escaped. */
const NEXT_SEGMENT_END = /[\n;&|<>()]/u;
/** Characters a shell expands when they are not quoted. */
const NEXT_METADATA_EXPANSION_CHARACTERS = new Set(["$", "`", "*", "?", "[", "]", "{", "}", "!", "^"]);
/** Characters that end one shell word, so a tilde after them starts a home directory expansion. */
const NEXT_SHELL_WORD_END = /[\s;&|()<>]/u;
/** A program word that runs git: the bare name, or a path that ends in /git. */
const NEXT_GIT_PROGRAM_WORD = /^(?:.*\/)?git$/u;
/** The git subcommands that the metadata rules cover. */
const NEXT_METADATA_SUBCOMMAND_WORD = /^(?:check-ignore|ls-files|status)$/u;
// Best-effort token scan: it recognises only the wrappers listed here. timeout, builtin, stdbuf, brace groups,
// and if/then are not covered (pre-existing).
/** Words that run the command after them, so a git program word behind one still runs in command position. */
const NEXT_COMMAND_WRAPPERS = new Set([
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
const NEXT_ASSIGNMENT_WORD = /^[A-Za-z_][A-Za-z0-9_]*=/u;
/** Git's global options that take a separate value, so that value is not the subcommand. */
const NEXT_GIT_VALUE_OPTIONS = new Set([
  "-C",
  "-c",
  "--git-dir",
  "--work-tree",
  "--namespace",
  "--config-env",
  "--super-prefix",
]);
/**
 * True when one word of a git metadata command names a file-reading option, under any spelling git accepts: a long
 * option or an unambiguous prefix of one, or a short option cluster with an uppercase X, which may carry its value
 * attached. The exact name exclude takes a pattern and reads no file. Quotes and escapes are removed first.
 * @param {string} token
 * @returns {boolean}
 */
function nextNamesFileReadingOption(token) {
  const word = token.replaceAll(/["'\\]/gu, "");
  if (word === "--") {
    return false;
  }
  if (word.startsWith("--")) {
    const name = word.slice("--".length).split("=")[0] ?? "";
    return name !== "exclude" && NEXT_FILE_READING_OPTIONS.some((option) => option.startsWith(name));
  }
  return word.startsWith("-") && word.slice(1).includes("X");
}
/**
 * True when a shell command has an expansion that is not single-quoted: a parameter, a substitution, a glob, a brace,
 * or a leading tilde. Single quotes are literal, and a double-quoted parameter or substitution still expands.
 * @param {string} command
 * @returns {boolean}
 */
function nextHasExpansion(command) {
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
    } else if (NEXT_METADATA_EXPANSION_CHARACTERS.has(char)) {
      return true;
    } else if (char === "~" && (NEXT_SHELL_WORD_END.test(previous) || previous === "=" || previous === ":")) {
      return true;
    }
    previous = char;
  }
  return false;
}
/** Shell interpreters whose -c argument, or whose eval arguments, are read again as a command line. */
const NEXT_SHELL_INTERPRETERS = new Set(["sh", "bash", "zsh", "dash", "ksh", "eval"]);
/**
 * The words of one segment as the shell reads them: an ANSI-C or locale quote loses its dollar sign, a braced expansion
 * splits a word, and quotes and escapes are removed. A quoted space does not split a word, so a quoted argument stays one
 * word.
 * @param {string} segment
 * @returns {string[]}
 */
function nextSegmentWords(segment) {
  const normal = segment.replaceAll(/\$(?=['"])/gu, "").replaceAll(/\$\{[^}]*\}/gu, " ");
  /** @type {string[]} */
  const words = [];
  let word;
  /** @type {"'" | '"' | undefined} */
  let quote;
  for (let index = 0; index < normal.length; index++) {
    const char = normal[index] ?? "";
    if (quote === undefined && (char === " " || char === "\t")) {
      if (word !== undefined) {
        words.push(word);
        word = undefined;
      }
    } else if (quote === "'") {
      if (char === "'") {
        quote = undefined;
      } else {
        word += char;
      }
    } else if (char === "\\") {
      index += 1;
      word = (word ?? "") + (normal[index] ?? "");
    } else if (quote === '"') {
      if (char === '"') {
        quote = undefined;
      } else {
        word += char;
      }
    } else if (char === "'" || char === '"') {
      quote = char;
      word ??= "";
    } else {
      word = (word ?? "") + char;
    }
  }
  if (word !== undefined) {
    words.push(word);
  }
  return words;
}
/**
 * The words after the git program of a segment that runs git in command position, or undefined when it runs something
 * else. Leading assignment words are skipped. A listed wrapper leads to git anywhere after it, so the wrapper's own
 * options and their values, such as sudo -u user or xargs -a FILE, need no list of their own.
 * @param {string[]} words
 * @returns {string[] | undefined}
 */
function nextGitArgumentsOf(words) {
  let first = 0;
  while (first < words.length && NEXT_ASSIGNMENT_WORD.test(words[first] ?? "")) {
    first += 1;
  }
  const head = words[first] ?? "";
  if (NEXT_GIT_PROGRAM_WORD.test(head)) {
    return words.slice(first + 1);
  }
  if (!NEXT_COMMAND_WRAPPERS.has(head)) {
    return;
  }
  const gitAt = words.findIndex((word, position) => position > first && NEXT_GIT_PROGRAM_WORD.test(word));
  return gitAt === -1 ? undefined : words.slice(gitAt + 1);
}
/**
 * The git subcommand among git's arguments: the first word that is not a global option, skipping the value of an option
 * that takes one.
 * @param {string[]} args
 * @returns {string | undefined}
 */
function nextGitSubcommandOf(args) {
  for (let index = 0; index < args.length; index++) {
    const word = args[index] ?? "";
    if (NEXT_GIT_VALUE_OPTIONS.has(word)) {
      index++;
    } else if (!word.startsWith("-")) {
      return word;
    }
  }
}
/**
 * A command substitution that is open: its closing text, its nesting depth, and the quote state it returns to.
 * @typedef {{ close: string, depth: number, outer: "'" | '"' | undefined }} NextSubstitution
 */
/** The length of the $( that opens a command substitution. */
const NEXT_SUBSTITUTION_OPENER_LENGTH = "$(".length;
/**
 * Opens a backtick substitution, or closes the innermost one when a backtick closes it, and returns the quote state after.
 * @param {NextSubstitution[]} substitutions
 * @param {"'" | '"' | undefined} quote
 * @returns {"'" | '"' | undefined}
 */
function nextBacktickState(substitutions, quote) {
  const top = substitutions.at(-1);
  if (top?.close === "`") {
    substitutions.pop();
    return top.outer;
  }
  substitutions.push({ close: "`", depth: 1, outer: quote });
}
/**
 * Closes the innermost $( substitution when a parenthesis brings its depth to zero, and returns it.
 * @param {NextSubstitution[]} substitutions
 * @param {string} char
 * @returns {NextSubstitution | undefined}
 */
function nextCloseSubstitution(substitutions, char) {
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
function nextSegmentsOf(line) {
  /** @type {string[]} */
  const segments = [];
  /** @type {"'" | '"' | undefined} */
  let quote;
  /** @type {NextSubstitution[]} */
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
      quote = nextBacktickState(substitutions, quote);
    } else if (char === "$" && line[index + 1] === "(") {
      segments.push(line.slice(start, index + NEXT_SUBSTITUTION_OPENER_LENGTH));
      index += NEXT_SUBSTITUTION_OPENER_LENGTH - 1;
      start = index + 1;
      substitutions.push({ close: ")", depth: 1, outer: quote });
      quote = undefined;
    } else if (quote === '"') {
      if (char === '"') {
        quote = undefined;
      }
    } else if (char === "'" || char === '"') {
      quote = char;
    } else if (char === "#" && (index === 0 || NEXT_SHELL_WORD_END.test(line[index - 1] ?? ""))) {
      segments.push(line.slice(start, index));
      const newline = line.indexOf("\n", index);
      if (newline === -1) {
        return segments;
      }
      start = newline;
      index = newline - 1;
    } else if (NEXT_SEGMENT_END.test(char)) {
      segments.push(line.slice(start, index));
      start = index + 1;
      const closed = nextCloseSubstitution(substitutions, char);
      if (closed !== undefined) {
        quote = closed.outer;
      }
    }
  }
  segments.push(line.slice(start));
  return segments;
}
/**
 * The refusal of one segment that runs git in command position with a metadata subcommand: an expansion anywhere in it,
 * or a file-reading option among its words before --. The subcommand is the first word after git's global options, and
 * the separate values of the listed global options are skipped. An expansion in the subcommand position counts too, since
 * it could be a metadata subcommand.
 * @param {string} segment
 * @param {string} [text] - The words to read, which may be the segment with its quotes removed.
 * @returns {"file" | "expansion" | undefined}
 */
function nextGitSegmentRefusal(segment, text = segment) {
  const args = nextGitArgumentsOf(nextSegmentWords(text));
  if (args === undefined) {
    return;
  }
  const end = args.indexOf("--");
  const options = end === -1 ? args : args.slice(0, end);
  const subcommand = nextGitSubcommandOf(options);
  const subcommandIsMetadata =
    subcommand !== undefined &&
    (NEXT_METADATA_SUBCOMMAND_WORD.test(subcommand) || subcommand.includes("$") || subcommand.includes("`"));
  if (!subcommandIsMetadata) {
    return;
  }
  if (nextHasExpansion(segment)) {
    return "expansion";
  }
  return options.some((word) => nextNamesFileReadingOption(word)) ? "file" : undefined;
}
/**
 * The refusal of the arguments that a shell interpreter reads again as a command line. The interpreter may follow a chain
 * of wrappers with their own options and values, so the first interpreter after the head is the one that runs them. Each
 * argument after it is read as a command line, and so is the whole of them joined, which covers eval's argument list.
 * The arguments of one segment belong to that segment alone, so a level costs no more than the text it reads.
 * @param {string} segment
 * @param {(line: string, depth: number) => "file" | "expansion" | "nested" | undefined} refuseLine
 * @param {number} depth
 * @returns {"file" | "expansion" | "nested" | undefined}
 */
function nextNestedRefusal(segment, refuseLine, depth) {
  const words = nextSegmentWords(segment);
  let first = 0;
  while (first < words.length && NEXT_ASSIGNMENT_WORD.test(words[first] ?? "")) {
    first += 1;
  }
  const head = words[first] ?? "";
  if (!NEXT_COMMAND_WRAPPERS.has(head) && !NEXT_SHELL_INTERPRETERS.has(head)) {
    return;
  }
  const shellAt = NEXT_SHELL_INTERPRETERS.has(head)
    ? first
    : words.findIndex((word, position) => position > first && NEXT_SHELL_INTERPRETERS.has(word));
  if (shellAt === -1) {
    return;
  }
  const argumentWords = words.slice(shellAt + 1);
  for (const candidate of [...argumentWords, argumentWords.join(" ")]) {
    const refusal = refuseLine(candidate, depth + 1);
    if (refusal !== undefined) {
      return refusal;
    }
  }
}
/** How many shell interpreters may read one another's arguments before the text is refused rather than read further. */
const NEXT_MAX_NESTED_SHELL_DEPTH = 4;
/**
 * The first refusal among the segments of a shell line, or undefined when every segment is allowed. Past the nesting depth
 * the text is refused, not read further, so the work stays linear in the length of the line.
 * @param {string} line
 * @param {number} [depth]
 * @returns {"file" | "expansion" | "nested" | undefined}
 */
function nextMetadataRefusalOf(line, depth = 0) {
  if (depth > NEXT_MAX_NESTED_SHELL_DEPTH) {
    return "nested";
  }
  return nextSegmentsOf(line)
    .map((segment) => nextGitSegmentRefusal(segment) ?? nextNestedRefusal(segment, nextMetadataRefusalOf, depth))
    .find((refusal) => refusal !== undefined);
}

/** The shell interpreters that run the text they read, from an argument or from standard input. */
const NEXT_SHELL_RUNNERS = new Set(["sh", "bash", "zsh", "dash", "ksh"]);
/**
 * The bodies of the top-level command substitutions in a shell line, $( ... ) and backtick pairs, outside single quotes.
 * Top-level bodies are disjoint, so reading them costs no more than the line; a body's own nested substitutions are read
 * with it, since flattening it makes their commands command-position words.
 * @param {string} line
 * @returns {string[]}
 */
function nextSubstitutionBodies(line) {
  /** @type {string[]} */
  const bodies = [];
  let quote;
  let depth = 0;
  let start = 0;
  let inBacktick = false;
  for (let index = 0; index < line.length; index++) {
    const char = line[index] ?? "";
    if (quote === "'") {
      if (char === "'") {
        quote = undefined;
      }
    } else if (char === "\\") {
      index += 1;
    } else if (char === "'" && depth === 0 && !inBacktick) {
      quote = char;
    } else if (!inBacktick && char === "$" && line[index + 1] === "(") {
      if (depth === 0) {
        start = index + "$(".length;
      }
      depth += 1;
      index += 1;
    } else if (depth > 0 && char === ")") {
      depth -= 1;
      if (depth === 0) {
        bodies.push(line.slice(start, index));
      }
    } else if (char === "`" && depth === 0) {
      if (inBacktick) {
        bodies.push(line.slice(start, index));
      } else {
        start = index + 1;
      }
      inBacktick = !inBacktick;
    }
  }
  return bodies;
}
/**
 * True when a top-level command substitution's body reads a file-reading option under the flattened view, where the words
 * of quoted pathspecs read as command words. Only that result refuses here: an expansion in a body is read by the
 * quote-aware scan of the line, where a quoted pathspec stays quoted.
 * @param {string} line
 * @returns {boolean}
 */
function nextSubstitutionRefusal(line) {
  return nextSubstitutionBodies(line).some((body) => nextMetadataRefusalOf(body.replaceAll(/["']/gu, "")) === "file");
}
/**
 * True when a segment runs a shell interpreter, after any assignment and wrapper words.
 * @param {string} piece
 * @returns {boolean}
 */
function nextPieceRunsShell(piece) {
  const words = nextSegmentWords(piece);
  let sawWrapper = false;
  for (const word of words) {
    if (NEXT_ASSIGNMENT_WORD.test(word)) {
      continue;
    }
    if (NEXT_SHELL_RUNNERS.has(word.slice(word.lastIndexOf("/") + 1))) {
      return true;
    }
    if (NEXT_COMMAND_WRAPPERS.has(word) || (sawWrapper && word.startsWith("-"))) {
      sawWrapper = true;
      continue;
    }
    return false;
  }
  return false;
}
/**
 * True when a line pipes text into a shell, and git with a metadata subcommand and a file-reading option follows in the
 * same line: the shell runs the piped text, so the git command in it runs too.
 * @param {string} line
 * @returns {boolean}
 */
function nextPipedShellRefusal(line) {
  if (
    !line
      .split("|")
      .slice(1)
      .some((piece) => nextPieceRunsShell(piece))
  ) {
    return false;
  }
  const words = line.replaceAll(/["']/gu, "").split(/\s+/u).filter(Boolean);
  const gitAt = words.findIndex((word) => NEXT_GIT_PROGRAM_WORD.test(word));
  if (gitAt === -1) {
    return false;
  }
  const after = words.slice(gitAt + 1);
  return (
    after.some((word) => NEXT_METADATA_SUBCOMMAND_WORD.test(word)) &&
    after.some((word) => nextNamesFileReadingOption(word))
  );
}
/**
 * The refusal that the git metadata recognition adds to origin/main's decision: a file-reading option or an expansion in a
 * git command in command position, a refusal inside a command substitution, or a file-reading option in text piped into a
 * shell. It only ever refuses.
 * @param {unknown} payload
 * @returns {Dict | undefined}
 */
function nextGitRefusal(payload) {
  if (!isRecord(payload) || payload.tool_name !== "Bash" || !isRecord(payload.tool_input)) {
    return;
  }
  const { command } = payload.tool_input;
  if (typeof command !== "string") {
    return;
  }
  const line = metadataLine(command);
  const refusal = nextMetadataRefusalOf(line);
  if (refusal === "file") {
    return deny("Repository secret policy refuses a file-reading option in a git metadata command; tool refused.");
  }
  if (refusal === "expansion") {
    return deny("Repository secret policy refuses expansions in a git metadata command; tool refused.");
  }
  if (refusal === "nested") {
    return deny("Repository secret policy refuses shell interpreters nested too deeply to read; tool refused.");
  }
  if (nextSubstitutionRefusal(line)) {
    return deny(
      "Repository secret policy refuses a file-reading option in a git command inside a substitution; tool refused.",
    );
  }
  if (nextPipedShellRefusal(line)) {
    return deny("Repository secret policy refuses a file-reading option in text piped into a shell; tool refused.");
  }
}
/**
 * The decision of the guard: origin/main's decision, and where that allows, the git metadata refusal. A command is
 * allowed only when both allow it, so the recognition can add refusals but never remove one.
 * @param {unknown} payload
 * @param {unknown} policy
 * @param {string} root
 * @param {string} [effectKind]
 * @returns {Dict | undefined}
 */
export function decide(payload, policy, root, effectKind = "dereference") {
  return decideMain(payload, policy, root, effectKind) ?? nextGitRefusal(payload);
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
