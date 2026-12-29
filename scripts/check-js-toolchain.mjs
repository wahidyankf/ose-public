// Checks the mechanical rules of the JavaScript Toolchain Convention over the tracked tree: the pins, the lockfile, the
// CI install commands, the Node.js and pnpm version sources, the Dockerfile Node image, the disable directives, the
// type-check configuration, and the oxlint categories and exception classes. The convention is
// https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/structure/javascript-toolchain.md.
// The js-toolchain gate runs this at the pull-request surface. It reads tracked files only, so a local file
// that Git does not track can neither pass nor fail it.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { load } from "js-yaml";
import { isEntryPoint } from "./entry-point.mjs";

const PNPM_PIN = /^pnpm@\d+\.\d+\.\d+$/u;
const EXACT_VERSION = /^\d+\.\d+\.\d+$/u;
const NODE_PIN = /^node\s*=\s*"(?<version>\d+\.\d+\.\d+)"\s*$/mu;
const MISE_PNPM_PIN = /^pnpm\s*=\s*"(?<version>\d+\.\d+\.\d+)"\s*$/mu;
const MIN_RELEASE_AGE = /^minimumReleaseAge:\s*10080\s*$/mu;
const DIRECTIVE = /(?:oxlint|eslint)-disable/u;
const DIRECTIVE_FORM = /(?:oxlint|eslint)-disable-(?:next-)?line\s+[^\s,]+\s+--\s+\S/u;
// A class heading is a comment line that opens with one of the five classes, and nothing else.
const CLASS_HEADING = /^\s*\/\/\s*\((?<letter>[a-e])\)\s/u;
// Any comment line that opens with a parenthesised label, including one that names no class.
const LABEL_HEADING = /^\s*\/\/\s*\([^)]*\)/u;
const COMMENT = /^\s*\/\//u;
// Structure that a group may cross: an opening brace, a "files" line, or the start of a "rules" block.
const STRUCTURE = /^\s*(?:\{\s*|"files"\s*:.*|"rules"\s*:\s*\{\s*)$/u;
// An off rule: the value is "off" or "allow", 0, or an array that starts with one of them.
const OFF_RULE = /"(?<rule>[^"]+)"\s*:\s*(?:"(?:off|allow)"|0(?![\d.])|\[\s*(?:"(?:off|allow)"|0)\s*(?:,[^\]]*)?\])/gu;
const CATEGORIES = ["correctness", "suspicious", "pedantic", "perf", "style", "restriction", "nursery"];
const SOURCE = /\.(?:[cm]?[jt]sx?)$/u;
const SUPPRESSION_FILE = /(?:oxlint|eslint)[-.](?:suppressions?|baseline)/u;
const FORMATTER_FILE =
  /^(?:\.prettierrc[^/]*|\.prettierignore|\.eslintrc[^/]*|\.eslintignore|eslint\.config\.[cm]?[jt]s|biome\.jsonc?)$/u;
const FORMATTER_PACKAGE = /^(?:prettier|eslint|@biomejs\/biome)$/u;
const FROM_IMAGE = /^\s*FROM\s+(?:--platform=\S+\s+)?(?<image>\S+)(?:\s+AS\s+(?<stage>\S+))?/iu;
// Docker permits the default HTTPS port to be named explicitly on an official registry host.
const OFFICIAL_NODE_IMAGE =
  /^(?:(?:docker\.io|index\.docker\.io|registry-1\.docker\.io)(?::0*443)?\/)?(?:library\/)?node(?=[:@]|$)/iu;
// The image's Alpine and Debian variants retain the exact Node.js version, including the slim aliases.
const NODE_IMAGE_TAG =
  /^:(?<version>\d+\.\d+\.\d+)(?:-(?:alpine(?:\d+\.\d+)?|(?:bookworm|bullseye|trixie)(?:-slim)?|slim))?$/u;
const IMAGE_DIGEST = /^sha256:[a-f\d]{64}$/u;
const DOCKERFILE = /(?:^|\/)Dockerfile(?:\.[^/]*)?$/u;
const WORKFLOW = /^\.github\/(?:workflows\/.+\.ya?ml|actions\/.+\/action\.ya?ml)$/u;
// The Node.js and pnpm literals that a script or a Dockerfile repeats outside .mise.toml and packageManager.
const NODE_LITERAL = /node --version\)" = v(?<version>\d+\.\d+\.\d+)/gu;
const PNPM_LITERAL = /(?:pnpm --version\)" = |pnpm_version=)"?(?<version>\d+\.\d+\.\d+)/gu;
const MAX_COLUMNS = 120;
// The line above a reason comment: a second comment line there means the reason runs past one line.
const REASON_GAP = 2;

/** @type {string[]} */
const failures = [];

/**
 * @param {string} rule
 * @param {string} message
 */
function fail(rule, message) {
  failures.push(`rule ${rule}: ${message}`);
}

/** Largest `git ls-files` output the check reads, in bytes: the tracked tree of this repository is over 1 MiB. */
const GIT_OUTPUT_LIMIT = 67_108_864;

/**
 * @param {string} root
 * @returns {string[]}
 */
function tracked(root) {
  const out = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: GIT_OUTPUT_LIMIT });
  return out.split("\0").filter((name) => name !== "");
}

/**
 * @param {string} root
 * @param {string} name
 * @returns {string}
 */
function read(root, name) {
  return readFileSync(path.join(root, name), "utf8");
}

/**
 * @param {unknown} value
 * @returns {value is Readonly<Record<string, unknown>>}
 */
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {Readonly<Record<string, unknown>>}
 */
function recordOf(value) {
  return isRecord(value) ? value : {};
}

/**
 * @param {string} text
 * @returns {Readonly<Record<string, unknown>>}
 */
function parseRecord(text) {
  /** @type {unknown} */
  const value = JSON.parse(text);
  return recordOf(value);
}

/**
 * The literal arguments of a repo-config gate, so a check can read the command the gate actually runs.
 * @param {string} root
 * @param {string} id
 * @returns {unknown[]}
 */
function gateArguments(root, id) {
  const document = recordOf(load(read(root, "repo-config.yml")));
  const { entries } = recordOf(document.gates);
  const entry = Array.isArray(entries)
    ? entries.map((item) => recordOf(item)).find((item) => item.id === id)
    : undefined;
  const { args } = recordOf(entry?.command);
  return Array.isArray(args) ? args.map((argument) => recordOf(argument).literal) : [];
}

