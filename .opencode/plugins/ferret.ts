// FERRET capture plugin for OpenCode.
//
// It hands what OpenCode gives each lifecycle hook, as one JSON document, to `ferret capture-hook`, and can never
// disturb OpenCode: it does not allowlist, pseudonymize, canonicalize, hash, or open SQLite (the Python command is the
// one privacy boundary), it never makes a hook wait for the child, every failure is swallowed, and a child still
// running after 900 ms gets TERM and one still running after 1,000 ms gets KILL. `ferret` is FERRET_BIN when set, else
// the one on PATH, else the user-level launcher.
import { spawn } from "node:child_process";
import { accessSync, constants, statSync } from "node:fs";
import path from "node:path";

const TERM_MILLISECONDS = 900;
const KILL_MILLISECONDS = 1000;
// The Python command reads at most this much, so a larger document could only be refused; it is not sent. It matches
// the command's raw limit, which leaves room for a tool result that is an image carried as base64.
const BYTES_PER_KIB = 1024;
const MAX_DOCUMENT_MIB = 64;
const MAX_DOCUMENT_BYTES = MAX_DOCUMENT_MIB * BYTES_PER_KIB * BYTES_PER_KIB;
// Captures run one at a time so a burst of tool calls does not fight itself for the write lock; beyond this many
// waiting, further ones are dropped rather than queued without bound.
const MAX_PENDING = 64;

type Hooks = Record<string, (...args: readonly unknown[]) => Promise<void>>;

function isExecutable(file: string): boolean {
  try {
    accessSync(file, constants.X_OK);
    return statSync(file).isFile();
  } catch {
    // A missing or non-executable candidate is skipped.
    return false;
  }
}

function resolveBinary(environment: Readonly<NodeJS.ProcessEnv>): string | undefined {
  const configured = environment.FERRET_BIN;
  if (configured !== undefined && configured !== "") {
    return configured;
  }
  for (const directory of (environment.PATH ?? "").split(":")) {
    const candidate = path.join(directory, "ferret");
    if (directory !== "" && isExecutable(candidate)) {
      return candidate;
    }
  }
  const home = environment.HOME ?? "";
  const launcher = path.join(home, ".local", "bin", "ferret");
  return home !== "" && isExecutable(launcher) ? launcher : undefined;
}

// The `eventTypeOf` helper reads the event type from a hook input, or undefined when the input carries no event.
function eventTypeOf(input: unknown): unknown {
  if (typeof input !== "object" || input === null || !("event" in input)) {
    return undefined;
  }
  const { event } = input;
  if (typeof event !== "object" || event === null || !("type" in event)) {
    return undefined;
  }
  return event.type;
}

// The `toolNameOf` helper reads the tool name from a hook input, or undefined when the input names no tool.
function toolNameOf(input: unknown): unknown {
  if (typeof input !== "object" || input === null || !("tool" in input)) {
    return undefined;
  }
  return input.tool;
}

async function forward(binary: string, event: string, document: unknown): Promise<void> {
  return new Promise((resolve) => {
    try {
      const text = JSON.stringify(document);
      if (Buffer.byteLength(text) > MAX_DOCUMENT_BYTES) {
        resolve();
        return;
      }
      const child = spawn(binary, ["capture-hook", "--harness", "opencode", "--event", event], {
        stdio: ["pipe", "ignore", "ignore"],
      });
      const term = setTimeout(() => {
        child.kill("SIGTERM");
      }, TERM_MILLISECONDS);
      const kill = setTimeout(() => {
        child.kill("SIGKILL");
      }, KILL_MILLISECONDS);
      const finish = (): void => {
        clearTimeout(term);
        clearTimeout(kill);
        resolve();
      };
      child.once("error", finish);
      child.once("exit", finish);
      child.stdin.on("error", () => {
        // A child that exits early closes its stdin; the capture is simply dropped.
      });
      child.stdin.end(text);
    } catch {
      // A failed spawn or serialization drops this capture; hooks never throw.
      resolve();
    }
  });
}

// The `runQueued` helper runs one capture after the previous one settles, and releases its slot either way.
async function runQueued(previous: Promise<void>, capture: () => Promise<void>, release: () => void): Promise<void> {
  try {
    await previous;
    await capture();
  } catch {
    // A failed capture is dropped so the queue keeps running.
  } finally {
    release();
  }
}

export const FerretPlugin = async ({ directory }: Readonly<{ directory: string }>): Promise<Hooks> => {
  let binary: string | undefined;
  let pending = 0;
  let tail: Promise<void> = Promise.resolve();

  const send = (event: string, hook: string, input: unknown, output?: unknown): void => {
    binary ??= resolveBinary(process.env);
    if (binary === undefined || pending >= MAX_PENDING) {
      return;
    }
    const target = binary;
    pending += 1;
    tail = runQueued(
      tail,
      async () => forward(target, event, { hook, directory, input, output }),
      () => {
        pending -= 1;
      },
    );
  };

  return {
    event: async (input) => {
      try {
        if (eventTypeOf(input) === "session.created") {
          send("session.started", "event", input);
        }
      } catch {
        // Capture failures never reach OpenCode.
      }
    },
    "tool.execute.before": async (input, output) => {
      try {
        send("tool.started", "tool.execute.before", input, output);
        if (toolNameOf(input) === "skill") {
          send("skill.invoked", "tool.execute.before", input, output);
        }
      } catch {
        // Capture failures never reach OpenCode.
      }
    },
    "tool.execute.after": async (input, output) => {
      try {
        send("tool.completed", "tool.execute.after", input, output);
      } catch {
        // Capture failures never reach OpenCode.
      }
    },
  };
};

const ferretPlugin = { id: "ferret", setup: FerretPlugin };
export default ferretPlugin;
