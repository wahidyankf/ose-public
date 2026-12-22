// Generate this machine's agent adapters when OpenCode loads this project and when it creates a session here. The script
// bounds its own wait, reports its failure as one warning, and exits 0, so nothing here waits for it.
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const script = fileURLToPath(new URL("../../scripts/generate-local-adapters.sh", import.meta.url));

type ExecOutput = Readonly<{ stdout: string; stderr: string }>;

interface Events {
  readonly subscribe: (filter: { readonly types: readonly string[] }) => AsyncIterable<unknown>;
}

// The generation still running, if any; a request that arrives while one runs is ignored.
let pendingGeneration: Promise<void> | undefined;

// The `execFileAsync` helper runs a file with its arguments and resolves with what it wrote to standard output and error.
// Like Node's own promisified `execFile`, a failure carries the same standard output and error on the rejected error.
const execFileAsync = promisify(
  (file: string, args: readonly string[], done: (failure: Error | null, output: ExecOutput) => void): void => {
    execFile(file, args, (failure, stdout, stderr) => {
      done(failure === null ? null : Object.assign(failure, { stdout, stderr }), { stdout, stderr });
    });
  },
);

// The `warn` helper writes one warning line to standard error.
function warn(message: string): void {
  process.stderr.write(`${message}\n`);
}

// The `stderrOf` helper reads the trimmed standard error that a failed run attaches to its error.
function stderrOf(error: unknown): string {
  if (typeof error === "object" && error !== null && "stderr" in error && typeof error.stderr === "string") {
    return error.stderr.trim();
  }
  return "";
}

// The `runGenerator` helper runs the adapter script and reports a failure as one warning.
async function runGenerator(): Promise<void> {
  try {
    const { stderr } = await execFileAsync("bash", [script]);
    const note = stderr.trim();
    if (note !== "") {
      warn(note);
    }
  } catch (error: unknown) {
    const note = stderrOf(error) || (error instanceof Error ? error.message : "");
    if (note !== "") {
      warn(note);
    }
  } finally {
    pendingGeneration = undefined;
  }
}

// The `watchSessions` helper regenerates the adapters for each new session until the subscription ends.
async function watchSessions(events: Events, onSession: () => void): Promise<void> {
  try {
    for await (const _ of events.subscribe({ types: ["session.created"] })) {
      onSession();
    }
  } catch (error: unknown) {
    warn(`warning: adapter generation stopped watching: ${String(error)}`);
  }
}

// The `generate` helper starts one adapter run unless a run is already in progress.
function generate(): void {
  if (pendingGeneration !== undefined) {
    return;
  }
  pendingGeneration = runGenerator();
}

// The watchers that outlive setup, kept so each one stays referenced while it runs.
const background: Promise<void>[] = [];

const generateAdaptersPlugin = {
  id: "generate-adapters",
  setup: async ({ event }: { readonly event: Events }): Promise<void> => {
    // OpenCode can create a project's first session before it loads the project's plugins, so loading generates too.
    generate();
    background.push(watchSessions(event, generate));
  },
};

export default generateAdaptersPlugin;