/**
 * @param {string} root
 * @param {readonly string[]} files
 * @param {Readonly<Record<string, unknown>>} pkg
 */
function checkPackage(root, files, pkg) {
  if (typeof pkg.packageManager !== "string" || !PNPM_PIN.test(pkg.packageManager)) {
    fail("1", "package.json packageManager must name one exact pnpm version");
  }
  if (!files.includes("pnpm-lock.yaml")) {
    fail("2", "pnpm-lock.yaml is not tracked");
  }
  for (const other of ["package-lock.json", "yarn.lock", "npm-shrinkwrap.json"]) {
    if (files.includes(other)) {
      fail("2", `${other} is tracked`);
    }
  }
  const workspace = files.includes("pnpm-workspace.yaml") ? read(root, "pnpm-workspace.yaml") : "";
  if (!MIN_RELEASE_AGE.test(workspace)) {
    fail("3", "pnpm-workspace.yaml must set minimumReleaseAge to 10080");
  }
  if ("volta" in pkg) {
    fail("6", "package.json has a volta field");
  }
  for (const name of [".nvmrc", ".node-version"]) {
    if (files.includes(name)) {
      fail("6", `${name} is tracked`);
    }
  }
  // The strict profile runs through the js-lint gate, so the arguments of that gate are checked.
  const lintArguments = gateArguments(root, "js-lint");
  if (!lintArguments.includes("--type-aware") || !lintArguments.includes("--deny-warnings")) {
    fail("7", "the js-lint gate must pass --type-aware and --deny-warnings");
  }
  const devDependencies = recordOf(pkg.devDependencies);
  for (const name of Object.keys(devDependencies)) {
    if (FORMATTER_PACKAGE.test(name)) {
      fail("9", `devDependencies names ${name}, a formatter or linter the convention retires`);
    }
  }
  const { typescript } = devDependencies;
  if (typeof typescript !== "string" || !EXACT_VERSION.test(typescript)) {
    fail("15", "devDependencies must pin typescript to one exact version for the type-check gate");
  }
}

/**
 * @param {string} root
 * @param {readonly string[]} files
 * @param {Readonly<Record<string, unknown>>} pkg
 * @returns {string | null}
 */
function checkMise(root, files, pkg) {
  if (!files.includes(".mise.toml")) {
    fail("6", ".mise.toml is not tracked");
    return null;
  }
  const text = read(root, ".mise.toml");
  const match = NODE_PIN.exec(text);
  if (!match?.groups?.version) {
    fail("6", ".mise.toml must pin node to one exact version");
    return null;
  }
  const pnpm = MISE_PNPM_PIN.exec(text)?.groups?.version;
  const packageManager = typeof pkg.packageManager === "string" ? pkg.packageManager : "";
  if (pnpm === undefined || `pnpm@${pnpm}` !== packageManager) {
    fail("6", ".mise.toml pins pnpm to a version other than packageManager in package.json");
  }
  for (const [index, line] of text.split("\n").entries()) {
    if (line.length > MAX_COLUMNS) {
      fail("6", `.mise.toml:${index + 1} runs past ${MAX_COLUMNS} columns`);
    }
  }
  return match.groups.version;
}

/**
 * @param {string} root
 * @param {readonly string[]} files
 */
function checkTypeCheck(root, files) {
  if (!files.includes("tsconfig.json")) {
    fail("15", "tsconfig.json is not tracked");
    return;
  }
  // The root tsconfig.json extends tsconfig.scripts.json, which holds the compiler options.
  const rootConfig = parseRecord(read(root, "tsconfig.json"));
  const options = recordOf(
    parseRecord(read(root, typeof rootConfig.extends === "string" ? rootConfig.extends : "tsconfig.json"))
      .compilerOptions,
  );
  for (const key of ["allowJs", "checkJs", "strict", "noUncheckedIndexedAccess"]) {
    if (options[key] !== true) {
      fail("15", `tsconfig.json must set compilerOptions.${key} to true`);
    }
  }
  const repoConfig = read(root, "repo-config.yml");
  if (!repoConfig.includes("id: js-typecheck")) {
    fail("15", "repo-config.yml has no js-typecheck gate entry");
  }
}

/**
 * Resolve only unambiguous long-option prefixes, including non-executing modes.
 * @param {string} option
 * @param {readonly string[]} names
 * @returns {string}
 */
function expandLongOption(option, names) {
  if (!option.startsWith("--") || option === "--") {
    return option;
  }
  const longPrefixWidth = 2;
  const [name = "", ...values] = option.slice(longPrefixWidth).split("=");
  const matches = names.filter((candidate) => candidate.startsWith(name));
  let full = name;
  if (!names.includes(name)) {
    if (matches.length !== 1 || matches[0] === undefined) {
      return option;
    }
    [full] = matches;
  }
  return `--${full}${values.length > 0 ? `=${values.join("=")}` : ""}`;
}

/**
 * Env accepts flag-only options and options with a separate or attached value before its command.
 * Other modes, such as split-string, require parsing option data and are left outside this literal parser.
 * @param {readonly string[]} part
 * @returns {number}
 */
function envPrefixWidth(part) {
  let index = 1;
  const optionWidth = 2;
  while (part[index]?.startsWith("-")) {
    const option = expandLongOption(part[index] ?? "", [
      "ignore-environment",
      "env0-from",
      "default-signal",
      "ignore-signal",
      "block-signal",
      "list-signal-handling",
      "quoting-style",
      "null",
      "unset",
      "chdir",
      "split-string",
      "debug",
      "help",
      "version",
      "argv0",
      "file",
    ]);
    if (option === "--") {
      return index + 1;
    }
    if (/^(?:-[iv]*[uCaf]|--(?:unset|chdir|argv0|file|env0-from|quoting-style))$/u.test(option)) {
      index += optionWidth;
      continue;
    }
    if (
      !/^(?:-|-[iv]+|--ignore-environment|--debug|--list-signal-handling|--(?:default-signal|ignore-signal|block-signal)(?:=.+)?|-[iv]*[uCaf].+|--(?:unset|chdir|argv0|file|env0-from|quoting-style)=.+)$/u.test(
        option,
      )
    ) {
      return 0;
    }
    index += 1;
  }
  return index;
}

/**
 * @param {string} command
 * @param {string} token
 * @returns {boolean}
 */
