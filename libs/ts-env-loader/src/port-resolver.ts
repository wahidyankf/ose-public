/**
 * The repo-wide runtime port contract shared by every port-binding app in this repository.
 * It defines the three-tier precedence, valid decimal ports (1-65535; see `parsePort`), blank
 * values falling through, and errors on malformed values.
 *
 * Precedence, highest first:
 *   1. CLI flag  — an explicit `--port` passed at start time.
 *   2. Env var   — the app's own prefixed variable (e.g. `OSE_WWW_PORT`), never a bare `PORT`.
 *                  A prefixed name is what lets one shell hold every app's port at once; see
 *                  https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/security/secrets-and-env-standards/environment-variable-naming-standard.md.
 *   3. Fallback  — the app's compiled-in default, which is also the value documented in
 *                  `docs/reference/web-sites.md`.
 *
 * An empty or whitespace-only value at a tier is treated as absent and falls through to the next
 * tier, matching `./index.ts`'s treatment of an empty `APP_ENV`. A PRESENT but malformed value is a
 * hard error rather than a silent fall-through: a typo'd `--port 80800` must not quietly boot the
 * service on its default port, because the operator asked for something specific and did not get
 * it. That is the same "fail loudly on bad config" posture as the loader's rule 5.
 *
 * THIS MODULE MUST STAY DEPENDENCY-FREE — no `dotenv`, no `node:fs`, nothing outside the language.
 * `scripts/next-with-port.mjs` imports it directly by relative path from inside a built container
 * image, where Next's standalone output has pruned `node_modules` down to what the app traced at
 * build time. `./index.ts` pulls `dotenv`, so importing the port resolver through the package
 * entry point would crash the container at boot. Keeping this file free-standing is what makes the
 * same resolver usable in local development and in the image.
 */

/** A `process.env`-shaped record. Structurally identical to `./index.ts`'s `EnvRecord`, redeclared
 * here so this module imports nothing at all. */
type EnvLike = Readonly<Record<string, string | undefined>>;

const MIN_PORT = 1;
const MAX_PORT = 65_535;

export interface ResolvePortOptions {
  /** Value of an explicit `--port` flag, if one was passed. Highest precedence. */
  flag?: string | number | undefined;
  /** Name of this app's prefixed port variable, e.g. `"OSE_WWW_PORT"`. */
  envVar: string;
  /** The app's compiled-in default, used when neither flag nor env var supplies a value. */
  fallback: number;
  /** Record to read `envVar` from. Defaults to `process.env`. */
  env?: EnvLike;
}

/** Treats empty/whitespace-only as absent, so a blank env var falls through instead of erroring.
 * @param {string | number | null | undefined} value - Input from a flag or environment record.
 * @returns {string | undefined} The trimmed value or undefined when absent.
 */
function presentValue(value: string | number | null | undefined): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  const text = String(value).trim();
  return text.length > 0 ? text : undefined;
}

/** Matches plain decimal digits only — the same grammar F#'s `NumberStyles.None` admits. */
const DECIMAL_ONLY = /^[0-9]+$/u;

/** Parses one tier's value, throwing with the tier's name so the error says which knob was wrong.
 * @param {string} text - Port value to parse.
 * @param {string} source - Name of the value's source.
 * @returns {number} A valid port number.
 */
function parsePort(text: string, source: string): number {
  // The digits-only gate comes first because Number() alone is too permissive for a port: it accepts
  // "0x10" (16), "0b1010" (10), "1e3" (1000) and "+3100", none of which is a port designation anyone
  // means to write. F#'s twin rejects all four via NumberStyles.None, so admitting them here would
  // give the two resolvers different notions of a valid port. Number() is still preferred over
  // parseInt() for the conversion itself: parseInt("3100abc") silently returns 3100.
  const parsed = DECIMAL_ONLY.test(text) ? Number(text) : Number.NaN;

  if (!Number.isInteger(parsed) || parsed < MIN_PORT || parsed > MAX_PORT) {
    throw new Error(
      `env-loader: ${source} supplied an invalid port "${text}". A port must be an integer ` +
        `between ${MIN_PORT} and ${MAX_PORT}.`,
    );
  }

  return parsed;
}

/**
 * Resolves a listener port by the flag > env var > fallback precedence documented above.
 *
 * @param {ResolvePortOptions} options - Flag, environment, and fallback values.
 * @returns {number} The selected valid port number.
 * @throws {Error} if a tier is present but does not hold a valid port number.
 */
export function resolvePort(options: Readonly<ResolvePortOptions>): number {
  const env = options.env ?? process.env;

  const flagValue = presentValue(options.flag);
  if (flagValue !== undefined) {
    return parsePort(flagValue, "--port");
  }

  const envValue = presentValue(env[options.envVar]);
  if (envValue !== undefined) {
    return parsePort(envValue, options.envVar);
  }

  return parsePort(String(options.fallback), `fallback for ${options.envVar}`);
}
