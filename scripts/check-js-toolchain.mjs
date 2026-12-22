// Checks the mechanical rules of the JavaScript Toolchain Convention over the tracked tree: the pins, the lockfile, the
// CI install commands, the Node.js and pnpm version sources, the Dockerfile Node image, the disable directives, the
// type-check configuration, and the oxlint categories and exception classes. The convention is
// repo-governance/conventions/structure/javascript-toolchain.md. The js-toolchain gate runs this at the pull-request
// surface. It reads tracked files only, so a local file that Git does not track can neither pass nor fail it.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { load } from "js-yaml";

const root = path.resolve(import.meta.dirname, "..");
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
const GIT_OUTPUT_LIMIT = 67_108_864;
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

/**
 * @returns {string[]}
 */
function tracked() {
  const out = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: GIT_OUTPUT_LIMIT });
  return out.split("\0").filter((name) => name !== "");
}

/**
 * @param {string} name
 * @returns {string}
 */
function read(name) {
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

/** @param {string} id
 * @returns {{executable: unknown, args: unknown[]}}
 */
function gateCommand(id) {
  const document = recordOf(load(read("repo-config.yml")));
  const { entries } = recordOf(document.gates);
  const entry = Array.isArray(entries)
    ? entries.map((item) => recordOf(item)).find((item) => item.id === id)
    : undefined;
  const command = recordOf(entry?.command);
  return {
    executable: command.executable,
    args: Array.isArray(command.args) ? command.args.map((argument) => recordOf(argument).literal) : [],
  };
}

/**
 * @param {readonly string[]} files
 * @param {Readonly<Record<string, unknown>>} pkg
 */
function checkPackage(files, pkg) {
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
  const workspace = files.includes("pnpm-workspace.yaml") ? read("pnpm-workspace.yaml") : "";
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
  const lint = gateCommand("js-lint");
  /** @param {string} name
   * @returns {boolean}
   */
  const enabled = (name) => {
    const prefixLength = "--".length;
    const values = lint.args.filter(
      (argument) =>
        typeof argument === "string" &&
        [name, `${name}=true`, `${name}=false`, `--no-${name.slice(prefixLength)}`].includes(argument),
    );
    return values.at(-1) === name || values.at(-1) === `${name}=true`;
  };
  if (
    lint.executable !== "pnpm" ||
    lint.args[0] !== "exec" ||
    lint.args[1] !== "oxlint" ||
    !enabled("--type-aware") ||
    !enabled("--deny-warnings")
  ) {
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
 * @param {readonly string[]} files
 * @param {Readonly<Record<string, unknown>>} pkg
 * @returns {string | null}
 */
function checkMise(files, pkg) {
  if (!files.includes(".mise.toml")) {
    fail("6", ".mise.toml is not tracked");
    return null;
  }
  const text = read(".mise.toml");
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
 * @param {readonly string[]} files
 */
function checkTypeCheck(files) {
  if (!files.includes("tsconfig.scripts.json")) {
    fail("15", "tsconfig.scripts.json is not tracked");
    return;
  }
  const options = recordOf(parseRecord(read("tsconfig.scripts.json")).compilerOptions);
  for (const key of ["allowJs", "checkJs", "strict", "noUncheckedIndexedAccess"]) {
    if (options[key] !== true) {
      fail("15", `tsconfig.scripts.json must set compilerOptions.${key} to true`);
    }
  }
  const gate = gateCommand("js-typecheck");
  const project = gate.args.lastIndexOf("-p");
  if (
    gate.executable !== "pnpm" ||
    gate.args[0] !== "exec" ||
    gate.args[1] !== "tsc" ||
    project === -1 ||
    gate.args[project + 1] !== "tsconfig.scripts.json"
  ) {
    fail("15", "repo-config.yml has no js-typecheck gate entry");
  }
}

/**
 * @param {string} command
 * @returns {string[][]} Shell command segments.
 */
function shellCommands(command) {
  const tokens =
    command.replaceAll(/\\\r?\n/gu, " ").match(/(?:[^\s;&|#"'\\]|\\.|"[^"]*"|'[^']*')+|&&|\|\||[;|\n]|#[^\n]*/gu) ?? [];
  /** @type {string[][]} */
  const parts = [[]];
  for (const token of tokens) {
    if (token.startsWith("#")) {
      continue;
    }
    if (/^(?:&&|\|\||[;|\n])$/u.test(token)) {
      parts.push([]);
    } else {
      parts.at(-1)?.push(token.replaceAll(/["']/gu, ""));
    }
  }
  for (const part of parts) {
    while (/^(?:env|command|if|then|elif|!|[A-Za-z_][A-Za-z0-9_]*=.*)$/u.test(part[0] ?? "")) {
      part.shift();
    }
  }
  return parts;
}

/** @param {string} command
 * @param {string} where
 */
function checkInstallCommand(command, where) {
  for (const part of shellCommands(command)) {
    let index = 1;
    const selectorWidth = 2;
    while (/^(?:--dir(?:=.+)?|--filter(?:=.+)?|-C.*)$/u.test(part[index] ?? "")) {
      index += ["--dir", "-C", "--filter"].includes(part[index] ?? "") ? selectorWidth : 1;
    }
    const install = part[0] === "pnpm" && ["install", "i"].includes(part[index] ?? "");
    let frozen = false;
    for (const option of part.slice(index + 1)) {
      if (["--frozen-lockfile", "--frozen-lockfile=true"].includes(option)) {
        frozen = true;
      } else if (["--no-frozen-lockfile", "--frozen-lockfile=false"].includes(option)) {
        frozen = false;
      }
    }
    if (install && !frozen) {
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

/**
 * @param {readonly string[]} files
 */
function checkWorkflows(files) {
  for (const name of files.filter((file) => WORKFLOW.test(file))) {
    /** @type {unknown} */
    let document;
    try {
      document = load(read(name));
    } catch {
      fail("4", `${name} has invalid YAML`);
      continue;
    }
    const workflow = mapping(document);
    const jobs = mapping(workflow.jobs);
    const entries = name.startsWith(".github/actions/")
      ? [mapping(workflow.runs)]
      : Object.values(jobs).map((job) => mapping(job));
    for (const entry of entries) {
      checkNodeInput(entry.with, name);
      if (!Array.isArray(entry.steps)) {
        continue;
      }
      for (const item of Object.values(entry.steps)) {
        const step = mapping(item);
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
  const version = NODE_IMAGE_TAG.exec(tag ?? "")?.groups?.version;
  if (nodeVersion === null || version !== nodeVersion) {
    fail("14", `${where} names ${image}, not the .mise.toml node version`);
  }
  if (digest === undefined || !IMAGE_DIGEST.test(digest) || extra.length > 0) {
    fail("14", `${where} must pin the Node image by SHA-256 digest`);
  }
}

/**
 * @param {readonly string[]} files
 * @param {string | null} nodeVersion
 */
function checkDockerfiles(files, nodeVersion) {
  for (const name of files.filter(
    (file) => DOCKERFILE.test(file) && !/^apps\/ayokoding-web\/content\/[^/]+\/learn\/courses\//u.test(file),
  )) {
    /** @type {Set<string>} */
    const stages = new Set();
    const lines = read(name)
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
 * @param {readonly string[]} files
 */
function checkSources(files) {
  for (const name of files) {
    if (SUPPRESSION_FILE.test(name)) {
      fail("8", `${name} is a bulk suppression or baseline file`);
    }
    if (!SOURCE.test(name)) {
      continue;
    }
    for (const [index, line] of read(name).split("\n").entries()) {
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
    const text = lines[above] ?? "";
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
  const reason = lines[index - 1] ?? "";
  if (!COMMENT.test(reason) || LABEL_HEADING.test(reason)) {
    fail("13", `${where} has no one-line reason directly above it`);
    return;
  }
  const before = lines[index - REASON_GAP] ?? "";
  if (COMMENT.test(before) && !LABEL_HEADING.test(before)) {
    fail("13", `${where} has a reason that runs past one line`);
  }
}

/**
 * @param {readonly string[]} files
 */
function checkOxlintConfig(files) {
  if (!files.includes(".oxlintrc.json")) {
    fail("7", ".oxlintrc.json is not tracked");
    return;
  }
  const lines = read(".oxlintrc.json").split("\n");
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
 * @param {readonly string[]} files
 * @param {string | null} nodeVersion
 * @param {string} pnpmVersion
 */
function checkVersionLiterals(files, nodeVersion, pnpmVersion) {
  const names = files.filter(
    (file) =>
      file === "scripts/vercel-toolchain.sh" ||
      (DOCKERFILE.test(file) && !/^apps\/ayokoding-web\/content\/[^/]+\/learn\/courses\//u.test(file)),
  );
  for (const name of names) {
    const text = read(name);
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

const files = tracked();
const pkg = parseRecord(read("package.json"));
checkPackage(files, pkg);
const nodeVersion = checkMise(files, pkg);
checkWorkflows(files);
checkDockerfiles(files, nodeVersion);
const packageManager = typeof pkg.packageManager === "string" ? pkg.packageManager : "";
checkVersionLiterals(files, nodeVersion, packageManager.replace(/^pnpm@/u, ""));
checkSources(files);
checkOxlintConfig(files);
checkTypeCheck(files);
for (const name of files.filter((file) => FORMATTER_FILE.test(file))) {
  fail("9", `${name} configures a formatter or linter the convention retires`);
}

if (failures.length > 0) {
  for (const failure of failures) {
    process.stderr.write(`${failure}\n`);
  }
  process.exitCode = 1;
} else {
  process.stdout.write(
    `js-toolchain: rules 1-4, 6-9, 14, and 15 hold, and rule 13's heading, reason, and scope checks hold, over ${files.length} tracked files\n`,
  );
}