function isSudoAssignment(command, token) {
  return command === "sudo" && /^[A-Za-z_][A-Za-z0-9_]*=.*/u.test(token);
}

/**
 * @param {string} first
 * @param {readonly string[]} part
 * @returns {number}
 */
function wrapperPrefixWidth(first, part) {
  let index = 1;
  const optionWidth = 2;
  while (part[index]?.startsWith("-") || isSudoAssignment(first, part[index] ?? "")) {
    if (isSudoAssignment(first, part[index] ?? "")) {
      index += 1;
      continue;
    }
    const option =
      first === "sudo"
        ? expandLongOption(part[index] ?? "", [
            "askpass",
            "auth-type",
            "bell",
            "background",
            "close-from",
            "login-class",
            "chdir",
            "preserve-env",
            "edit",
            "group",
            "set-home",
            "help",
            "host",
            "login",
            "remove-timestamp",
            "reset-timestamp",
            "list",
            "no-update",
            "non-interactive",
            "preserve-groups",
            "prompt",
            "chroot",
            "role",
            "stdin",
            "shell",
            "type",
            "other-user",
            "command-timeout",
            "user",
            "version",
            "validate",
          ])
        : (part[index] ?? "");
    if (option === "--") {
      return index + 1;
    }
    if (first === "time" || first === "command") {
      if (first === "time" ? option !== "-p" : !/^-p+$/u.test(option)) {
        return 0;
      }
    } else if (
      /^(?:-[ABbEHnNPSkis]*[ugCDRTprtach]|--(?:user|group|close-from|chdir|chroot|command-timeout|prompt|role|type|auth-type|login-class|host))$/u.test(
        option,
      )
    ) {
      index += optionWidth;
      continue;
    } else if (
      !/^(?:-[ABbEHnNPSkis]+|--(?:askpass|bell|background|preserve-env(?:=.+)?|set-home|non-interactive|preserve-groups|stdin|reset-timestamp|login|shell|no-update)|-[ABbEHnNPSkis]*[ugCDRTprtach].+|--(?:user|group|close-from|chdir|chroot|command-timeout|prompt|role|type|auth-type|login-class|host)=.+)$/u.test(
        option,
      )
    ) {
      return 0;
    }
    index += 1;
  }
  return index;
}

/**
 * @param {string} token
 * @returns {string}
 */
function executableName(token) {
  const slash = token.lastIndexOf("/");
  const name = token.slice(slash + 1);
  return slash !== -1 && /^[A-Za-z0-9_.-]+$/u.test(name) ? name : token;
}

const SHELL_PREFIX = /^(?:if|then|elif|!|[A-Za-z_][A-Za-z0-9_]*=.*)$/u;
const HIPPO_VALUE_OPTION =
  /^--(?:class|cwd|disk-path|reserve-cpu|reserve-memory-mib|resource-tier|source|label|tag|concurrency-env|wait-for-admission|lease-port|lease-owner|lease-min|lease-max|config|profile|color|output)$/u;

/**
 * HIPPO run requires a literal separator before the executable. Its documented value options may use a separate
 * or attached argument; the CLI accepts them on either side of run. Help and unrecognized options stop resolution.
 * @param {readonly string[]} part
 * @returns {number}
 */
function hippoPrefixWidth(part) {
  let index = 1;
  let run = false;
  const optionWidth = 2;
  while (index < part.length) {
    const token = String(part[index]);
    if (token === "run" && !run) {
      run = true;
      index += 1;
      continue;
    }
    if (token === "--") {
      const child = part[index + 1];
      // HIPPO executes its child directly; a shell prefix is not an executable.
      return run && child !== undefined && !SHELL_PREFIX.test(child) ? index + 1 : 0;
    }
    if (/^(?:--help|-h)=(?:0|f|F|false|False|FALSE)$/u.test(token)) {
      index += 1;
      continue;
    }
    const [option = ""] = token.split("=");
    if (!HIPPO_VALUE_OPTION.test(option)) {
      return 0;
    }
    index += token.includes("=") ? 1 : optionWidth;
  }
  return 0;
}

/**
 * GNU timeout executes a command after a duration, except for help and version modes.
 * @param {readonly string[]} part
 * @returns {number}
 */
function timeoutPrefixWidth(part) {
  let index = 1;
  const optionWidth = 2;
  while (index < part.length) {
    const token = String(part[index]);
    if (token === "--") {
      index += 1;
      break;
    }
    if (/^(?:-s|-k|--signal|--kill-after)$/u.test(token)) {
      index += optionWidth;
    } else if (/^(?:-v|--verbose|--foreground|--preserve-status|-s.+|-k.+|--signal=.+|--kill-after=.+)$/u.test(token)) {
      index += 1;
    } else {
      break;
    }
  }
  const duration = part[index] ?? "";
  return /^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)[smhd]?$/u.test(duration) && part[index + 1] !== undefined ? index + 1 : 0;
}

/**
 * The number of leading words consumed by a recognized command wrapper. Stop at options whose command position
 * is unknown, including sudo list/edit/validate modes, rather than search arbitrary arguments for command names.
 * @param {readonly string[]} part
 * @returns {number}
 */
function commandPrefixWidth(part) {
  const raw = part[0] ?? "";
  if (SHELL_PREFIX.test(raw)) {
    return 1;
  }
  const first = executableName(raw);
  if (first === "hippo") {
    return hippoPrefixWidth(part);
  }
  if (first === "env") {
    return envPrefixWidth(part);
  }
  if (first === "timeout") {
    return timeoutPrefixWidth(part);
  }
  if (first !== "sudo" && first !== "time" && first !== "command") {
    return 0;
  }
  return wrapperPrefixWidth(first, part);
}

/**
 * @param {string} token
 * @returns {string | null}
 */
function literalShellPayload(token) {
  if (/^'[^']*'$/u.test(token) || /^"[^"$`\\]*"$/u.test(token)) {
    return token.slice(1, -1);
  }
  return null;
}

/**
 * @param {string} command
 * @returns {string[][]} Shell command segments.
 */
