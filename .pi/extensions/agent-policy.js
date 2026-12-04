// Pi's binding to the repository policy endpoint, which refuses protected paths and compute without a HIPPO boundary.
// Every model tool call is checked; a call the endpoint cannot answer for is refused.
import { spawn } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const endpoint = fileURLToPath(new URL("../../scripts/agent-policy-hook.sh", import.meta.url));
// opened rewrites a path as Pi's tools do before they open it, so the endpoint judges the same file.
function opened(path) {
  const plain = path.replace(/\p{Zs}/gu, " ").replace(/^@/, "");
  if (plain === "~" || plain.startsWith("~/")) return join(homedir(), plain.slice(2));
  return plain.startsWith("file://") ? fileURLToPath(plain) : plain;
}

// The arguments that Pi's own tools declare. A call to one of them that carries any other argument is refused, so the
// policy judges the same call that Pi runs.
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

// refusal is why the extension itself refuses a call, or "". grep runs only without an including glob; a glob that
// starts with ! only excludes.
function refusal(tool, input) {
  const known = declared.get(tool);
  const extra = known ? Object.keys(input).filter((name) => !known.includes(name)) : [];
  if (extra.length)
    return (
      `Repository policy refuses arguments that Pi's ${tool} tool does not declare: ${extra.join(", ")}. ` +
      "Remove them."
    );
  const { glob } = input;
  const excludes = glob === undefined || (typeof glob === "string" && (glob === "" || glob.startsWith("!")));
  return tool === "grep" && !excludes
    ? "Repository secret policy runs grep only without an including glob. " +
        "Narrow the search with path instead; a glob that starts with ! may exclude."
    : "";
}

// ask resolves with why the endpoint refuses the call, or "" when it may run.
function ask(cwd, tool, input) {
  const refused = "Repository policy could not answer; tool refused.";
  return new Promise((resolve) => {
    const child = spawn("/bin/bash", [endpoint], {
      stdio: ["pipe", "pipe", "ignore"],
      timeout: 30000,
    });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stdin.on("error", () => resolve(refused));
    child.once("error", () => resolve(refused));
    child.once("close", (code) => {
      if (code !== 0) return resolve(refused);
      if (!output.trim()) return resolve("");
      try {
        const decision = JSON.parse(output).hookSpecificOutput;
        if (decision.permissionDecision === "allow") return resolve("");
        resolve(decision.permissionDecisionReason || refused);
      } catch {
        resolve(refused);
      }
    });
    child.stdin.end(JSON.stringify({ cwd, tool_name: tool, tool_input: input }));
  });
}

export default function (pi) {
  pi.on("tool_call", async (event, ctx) => {
    const refused = refusal(event.toolName, event.input);
    if (refused) return { block: true, reason: refused };
    const input = { ...event.input };
    if (typeof input.path === "string") input.path = opened(input.path);
    const tool = event.toolName === "powershell" ? "bash" : event.toolName;
    const reason = await ask(ctx.cwd, tool, input);
    return reason ? { block: true, reason } : undefined;
  });
}
