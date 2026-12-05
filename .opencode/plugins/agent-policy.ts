import { invokePolicy, isRecord } from "../../scripts/agent-policy-client.ts";
import type { Evaluator } from "../../scripts/agent-policy-client.ts";
import { fileURLToPath } from "node:url";
import { realpathSync } from "node:fs";

// The OpenCode plugin context, reduced to the fields this binding reads. The host reports the session directory on
// location; a missing or empty value is unknown.
type Registration = { readonly dispose: () => Promise<void> | void };
type PluginContext = {
  readonly location?: { readonly directory?: unknown };
  readonly tool: {
    readonly hook: (name: "execute.before", callback: (event: unknown) => Promise<void>) => Promise<Registration>;
  };
};

// The host runs the callback before each tool call. A thrown error refuses that call and reports its message. An
// unknown directory refuses every call, because the policy cannot be scoped to a session.
function preflight(directory: string | undefined, evaluate: Evaluator): (event: unknown) => Promise<void> {
  return async (event): Promise<void> => {
    if (!isRecord(event) || typeof event.tool !== "string") throw new Error("Invalid native policy invocation.");
    if (directory === undefined) throw new Error("Native policy has no session directory; tool refused.");
    const result = await evaluate({ cwd: directory, tool_name: event.tool, tool_input: event.input ?? {} });
    if (result && result.hookSpecificOutput.permissionDecision !== "allow") {
      throw new Error(result.hookSpecificOutput.permissionDecisionReason);
    }
  };
}

// The physical checkout that a copy under .opencode/plugins judges; undefined when it cannot be resolved.
function localCheckout(): string | undefined {
  try {
    return realpathSync(fileURLToPath(new URL("../..", import.meta.url)));
  } catch {
    return undefined;
  }
}

// The session directory the host reports; undefined unless it is a non-empty string.
function sessionDirectory(location: PluginContext["location"]): string | undefined {
  const directory = location?.directory;
  return typeof directory === "string" && directory !== "" ? directory : undefined;
}

export default {
  // The host loads one plugin per id, so this id differs from the global binding's id and both load.
  id: "agent-policy-local",
  setup: async (context: PluginContext): Promise<() => Promise<void>> => {
    // An identical copy under a project's dot directory is the local binding; the global source stays external.
    const scope = fileURLToPath(import.meta.url).includes("/.opencode/plugins/") ? "local" : "external";
    const directory = scope === "local" ? localCheckout() : sessionDirectory(context.location);
    const registration = await context.tool.hook(
      "execute.before",
      preflight(directory, (payload) => invokePolicy(payload, "opencode", scope)),
    );
    return async () => {
      await registration.dispose();
    };
  },
};