function shellCommands(command) {
  const tokens =
    command.replaceAll(/\\\r?\n/gu, " ").match(/(?:[^\s;&|#"'\\()]|\\.|"[^"]*"|'[^']*')+|&&|\|\||[;|\n()]|#[^\n]*/gu) ??
    [];
  /** @type {string[][]} */
  const rawParts = [[]];
  for (const token of tokens) {
    if (token.startsWith("#")) {
      continue;
    }
    if (/^(?:&&|\|\||[;|\n()])$/u.test(token)) {
      rawParts.push([]);
    } else if ((token === "{" || token === "}") && rawParts.at(-1)?.length === 0) {
      continue;
    } else {
      rawParts.at(-1)?.push(token);
    }
  }
  /** @type {string[][]} */
  const parts = [];
  for (const rawPart of rawParts) {
    const part = rawPart.map((token) => token.replaceAll(/["']/gu, ""));
    let width = commandPrefixWidth(part);
    while (width > 0) {
      part.splice(0, width);
      rawPart.splice(0, width);
      width = commandPrefixWidth(part);
    }
    if (part[0] !== undefined) {
      part[0] = executableName(part[0]);
    }
    parts.push(part);
    if ((part[0] === "sh" || part[0] === "bash") && part[1] === "-c" && rawPart[2] !== undefined) {
      const payload = literalShellPayload(rawPart[2]);
      if (payload !== null) {
        parts.push(...shellCommands(payload));
      }
    }
  }
  return parts;
}

// Pinned pnpm v12.29.0 CLI arities: revalidate with flag_relocation, config_overrides/tokens,
// parse_boundary, and the install-family/global CLI arguments when the pnpm pin changes.
const PNPM_VALUE_OPTIONS = new Set([
  "--dir",
  "--prefix",
  "--filter",
  "--filter-prod",
  "--reporter",
  "--loglevel",
  "--env-file",
  "--store-dir",
  "--store",
  "--state-dir",
  "--npmrc-auth-file",
  "--userconfig",
  "--workspace-packages",
  "--registry",
  "--https-proxy",
  "--http-proxy",
  "--no-proxy",
  "--test-pattern",
  "--changed-files-ignore-pattern",
  "--workspace-concurrency",
  "--resume-from",
  "--lockfile-dir",
  "--cpu",
  "--os",
  "--libc",
  "--merge-git-branch-lockfiles-branch-pattern",
  "--network-concurrency",
  "--fetch-timeout",
  "--fetch-warn-timeout-ms",
  "--fetch-min-speed-ki-bps",
  "--user-agent",
  "--pnpr-server",
  "--node-linker",
  "--allow-build",
]);
const PNPM_BOOLEAN_OPTIONS = new Set([
  "--prod",
  "--dev",
  "--optional",
  "--ignore-scripts",
  "--ignore-pnpmfile",
  "--offline",
  "--prefer-offline",
  "--frozen-lockfile",
  "--lockfile-only",
  "--fix-lockfile",
  "--prefer-frozen-lockfile",
  "--ignore-manifest-check",
  "--auto-dedupe",
  "--merge-git-branch-lockfiles",
  "--trust-lockfile",
  "--update-checksums",
  "--dry-run",
  "--force",
  "--verify-deps-before-run-install",
  "--frozen-store",
  "--yes",
  "--ignore-workspace",
  "--progress",
  "--stream",
  "--aggregate-output",
  "--use-stderr",
  "--recursive",
  "--workspace-root",
  "--fail-if-no-match",
  "--include-workspace-root",
  "--sort",
  "--reverse",
  "--parallel",
  "--report-summary",
  "--bail",
]);
const PNPM_CONFIG_BOOLEAN_SETTINGS = new Set([
  "--allow-unused-patches",
  "--auto-dedupe",
  "--dangerously-allow-all-builds",
  "--engine-strict",
  "--force-legacy-deploy",
  "--frozen-lockfile",
  "--frozen-store",
  "--hoist",
  "--ignore-pnpmfile",
  "--ignore-scripts",
  "--link-workspace-packages",
  "--lockfile",
  "--lockfile-include-tarball-url",
  "--lockfile-only",
  "--merge-git-branch-lockfiles",
  "--node-experimental-package-map",
  "--offline",
  "--optimistic-repeat-install",
  "--prefer-frozen-lockfile",
  "--prefer-offline",
  "--prefer-workspace-packages",
  "--save-workspace-protocol",
  "--shamefully-hoist",
  "--shared-workspace-lockfile",
  "--side-effects-cache",
  "--side-effects-cache-readonly",
  "--strict-peer-dependencies",
  "--strict-ssl",
  "--trust-lockfile",
  "--unsafe-perm",
  "--verify-store-integrity",
  "--virtual-store-only",
]);
const PNPM_CONFIG_TEXT_SETTINGS = new Set([
  "--cache-dir",
  "--global-dir",
  "--hoist-pattern",
  "--lockfile-dir",
  "--local-address",
  "--merge-git-branch-lockfiles-branch-pattern",
  "--minimum-release-age-exclude",
  "--modules-dir",
  "--public-hoist-pattern",
  "--trust-policy-exclude",
  "--virtual-store-dir",
]);
const PNPM_CONFIG_ENUM_SETTINGS = new Map([
  ["--node-linker", new Set(["isolated", "hoisted", "pnp", "loaded"])],
  ["--package-import-method", new Set(["auto", "hardlink", "copy", "clone", "clone-or-copy"])],
  ["--pm-on-fail", new Set(["download", "error", "warn", "ignore"])],
  ["--runtime-on-fail", new Set(["download", "error", "warn", "ignore"])],
  ["--trust-policy", new Set(["off", "no-downgrade"])],
]);
const PNPM_CONFIG_UNSIGNED_SETTINGS = new Set(["--minimum-release-age", "--trust-policy-ignore-after"]);
const PNPM_MULTIPLE_VALUES = new Set(["--cpu", "--os", "--libc"]);
const PNPM_SPLIT_VALUE_WIDTH = 2;
const PNPM_I32_MIN = -2_147_483_648n;
const PNPM_I32_MAX = 2_147_483_647n;
const PNPM_U64_MAX = 18_446_744_073_709_551_615n;

/** @param {string} value
 * @returns {boolean | undefined}
 */
function pnpmBoolean(value) {
  if (["1", "true"].includes(value.toLowerCase())) {
    return true;
  }
  if (["0", "false"].includes(value.toLowerCase())) {
    return false;
  }
}

/** @param {string} name
 * @returns {boolean}
 */
function pnpmDeclaredBoolean(name) {
  const positive = name.startsWith("--no-") ? `--${name.slice("--no-".length)}` : name;
  return PNPM_BOOLEAN_OPTIONS.has(positive) || ["--production", "--no-color", "--no-runtime"].includes(name);
}

/** @param {string} name
 * @param {string} value
 * @returns {boolean | undefined}
 */
function pnpmSettingValue(name, value) {
  if (PNPM_CONFIG_BOOLEAN_SETTINGS.has(name)) {
    return (
      pnpmBoolean(value) !== undefined ||
      (name === "--link-workspace-packages" && value === "deep") ||
      (name === "--save-workspace-protocol" && value === "rolling")
    );
  }
  if (PNPM_CONFIG_TEXT_SETTINGS.has(name)) {
    return true;
  }
  if (name === "--child-concurrency") {
    return /^[+-]?\d+$/u.test(value) && BigInt(value) >= PNPM_I32_MIN && BigInt(value) <= PNPM_I32_MAX;
  }
  if (PNPM_CONFIG_UNSIGNED_SETTINGS.has(name)) {
    return /^\+?\d+$/u.test(value) && BigInt(value) <= PNPM_U64_MAX;
  }
  return PNPM_CONFIG_ENUM_SETTINGS.get(name)?.has(value);
}

/** @param {string} name
 * @param {string | undefined} next
 * @returns {number | undefined}
 */
function pnpmBareSettingWidth(name, next) {
  if (name.startsWith("--no-")) {
    return PNPM_CONFIG_BOOLEAN_SETTINGS.has(`--${name.slice("--no-".length)}`) ? 1 : undefined;
  }
  if (PNPM_CONFIG_BOOLEAN_SETTINGS.has(name)) {
    return next !== undefined && pnpmBoolean(next) !== undefined ? PNPM_SPLIT_VALUE_WIDTH : 1;
  }
  if (next === undefined || (PNPM_CONFIG_TEXT_SETTINGS.has(name) && next.startsWith("-"))) {
    return;
  }
  return pnpmSettingValue(name, next) === true ? PNPM_SPLIT_VALUE_WIDTH : undefined;
}

/** @param {string} option
 * @param {string | undefined} next
 * @returns {number | undefined}
 */
function pnpmLongOptionWidth(option, next) {
  const [name = "", ...values] = option.split("=");
  const inline = values.length > 0;
  const value = values.join("=");
  if (name.startsWith("--config.")) {
    const key = name
      .slice("--config.".length)
      .replaceAll(/(?<letter>[A-Z])/gu, "-$<letter>")
      .toLowerCase();
    return inline && key !== "" && pnpmSettingValue(`--${key}`, value) !== false ? 1 : undefined;
  }
  if (PNPM_VALUE_OPTIONS.has(name)) {
    return inline ? 1 : PNPM_SPLIT_VALUE_WIDTH;
  }
  if (pnpmDeclaredBoolean(name) || name === "--color") {
    return 1;
  }
  if (inline) {
    if (name === "--save-workspace-protocol" && value === "rolling") {
      return;
    }
    return pnpmSettingValue(name, value) === true ? 1 : undefined;
  }
  return pnpmBareSettingWidth(name, next);
}

/** @typedef {{width: number, known: boolean, informational: boolean}} PnpmOption */
/** @param {string} option
 * @param {boolean} prefix
 * @returns {PnpmOption}
 */
function pnpmShortOption(option, prefix) {
  if (option === "-s") {
    return { informational: false, known: true, width: 1 };
  }
  // A value-taking short ends the option cluster; the attached remainder is its operand, never another flag.
  const cluster = /^-(?<flags>[rwyPDhv]*)(?<valued>[CF])?(?<attached>.*)$/u.exec(option);
  const { flags = "", valued, attached = "" } = { ...cluster?.groups };
  const separated = valued !== undefined && attached === "";
  const known =
    (valued === undefined ? flags !== "" && attached === "" : prefix || separated) && (prefix || !flags.includes("v"));
  return {
    informational: known && (flags.includes("h") || (prefix && flags.includes("v"))),
    known,
    width: separated ? PNPM_SPLIT_VALUE_WIDTH : 1,
  };
}

/** @param {string} option
 * @param {string | undefined} next
 * @param {boolean} prefix
 * @returns {PnpmOption}
 */
function pnpmOption(option, next, prefix) {
  if (!option.startsWith("--")) {
    return pnpmShortOption(option, prefix);
  }
  if (option === "--help" || (prefix && option === "--version")) {
    return { informational: true, known: true, width: 1 };
  }
  if (option === "--silent") {
    return { informational: false, known: true, width: 1 };
  }
  const width = pnpmLongOptionWidth(option, next);
  return { informational: false, known: width !== undefined, width: width ?? 1 };
}

/** @typedef {{frozen: boolean, explicitFrozen: boolean, fix: boolean, informational: boolean}} PnpmInstallState */
/** @param {PnpmInstallState} state
 * @param {string} option
 * @param {boolean} informational
 * @returns {PnpmInstallState}
 */
function pnpmInstallState(state, option, informational) {
  const [name = "", value = "true"] = option.split("=");
  const boolean = pnpmBoolean(value);
  const next = { ...state, informational: state.informational || informational };
  if (boolean === undefined) {
    return next;
  }
  switch (name) {
    case "--frozen-lockfile": {
      return { ...next, explicitFrozen: next.explicitFrozen || boolean, frozen: boolean };
    }
    case "--no-frozen-lockfile": {
      return { ...next, frozen: !boolean };
    }
    case "--fix-lockfile": {
      return { ...next, fix: boolean };
    }
    case "--no-fix-lockfile": {
      return { ...next, fix: !boolean };
    }
    default: {
      return next;
    }
  }
}

/** @param {string[]} part
 * @returns {boolean}
 */
function pnpmUnfrozenInstall(part) {
  let index = 1;
  /** @param {PnpmInstallState} previous
   * @param {"prefix" | "install" | "install-test"} phase
   * @returns {PnpmInstallState}
   */
  const consumeOptions = (previous, phase) => {
    let state = previous;
    while (part[index]?.startsWith("-") && part[index] !== "--") {
      const option = String(part[index]);
      const parsed = pnpmOption(option, part[index + 1], phase === "prefix");
      if (phase === "install-test" && !parsed.known) {
        break;
      }
      state = pnpmInstallState(state, option, parsed.informational);
      index += parsed.width;
      if (phase === "install-test" && PNPM_MULTIPLE_VALUES.has(option)) {
        while (index < part.length && !part[index]?.startsWith("-")) {
          index += 1;
        }
      }
    }
    return state;
  };
  let state = consumeOptions({ explicitFrozen: false, fix: false, frozen: false, informational: false }, "prefix");
  // Each of these prefixes may appear once, with options between them, in any order.
  const prefixes = new Set();
  while (index < part.length) {
    const prefix = String(part[index]);
    const kind = ["recursive", "multi", "m"].includes(prefix) ? "recursive" : prefix;
    if (!["recursive", "pm", "with"].includes(kind) || prefixes.has(kind)) {
      break;
    }
    prefixes.add(kind);
    index += 1;
    state = consumeOptions(state, "prefix");
    if (kind === "with") {
      if (part[index] !== "current") {
        return false;
      }
      index += 1;
      state = consumeOptions(state, "prefix");
    }
  }
  const command = part[index] ?? "";
  const installTest = ["install-test", "it"].includes(command);
  if (!installTest && !["install", "i"].includes(command)) {
    return false;
  }
  index += 1;
  if (installTest) {
    state = consumeOptions(state, "install-test");
  } else {
    while (index < part.length && part[index] !== "--") {
      if (part[index]?.startsWith("-")) {
        state = consumeOptions(state, "install");
      } else {
        index += 1;
      }
    }
  }
  return !state.informational && (!state.explicitFrozen || !state.frozen || state.fix);
}

/** @param {string} command
 * @param {string} where
 */
function checkInstallCommand(command, where) {
  for (const part of shellCommands(command)) {
    if (["pnpm", "pn"].includes(String(part[0])) && pnpmUnfrozenInstall(part)) {
      fail("4", `${where} installs without --frozen-lockfile`);
    }
    if ((part[0] === "npm" && ["ci", "install", "i"].includes(part[1] ?? "")) || part[0] === "yarn") {
      fail("4", `${where} runs npm or yarn`);
    }
  }
}

/** @param {unknown} value
 * @returns {Record<string, unknown>} Mapping or an empty mapping.
 */
function mapping(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {};
}

/** @param {unknown} inputs
 * @param {string} name
 */
function checkNodeInput(inputs, name) {
  if (Object.hasOwn(mapping(inputs), "node-version")) {
    fail("6", `${name} sets a Node.js version outside mise`);
  }
}

// The retirement step of rule 4 runs the repository's script as its only command.
const RETIREMENT_RUN = `node scripts/retire-ci-node-npm.mjs "$(command -v mise)" "$HOME" "\${MISE_DATA_DIR-}" "\${XDG_DATA_HOME-}"`;
// Keys that skip a step or run it elsewhere, so the retirement step carries none of them.
const RETIREMENT_SKIP_KEYS = ["if", "continue-on-error", "working-directory"];
// The frozen install follows the retirement step, which follows the provisioning step.
const INSTALL_OFFSET = 2;
// The mise commands that install or select a tool; a bare install provisions every pinned tool.
const MISE_PROVISIONING = new Set(["install", "i", "use", "u"]);
const PNPM_INSTALL_COMMANDS = new Set(["install", "i", "install-test", "it"]);

// Options that take no value, so the token after one is a tool name. Any other option without `=` may take a value.
const MISE_BOOLEAN_OPTIONS = new Set(["--yes", "-y", "--verbose"]);
// Global options that take their value as the next word, so the subcommand comes after that word.
const MISE_VALUE_OPTIONS = new Set(["-C", "--cd", "-E", "--env", "-j", "--jobs"]);
// A global option in that set spans two words: the option and its value.
const MISE_VALUE_OPTION_WIDTH = 2;
// A literal tool name: lowercase, with an optional version. Variables, expressions, and quoting never match.
const MISE_LITERAL_TOOL = /^[a-z0-9][a-z0-9._:/-]*(?:@[a-z0-9][a-z0-9._+-]*)?$/u;
// The two names mise gives Node.js, with or without a backend prefix such as core:.
const NODE_TOOL_LEAVES = new Set(["node", "nodejs"]);

/**
 * @param {string} tool
 * @returns {boolean} Whether a literal tool name, with any version removed, is a Node.js name.
 */
function isNodeTool(tool) {
  const name = String(tool.split("@")[0]);
  return NODE_TOOL_LEAVES.has(String(name.split(/[:/]/u).at(-1)));
}

/**
 * Fails closed: the tool list installs Node.js unless it is non-empty, every entry is a literal tool name, and no entry
 * names Node.js. An option whose value is not read counts as Node.js, because its value may be a tool name.
 * @param {readonly string[]} tokens - The tokens after the mise subcommand, or the whitespace-split install_args.
 * @returns {boolean} Whether the tool list can provision Node.js.
 */
function toolListNamesNode(tokens) {
  const tools = [];
  for (const token of tokens) {
    if (token.startsWith("-")) {
      if (!token.includes("=") && !MISE_BOOLEAN_OPTIONS.has(token)) {
        return true;
      }
      continue;
    }
    tools.push(token);
  }
  return tools.length === 0 || tools.some((tool) => !MISE_LITERAL_TOOL.test(tool) || isNodeTool(tool));
}

/**
 * The subcommand is the first word after mise that is not a global option. A global option in MISE_VALUE_OPTIONS takes
 * the next word as its value. A word later in the command, such as the one in `mise exec -- pnpm install`, belongs to
 * another command and is not read.
 * @param {readonly string[]} part
 * @returns {boolean} Whether a shell command is a mise install or use that provisions Node.js.
 */
function miseProvisionsNode(part) {
  if (part[0] !== "mise") {
    return false;
  }
  let index = 1;
  while (part[index]?.startsWith("-")) {
    index += MISE_VALUE_OPTIONS.has(part[index] ?? "") ? MISE_VALUE_OPTION_WIDTH : 1;
  }
  return MISE_PROVISIONING.has(part[index] ?? "") && toolListNamesNode(part.slice(index + 1));
}

/**
 * @param {Readonly<Record<string, unknown>>} step
 * @returns {boolean} Whether a parsed step provisions Node.js: setup-node, a mise action whose install arguments name
 * Node.js or name nothing, or a shell command that runs mise to install or use it.
 */
function provisionsNode(step) {
  const uses = typeof step.uses === "string" ? step.uses.toLowerCase() : "";
  if (uses.startsWith("actions/setup-node@")) {
    return true;
  }
  if (uses.startsWith("jdx/mise-action@")) {
    const args = mapping(step.with).install_args;
    const text = typeof args === "string" ? args : "";
    return toolListNamesNode(text.split(/\s+/u).filter((token) => token !== ""));
  }
  return typeof step.run === "string" && shellCommands(step.run).some((part) => miseProvisionsNode(part));
}

/**
 * @param {Readonly<Record<string, unknown>>} step
 * @returns {boolean}
 */
function isRetirementStep(step) {
  return typeof step.run === "string" && step.run.trim() === RETIREMENT_RUN;
}

/**
 * @param {string[]} part
 * @returns {boolean} Whether a shell command is a pnpm install that names the frozen lockfile and is not unfrozen.
 */
function frozenPnpmInstall(part) {
  return (
    ["pnpm", "pn"].includes(String(part[0])) &&
    part.includes("--frozen-lockfile") &&
    part.some((token) => PNPM_INSTALL_COMMANDS.has(token)) &&
    !pnpmUnfrozenInstall(part)
  );
}

/**
 * @param {Readonly<Record<string, unknown>>} step
 * @returns {boolean} Whether a parsed step runs a frozen pnpm install.
 */
function isFrozenInstallStep(step) {
  return typeof step.run === "string" && shellCommands(step.run).some((part) => frozenPnpmInstall(part));
}

/**
 * Each job or composite action that provisions Node.js runs the retirement step directly after the provisioning step,
 * and the frozen pnpm install directly after that, all within the same step list.
 * @param {string} where
 * @param {readonly Readonly<Record<string, unknown>>[]} steps
 */
function checkNodeProvisioning(where, steps) {
  for (const [index, step] of steps.entries()) {
    if (!provisionsNode(step)) {
      continue;
    }
    const retirement = steps[index + 1];
    const install = steps[index + INSTALL_OFFSET];
    if (retirement === undefined || !isRetirementStep(retirement)) {
      fail("4", `${where} provisions Node.js without the npm and npx retirement step directly after it`);
    } else if (RETIREMENT_SKIP_KEYS.some((key) => Object.hasOwn(retirement, key))) {
      fail("4", `${where} gives the retirement step an if:, continue-on-error:, or working-directory: key`);
    }
    if (install === undefined || !isFrozenInstallStep(install)) {
      fail("4", `${where} does not run pnpm install --frozen-lockfile directly after the retirement step`);
    }
  }
}

/**
 * @param {string} root
 * @param {readonly string[]} files
 */
function checkWorkflows(root, files) {
  for (const name of files.filter((file) => WORKFLOW.test(file))) {
    /** @type {unknown} */
    let document;
    try {
      document = load(read(root, name));
    } catch {
      fail("4", `${name} has invalid YAML`);
      continue;
    }
    const workflow = mapping(document);
    const jobs = mapping(workflow.jobs);
    const entries = name.startsWith(".github/actions/")
      ? [{ job: mapping(workflow.runs), where: name }]
      : Object.entries(jobs).map(([jobName, job]) => ({ job: mapping(job), where: `${name} job ${jobName}` }));
    for (const { job, where } of entries) {
      checkNodeInput(job.with, name);
      if (!Array.isArray(job.steps)) {
        continue;
      }
      /** @type {Readonly<Record<string, unknown>>[]} */
      const steps = job.steps.map((item) => mapping(item));
      checkNodeProvisioning(where, steps);
      for (const step of steps) {
        if (typeof step.run === "string") {
          checkInstallCommand(step.run, name);
        }
        checkNodeInput(step.with, name);
      }
    }
  }
}

/**
 * @param {string} image
 * @param {string | null} nodeVersion
 * @param {string} where
 */
function checkNodeImage(image, nodeVersion, where) {
  const official = OFFICIAL_NODE_IMAGE.exec(image);
  if (official === null) {
    return;
  }
  const [tag, digest, ...extra] = image.slice(official[0].length).split("@");
  const version = NODE_IMAGE_TAG.exec(String(tag))?.groups?.version;
  if (nodeVersion === null || version !== nodeVersion) {
    fail("14", `${where} names ${image}, not the .mise.toml node version`);
  }
  if (digest !== undefined && (!IMAGE_DIGEST.test(digest) || extra.length > 0)) {
    fail("14", `${where} has an invalid Node image SHA-256 digest`);
  }
}

/**
 * @param {string} root
 * @param {readonly string[]} files
 * @param {string | null} nodeVersion
 */
function checkDockerfiles(root, files, nodeVersion) {
  for (const name of files.filter(
    (file) => DOCKERFILE.test(file) && !/^apps\/ayokoding-www\/content\/[^/]+\/learn\/courses\//u.test(file),
  )) {
    /** @type {Set<string>} */
    const stages = new Set();
    const lines = read(root, name)
      .replaceAll(/\\\r?\n/gu, " ")
      .split("\n");
    for (const [index, line] of lines.entries()) {
      const run = /^\s*RUN\s+(?<command>.*)$/iu.exec(line);
      for (const part of shellCommands(run?.groups?.command ?? "")) {
        const command = part.join(" ");
        if (/^apt(?:-get)?\s+(?:-[^\s]+\s+)*install\b.*?\snodejs(?=\s|[=:]|$)/iu.test(command)) {
          fail("14", `${name}:${index + 1} installs Node.js through apt`);
        }
        if (
          /^(?:curl|wget)\b.*https?:\/\/nodejs\.org\/dist\/[^\s]+\/node-v[^\s]+\.(?:tar\.(?:xz|gz)|zip|msi|exe)/iu.test(
            command,
          ) ||
          /^(?:(?:mise|volta)\s+install\s+node(?:@|\s|$)|nvm\s+install\s+(?:node|v?\d))/iu.test(command)
        ) {
          fail("14", `${name}:${index + 1} installs Node.js outside the official image`);
        }
      }
      const from = FROM_IMAGE.exec(line)?.groups;
      const image = from?.image;
      if (image !== undefined && !stages.has(image.toLowerCase())) {
        checkNodeImage(image, nodeVersion, `${name}:${index + 1}`);
      }
      if (from?.stage !== undefined) {
        stages.add(from.stage.toLowerCase());
      }
    }
  }
}

/**
 * @param {string} root
 * @param {readonly string[]} files
 */
function checkSources(root, files) {
  for (const name of files) {
    if (SUPPRESSION_FILE.test(name)) {
      fail("8", `${name} is a bulk suppression or baseline file`);
    }
    if (!SOURCE.test(name)) {
      continue;
    }
    for (const [index, line] of read(root, name).split("\n").entries()) {
      if (DIRECTIVE.test(line) && !DIRECTIVE_FORM.test(line)) {
        fail("8", `${name}:${index + 1} is a disable directive without one rule and a reason`);
      }
    }
  }
}

/**
 * The class letter of the heading that governs the line at index, or null when no heading does. The walk up passes
 * only reason comments, structure lines, and earlier off rules of the same group; a blank line or any other line ends it.
 * @param {readonly string[]} lines
 * @param {number} index
 * @returns {string | null}
 */
function headingAbove(lines, index) {
  for (let above = index - 1; above >= 0; above -= 1) {
    const text = String(lines[above]);
    const heading = CLASS_HEADING.exec(text);
    if (heading?.groups?.letter !== undefined) {
      return heading.groups.letter;
    }
    if (LABEL_HEADING.test(text)) {
      return null;
    }
    if (text.trim() === "") {
      return null;
    }
    if (COMMENT.test(text) || STRUCTURE.test(text) || [...text.matchAll(OFF_RULE)].length > 0) {
      continue;
    }
    return null;
  }
  return null;
}

/**
 * @param {readonly string[]} lines
 * @param {number} index
 * @param {string} where
 */
function checkReason(lines, index, where) {
  const reason = String(lines[index - 1]);
  if (!COMMENT.test(reason) || LABEL_HEADING.test(reason)) {
    fail("13", `${where} has no one-line reason directly above it`);
    return;
  }
  const before = String(lines[index - REASON_GAP]);
  if (COMMENT.test(before) && !LABEL_HEADING.test(before)) {
    fail("13", `${where} has a reason that runs past one line`);
  }
}

/**
 * @param {string} root
 * @param {readonly string[]} files
 */
function checkOxlintConfig(root, files) {
  if (!files.includes(".oxlintrc.json")) {
    fail("7", ".oxlintrc.json is not tracked");
    return;
  }
  const lines = read(root, ".oxlintrc.json").split("\n");
  const categories = /"categories":\s*\{(?<body>[^}]*)\}/u.exec(lines.join("\n"))?.groups?.body ?? "";
  for (const category of CATEGORIES) {
    if (!new RegExp(`"${category}":\\s*"error"`, "u").test(categories)) {
      fail("7", `the oxlint category ${category} is not error`);
    }
  }
  const overridesAt = lines.findIndex((text) => /^\s*"overrides"\s*:/u.test(text));
  for (const [index, line] of lines.entries()) {
    const label = LABEL_HEADING.exec(line);
    if (label !== null && !CLASS_HEADING.test(line)) {
      fail("13", `.oxlintrc.json:${index + 1} opens a heading that is not one of the classes (a) to (e)`);
    }
    if ([...line.matchAll(OFF_RULE)].length === 0) {
      continue;
    }
    const where = `.oxlintrc.json:${index + 1}`;
    const letter = headingAbove(lines, index);
    if (letter === null) {
      fail("13", `${where} turns a rule off with no class heading above it`);
      continue;
    }
    checkReason(lines, index, where);
    if (letter === "c") {
      const scoped =
        overridesAt !== -1 &&
        index > overridesAt &&
        lines.slice(overridesAt, index).some((text) => /"files"\s*:/u.test(text));
      if (!scoped) {
        fail("13", `${where} is a class (c) rule outside a scoped override`);
      }
    }
  }
}

/**
 * Each version literal that a script or a Dockerfile repeats must equal its source, so a bump that misses one fails
 * here rather than in a production build.
 * @param {string} root
 * @param {readonly string[]} files
 * @param {string | null} nodeVersion
 * @param {string} pnpmVersion
 */
function checkVersionLiterals(root, files, nodeVersion, pnpmVersion) {
  const names = files.filter(
    (file) =>
      file === "scripts/vercel-toolchain.sh" ||
      (DOCKERFILE.test(file) && !/^apps\/ayokoding-www\/content\/[^/]+\/learn\/courses\//u.test(file)),
  );
  for (const name of names) {
    const text = read(root, name);
    for (const match of text.matchAll(NODE_LITERAL)) {
      if (match.groups?.version !== nodeVersion) {
        fail("6", `${name} pins Node.js ${match.groups?.version}, not the .mise.toml version`);
      }
    }
    for (const match of text.matchAll(PNPM_LITERAL)) {
      if (match.groups?.version !== pnpmVersion) {
        fail("6", `${name} pins pnpm ${match.groups?.version}, not the packageManager version`);
      }
    }
  }
}

/**
 * Run every rule over the tracked files of a checkout. The failures are returned, so the caller decides how to report them.
 * @param {string} root - the checkout to judge
 * @returns {{ files: number, failures: string[] }}
 */
export function checkToolchain(root) {
  failures.length = 0;
  const files = tracked(root);
  const pkg = parseRecord(read(root, "package.json"));
  checkPackage(root, files, pkg);
  const nodeVersion = checkMise(root, files, pkg);
  checkWorkflows(root, files);
  checkDockerfiles(root, files, nodeVersion);
  const packageManager = typeof pkg.packageManager === "string" ? pkg.packageManager : "";
  checkVersionLiterals(root, files, nodeVersion, packageManager.replace(/^pnpm@/u, ""));
  checkSources(root, files);
  checkOxlintConfig(root, files);
  checkTypeCheck(root, files);
  for (const name of files.filter((file) => FORMATTER_FILE.test(file))) {
    fail("9", `${name} configures a formatter or linter the convention retires`);
  }
  return { files: files.length, failures: [...failures] };
}

if (isEntryPoint(import.meta.filename)) {
  // The checkout is the root unless the caller names another directory, which the test suite does for its fixtures.
  const checkout =
    process.argv[2] === undefined ? path.resolve(import.meta.dirname, "..") : path.resolve(process.argv[2]);
  const { files, failures: found } = checkToolchain(checkout);
  if (found.length > 0) {
    for (const failure of found) {
      process.stderr.write(`${failure}\n`);
    }
    process.exitCode = 1;
  } else {
    process.stdout.write(
      `js-toolchain: rules 1-3, 6-9, 14, and 15 hold, and rule 4 install checks and rule 13 heading, reason, and scope checks hold, over ${files} tracked files\n`,
    );
  }
}
