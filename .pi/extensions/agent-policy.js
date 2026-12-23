// Pi's binding to the repository policy endpoint, which refuses protected paths and compute without a HIPPO boundary.
// Every model tool call is checked; a call the endpoint cannot answer for is refused.
import { spawn } from "node:child_process";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Milliseconds the endpoint may run before a call is refused as unanswered. */
const ENDPOINT_TIMEOUT_MS = 30_000;
/** The prefix of a home-relative path, such as "~/notes.md". */
const HOME_PREFIX = "~/";
const endpoint = fileURLToPath(new URL("../../scripts/agent-policy-hook.sh", import.meta.url));

/**
 * Rewrites a path as Pi's tools do before they open it, so the endpoint judges the same file.
 * @param {string} text
 * @returns {string}
 */
function opened(text) {
  const plain = text.replaceAll(/\p{Zs}/gu, " ").replace(/^@/u, "");
  if (plain === "~" || plain.startsWith(HOME_PREFIX)) {
    return path.join(homedir(), plain.slice(HOME_PREFIX.length));
  }
  return plain.startsWith("file://") ? fileURLToPath(plain) : plain;
}

// The arguments that Pi's own tools declare. A call to one of them that carries any other argument is refused, so the
// policy judges the same call that Pi runs.
/** @type {Map<string, string[]>} */
const declared = new Map([
  ["read", ["path", "offset", "limit"]],
  ["write", ["path", "content"]],
  ["edit", ["path", "edits"]],
  ["bash", ["command", "timeout"]],
  ["powershell", ["command", "timeout"]],
  ["grep", ["pattern", "path", "glob", "ignoreCase", "literal", "context", "limit"]],
  ["find", ["pattern", "path", "limit"]],
  ["ls", ["path", "limit"]],
]);

// Refusal is why the extension itself refuses a call, or "". grep runs only without an including glob; a glob that
// starts with ! only excludes.
/**
 * @param {string} tool
 * @param {Record<string, unknown>} input
 * @returns {string}
 */
function refusal(tool, input) {
  const known = declared.get(tool);
  const extra = known ? Object.keys(input).filter((name) => !known.includes(name)) : [];
  if (extra.length > 0) {
    return (
      `Repository policy refuses arguments that Pi's ${tool} tool does not declare: ${extra.join(", ")}. ` +
      "Remove them."
    );
  }
  const { glob } = input;
  const excludes = glob === undefined || (typeof glob === "string" && (glob === "" || glob.startsWith("!")));
  return tool === "grep" && !excludes
    ? "Repository secret policy runs grep only without an including glob. " +
        "Narrow the search with path instead; a glob that starts with ! may exclude."
    : "";
}

/**
 * Parses the endpoint's answer into the reason it refuses the call, or "" when the call may run.
 * @param {string} output
 * @param {string} refused
 * @returns {string}
 */
function answerReason(output, refused) {
  /** @type {unknown} */
  const parsed = JSON.parse(output);
  if (typeof parsed !== "object" || parsed === null || !("hookSpecificOutput" in parsed)) {
    return refused;
  }
  const decision = parsed.hookSpecificOutput;
  if (typeof decision !== "object" || decision === null) {
    return refused;
  }
  if ("permissionDecision" in decision && decision.permissionDecision === "allow") {
    return "";
  }
  const reason = "permissionDecisionReason" in decision ? decision.permissionDecisionReason : undefined;
  return typeof reason === "string" && reason !== "" ? reason : refused;
}

// Ask resolves with why the endpoint refuses the call, or "" when it may run.
/**
 * @param {string} cwd
 * @param {string} tool
 * @param {Record<string, unknown>} input
 * @returns {Promise<string>}
 */
function ask(cwd, tool, input) {
  const refused = "Repository policy could not answer; tool refused.";
  return new Promise((resolve) => {
    const child = spawn("/bin/bash", [endpoint], {
      stdio: ["pipe", "pipe", "ignore"],
      timeout: ENDPOINT_TIMEOUT_MS,
    });
    let output = "";
    child.stdout.on("data", (chunk) => {
      output += String(chunk);
    });
    child.stdin.on("error", () => resolve(refused));
    child.once("error", () => resolve(refused));
    child.once("close", (code) => {
      if (code !== 0) {
        return resolve(refused);
      }
      if (!output.trim()) {
        return resolve("");
      }
      try {
        resolve(answerReason(output, refused));
      } catch {
        resolve(refused);
      }
    });
    child.stdin.end(JSON.stringify({ cwd, tool_input: input, tool_name: tool }));
  });
}

/**
 * @param {{ on: (name: string, handler: (event: { toolName: string, input: Record<string, unknown> }, ctx: { cwd: string }) => Promise<unknown>) => void }} pi
 */
export default function agentPolicy(pi) {
  pi.on("tool_call", async (event, ctx) => {
    const refused = refusal(event.toolName, event.input);
    if (refused) {
      return { block: true, reason: refused };
    }
    const input = { ...event.input };
    if (typeof input.path === "string") {
      input.path = opened(input.path);
    }
    const tool = event.toolName === "powershell" ? "bash" : event.toolName;
    const reason = await ask(ctx.cwd, tool, input);
    return reason ? { block: true, reason } : undefined;
  });
}
