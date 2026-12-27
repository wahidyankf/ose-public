import { readFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// The Python pin in .mise.toml, which the copyback helper's syntax needs; its test fails when the two differ.
const PINNED_PYTHON = "3.14.11";

/**
 * @param {Array<{source: string, target: string, bytes: Buffer, snapshot: {path: string, root: string[], parent: string[], original: string[]}}>} records
 * @param {(command: string, args: readonly string[], options: import("node:child_process").SpawnSyncOptions) => import("node:child_process").SpawnSyncReturns<Buffer>} [run]
 */
export function applyFormatted(records, run = spawnSync) {
  const [first] = records;
  if (!first) {
    return;
  }
  const levels = first.snapshot.path.split("/").map(() => "..");
  const root = path.resolve(first.source, ...levels);
  const mirror = path.resolve(first.target, ...levels);
  const entries = records.map((record) => {
    if (
      path.resolve(root, record.snapshot.path) !== record.source ||
      path.resolve(mirror, record.snapshot.path) !== record.target
    ) {
      throw new Error("Formatter records have inconsistent roots");
    }
    return { ...record.snapshot, changed: !record.bytes.equals(readFileSync(record.target)) };
  });
  const helper = fileURLToPath(new URL("oxfmt_safe_exchange.py", import.meta.url));
  // The system python3 can be too old (macOS ships 3.9), so the pinned install in the same mise "installs" directory
  // as the running Node is searched first. The caller's PATH stays excluded. Without that install, as on CI, the
  // system python3 runs.
  const node = path.dirname(process.execPath);
  const python = path.resolve(node, "../../../python", PINNED_PYTHON, "bin");
  const result = run("python3", ["-I", "-B", helper], {
    input: JSON.stringify({ root, mirror, records: entries }),
    encoding: "utf8",
    env: { PATH: [node, python, "/usr/bin", "/bin"].join(path.delimiter), LANG: "C.UTF-8" },
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`Formatter copyback failed: ${String(result.stderr)}`);
  }
}
