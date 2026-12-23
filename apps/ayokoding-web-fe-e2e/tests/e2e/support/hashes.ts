// Shared-source hashing for the Playwright E2E adapter. The rewrite reads
// the Markdown corpus and course-path manifests in place; these helpers
// fingerprint them before and after browsing so the suite proves no test
// rewrote a developer's sources. Roots resolve from either the project
// directory or the workspace root, mirroring the server helper.
import { createHash } from "node:crypto";
import { promises } from "node:fs";
import path from "node:path";

async function sharedContentExists(root: string): Promise<boolean> {
  try {
    await promises.access(path.join(root, "apps", "ayokoding-web", "content"));
    return true;
  } catch {
    return false;
  }
}

async function workspaceRoot(): Promise<string> {
  const projectRelativeWorkspace = path.resolve(globalThis.process.cwd(), "..", "..");
  if (await sharedContentExists(projectRelativeWorkspace)) {
    return projectRelativeWorkspace;
  }
  const workspace = globalThis.process.cwd();
  return (await sharedContentExists(workspace)) ? workspace : projectRelativeWorkspace;
}

// The shared roots remain the exact two read-only directories the Go server consumes.
export async function sharedSourceRoots(): Promise<string[]> {
  const root = await workspaceRoot();
  return [path.join(root, "apps", "ayokoding-web", "content"), path.join(root, "apps", "ayokoding-web", "manifests")];
}

async function statIfPresent(entry: string): Promise<Awaited<ReturnType<typeof promises.stat>> | undefined> {
  try {
    return await promises.stat(entry);
  } catch (error) {
    if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR")) {
      return undefined;
    }
    throw error;
  }
}

// A lazy traversal hashes one file at a time, preserving the previous depth-first order and bounded memory use.
async function* sourceHashes(entry: string): AsyncGenerator<Readonly<{ entry: string; digest: string }>> {
  const info = await statIfPresent(entry);
  if (info === undefined) {
    return;
  }
  if (info.isDirectory()) {
    for (const child of await promises.readdir(entry)) {
      yield* sourceHashes(path.join(entry, child));
    }
  } else if (info.isFile()) {
    yield {
      entry,
      digest: createHash("sha256")
        .update(await promises.readFile(entry))
        .digest("hex"),
    };
  }
}

// Walk both shared roots in sequence without collecting file names or contents in memory.
async function* sharedSourceHashes(
  roots: readonly string[],
): AsyncGenerator<Readonly<{ entry: string; digest: string }>> {
  for (const root of roots) {
    yield* sourceHashes(root);
  }
}

// Fingerprint every file under the shared roots without blocking the test worker.
export async function hashSources(): Promise<Record<string, string>> {
  const hashes: Record<string, string> = {};
  const roots = await sharedSourceRoots();
  for await (const { entry, digest } of sharedSourceHashes(roots)) {
    hashes[entry] = digest;
  }
  return hashes;
}
