const allowed = new Set(["stylesheet", "attributes", "functions", "preserveDuplicates", "preserveWhitespace"]);

/** @typedef {Record<string, unknown> & {sortTailwindcss?: false | {stylesheet: string}}} SortingOptions */
/** @typedef {SortingOptions & {overrides?: {options: SortingOptions}[], ignorePatterns?: string[] | null}} FormatterConfig */

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
export function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {value is unknown[]}
 */
function isArray(value) {
  return Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {value is string[]}
 */
function isStringArray(value) {
  return isArray(value) && value.every((item) => typeof item === "string");
}

/** @param {unknown} value */
function rejectPrototypeKeys(value) {
  if (!isRecord(value) && !isArray(value)) {
    return;
  }
  for (const [key, nested] of Object.entries(value)) {
    if (["__proto__", "constructor", "prototype"].includes(key)) {
      throw new Error("Unsafe config key");
    }
    rejectPrototypeKeys(nested);
  }
}

/** @param {unknown} value */
function validateSorting(value) {
  if (value === false || value === undefined) {
    return;
  }
  if (!isRecord(value)) {
    throw new Error("Tailwind sorting requires explicit stylesheet options");
  }
  for (const [key, option] of Object.entries(value)) {
    if (!allowed.has(key)) {
      throw new Error(`Unsupported Tailwind sorting option: ${key}`);
    }
    if (["attributes", "functions"].includes(key) && !isStringArray(option)) {
      throw new Error(`Invalid Tailwind sorting option: ${key}`);
    }
    if (["preserveDuplicates", "preserveWhitespace"].includes(key) && typeof option !== "boolean") {
      throw new Error(`Invalid Tailwind sorting option: ${key}`);
    }
  }
  if (
    typeof value.stylesheet !== "string" ||
    !value.stylesheet.endsWith(".css") ||
    value.stylesheet.startsWith("/") ||
    value.stylesheet.includes(String.raw`\\`) ||
    value.stylesheet.split("/").includes("..") ||
    value.stylesheet.includes(":")
  ) {
    throw new Error("Tailwind stylesheet must be a repository-relative CSS path");
  }
}

/**
 * @param {unknown} config
 * @returns {asserts config is FormatterConfig}
 */
export function validateConfig(config) {
  if (!isRecord(config)) {
    throw new Error("Invalid Oxfmt config");
  }
  rejectPrototypeKeys(config);
  if (Object.hasOwn(config, "plugins")) {
    throw new Error("Executable formatter plugins are not supported");
  }
  validateSorting(config.sortTailwindcss);
  if (config.ignorePatterns !== undefined && config.ignorePatterns !== null && !isStringArray(config.ignorePatterns)) {
    throw new Error("Invalid ignore patterns");
  }
  if (config.overrides !== undefined && !isArray(config.overrides)) {
    throw new Error("Invalid overrides");
  }
  for (const entry of config.overrides ?? []) {
    if (!isRecord(entry) || !isRecord(entry.options)) {
      throw new Error("Invalid override options");
    }
    if (Object.hasOwn(entry.options, "plugins")) {
      throw new Error("Executable formatter plugins are not supported");
    }
    validateSorting(entry.options.sortTailwindcss);
  }
}
