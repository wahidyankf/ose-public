// Generate this machine's agent adapters when a Pi session starts. The script reports its own failure as one warning
// and exits 0, and a session start never fails because of it.
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

/** Milliseconds the generator may run before a session start stops waiting for it. */
const GENERATOR_TIMEOUT_MS = 120_000;
const script = fileURLToPath(new URL("../../scripts/generate-local-adapters.sh", import.meta.url));
const execFileAsync = promisify(execFile);

/**
 * Reads the standard error that a failed run carries, when the failure has one.
 * @param {unknown} error
 * @returns {string}
 */
function failedStderr(error) {
  if (error instanceof Error && "stderr" in error && typeof error.stderr === "string") {
    return error.stderr;
  }
  return "";
}

/**
 * @param {{ on: (name: string, handler: (event: unknown, ctx: { hasUI: boolean, ui: { notify: (message: string, level: string) => void } }) => Promise<void>) => void }} pi
 */
export default function generateAdapters(pi) {
  pi.on("session_start", async (_event, ctx) => {
    /** @type {string} */
    let warning;
    try {
      const { stderr } = await execFileAsync("bash", [script], { timeout: GENERATOR_TIMEOUT_MS });
      warning = stderr.trim();
    } catch (error) {
      warning = failedStderr(error).trim();
    }
    if (warning && ctx.hasUI) {
      ctx.ui.notify(warning, "warning");
    }
  });
}
