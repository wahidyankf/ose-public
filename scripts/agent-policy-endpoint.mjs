// A standalone native endpoint normalizes raw input and enforces only its own physical checkout.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { env as inheritedEnvironment } from "node:process";
import { denial, isSerenaTool, normalizeEndpointInvocation } from "./agent-policy-router.mjs";
import { decide } from "./agent-secret-guard.mjs";

/** The harnesses an adapter may name on the command line. */
const HARNESSES = ["claude", "codex", "opencode", "commandcode", "muse"];
/** The number of arguments a harness option takes: the flag and its value. */
const OPTION_COUNT = 2;
/** Index of the first user argument in process.argv, after the runtime and the script path. */
const ARGV_OFFSET = 2;
/** The envelope version of memory-transport invocations. */
const MEMORY_VERSION = 2;
/** Milliseconds the compute guard may run before its refusal stands. */
const GUARD_TIMEOUT_MS = 10_000;
/** Bytes in one kibibyte. */
const KIBIBYTE = 1024;
/** Largest output the compute guard may write, in bytes. */
const GUARD_MAX_BUFFER = KIBIBYTE * KIBIBYTE;

/**
 * @param {string} text
 * @returns {unknown}
 */
function parseJson(text) {
  /** @type {unknown} */
  const parsed = JSON.parse(text);
  return parsed;
}

const [, script] = process.argv;
if (script === undefined) {
  throw new Error("The endpoint was started without a script path.");
}
const root = realpathSync(path.resolve(path.dirname(script), ".."));
/** @type {unknown} */
let result;
try {
  // Harness authority is an adapter/router CLI argument, never a caller's tool_input or payload field.
  const args = process.argv.slice(ARGV_OFFSET);
  const [flag, name] = args;
  /** @type {string | undefined} */
  let harness;
  if (args.length > 0) {
    if (args.length !== OPTION_COUNT || flag !== "--harness" || name === undefined || !HARNESSES.includes(name)) {
      throw new Error("Invalid harness");
    }
    harness = name;
  }
  const calls = normalizeEndpointInvocation(parseJson(readFileSync(0, "utf8")));
  if (calls.length === 0) {
    throw new Error("Empty invocation batch");
  }
  const [first] = calls;
  // The proxy already owns semantic preflight, including non-namespace tool names.
  if (harness === "opencode" || (first !== undefined && !isSerenaTool(first.native_tool_name))) {
    const policy = parseJson(readFileSync(path.join(root, ".agents/agent-policy.json"), "utf8"));
    /** @type {Set<string>} */
    const seen = new Set();
    for (const call of calls) {
      if (call.repo_root !== root) {
        continue;
      }
      const key = `${call.target_kind ?? "dereference"}:${call.target_path ?? ""}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      // Namespace authority comes only from the strict internal decoder, never original tool_input flags.
      result = decide(call, policy, root, call.version === MEMORY_VERSION ? call.target_kind : "dereference");
      if (result) {
        break;
      }
      if (call.tool_name !== "Bash" || !existsSync(path.join(root, "hippo.lock"))) {
        continue;
      }
      const native = path.join(root, ".claude/hooks/require-hippo-boundary.sh");
      const delegate = existsSync(native) ? native : path.join(root, "scripts/agent-hippo-guard.sh");
      if (!existsSync(delegate)) {
        result = denial("Repository compute guard is unavailable; tool refused.");
        break;
      }
      const child = spawnSync("/bin/bash", [delegate], {
        cwd: root,
        encoding: "utf8",
        env: { ...inheritedEnvironment, CLAUDE_PROJECT_DIR: root },
        input: JSON.stringify(call),
        maxBuffer: GUARD_MAX_BUFFER,
        stdio: ["pipe", "pipe", "ignore"],
        timeout: GUARD_TIMEOUT_MS,
      });
      if (child.error || child.status !== 0) {
        result = denial("Repository compute guard failed; tool refused.");
      } else if (child.stdout.trim()) {
        result = parseJson(child.stdout);
      }
      if (result) {
        break;
      }
    }
  }
} catch {
  result = denial("Repository policy could not normalize or evaluate this invocation; tool refused.");
}
if (result) {
  process.stdout.write(`${JSON.stringify(result)}\n`);
}
