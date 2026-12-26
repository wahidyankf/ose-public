import { readFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/**
 * @param {Array<{source: string, target: string, bytes: Buffer, snapshot: {path: string, root: string[], parent: string[], original: string[]}}>} records
 */
export function applyFormatted(records) {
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
  const result = spawnSync("python3", ["-I", "-B", helper], {
    input: JSON.stringify({ root, mirror, records: entries }),
    encoding: "utf8",
    env: { PATH: [path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter), LANG: "C.UTF-8" },
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`Formatter copyback failed: ${result.stderr}`);
  }
}
