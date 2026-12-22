// Native adapters transport decisions; destination repositories own their policy.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

/** Milliseconds the router may run before the native call is refused. */
const ROUTER_TIMEOUT_MS = 15_000;
/** Bytes in one kibibyte. */
const KIBIBYTE = 1024;
/** Largest router output the transport accepts, in bytes. */
const ROUTER_OUTPUT_LIMIT = KIBIBYTE * KIBIBYTE;

export interface PolicyPayload {
  readonly cwd: string;
  readonly tool_name: string;
  readonly tool_input: unknown;
}
export interface PolicyDecision {
  readonly hookSpecificOutput: {
    readonly permissionDecision: string;
    readonly permissionDecisionReason: string;
  };
}
export type Evaluator = (payload: PolicyPayload) => Promise<PolicyDecision | undefined>;
export function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
export function isSerenaTool(name: string): boolean {
  // Native server keys preserve double separators; installed Serena names have single-underscore words.
  return /^mcp__serena__[A-Za-z0-9]+(?:_[A-Za-z0-9]+)*$/u.test(name);
}
/**
 * The refusal a native call receives when the transport itself fails.
 * @returns {PolicyDecision}
 */
function refused(): PolicyDecision {
  return {
    hookSpecificOutput: {
      permissionDecision: "deny",
      permissionDecisionReason: "Native policy transport failed; tool refused.",
    },
  };
}
export async function invokePolicy(
  payload: PolicyPayload,
  harness: string,
  scope: string,
): Promise<PolicyDecision | undefined> {
  const outcome = await new Promise<PolicyDecision | null>((resolve) => {
    const router = fileURLToPath(new URL("agent-policy-router.sh", import.meta.url));
    const child = spawn("/bin/bash", [router, "--scope", scope, "--harness", harness, "--session-cwd", payload.cwd], {
      cwd: payload.cwd,
      stdio: ["pipe", "pipe", "ignore"],
    });
    let output = "";
    let failed = false;
    const timer = setTimeout(() => {
      failed = true;
      child.kill("SIGKILL");
      resolve(refused());
    }, ROUTER_TIMEOUT_MS);
    child.stdout.on("data", (chunk: { readonly toString: () => string }) => {
      output += chunk.toString();
      if (output.length > ROUTER_OUTPUT_LIMIT) {
        failed = true;
        child.kill("SIGKILL");
      }
    });
    child.once("error", () => {
      clearTimeout(timer);
      resolve(refused());
    });
    child.stdin.on("error", () => {
      failed = true;
    });
    child.once("close", (code: number | null) => {
      clearTimeout(timer);
      if (failed || code !== 0) {
        resolve(refused());
        return;
      }
      if (!output.trim()) {
        resolve(null);
        return;
      }
      try {
        const result: unknown = JSON.parse(output);
        const details = isRecord(result) ? result.hookSpecificOutput : undefined;
        if (
          !isRecord(details) ||
          typeof details.permissionDecision !== "string" ||
          typeof details.permissionDecisionReason !== "string"
        ) {
          resolve(refused());
          return;
        }
        resolve({
          hookSpecificOutput: {
            permissionDecision: details.permissionDecision,
            permissionDecisionReason: details.permissionDecisionReason,
          },
        });
      } catch {
        resolve(refused());
      }
    });
    child.stdin.end(JSON.stringify(payload));
  });
  return outcome ?? undefined;
}
