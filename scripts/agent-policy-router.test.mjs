import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
import { env } from "node:process";
import test from "node:test";
import { route } from "./agent-policy-router.mjs";

test("refuses a write under a .git entry whose checkout git cannot show", async () => {
  const base = mkdtempSync(nodePath.join(tmpdir(), "ose-router-"));
  const outside = nodePath.join(base, "outside");
  const repo = nodePath.join(base, "repo");
  mkdirSync(outside);
  mkdirSync(nodePath.join(repo, ".git"), { recursive: true });
  const savedPath = env.PATH;
  // With no git on PATH, the checkout is unresolved: the write must be refused, not dropped.
  env.PATH = nodePath.join(base, "no-git-here");
  mkdirSync(env.PATH);
  try {
    const denial = await route(
      { tool_name: "Write", tool_input: { file_path: nodePath.join(repo, "data.txt") } },
      { startupCwd: outside },
    );
    assert.notEqual(denial, undefined, "an unresolved checkout must refuse the call");
    assert.match(JSON.stringify(denial), /"deny"/u);
  } finally {
    env.PATH = savedPath;
    rmSync(base, { recursive: true, force: true });
  }
});
